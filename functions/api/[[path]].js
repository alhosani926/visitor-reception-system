import { COUNTRY_CODES, DOCUMENT_TYPES } from '../lib/constants.js';
import { json, csv, badRequest, unauthorized, forbidden, notFound, conflict, readJson } from '../lib/http.js';
import { auditLog, toBooleanInt } from '../lib/db.js';
import { hashPassword, passwordPolicyError, verifyPassword } from '../lib/crypto.js';
import {
  adminExists,
  createSession,
  getCurrentUser,
  loginRoleAllowed,
  normalizeUsername,
  publicSessionUser,
  requireUser,
  revokeCurrentSession,
  roleHome,
  usernameError
} from '../lib/auth.js';
import {
  ValidationError,
  cleanString,
  escapeLike,
  maskDocument,
  normalizePhone,
  optionalString,
  parseId,
  parsePositiveInt,
  requireString,
  validateCardStatus,
  validateDocumentType,
  validateRole,
  validateVisitStatus
} from '../lib/validation.js';

export async function onRequest(context) {
  const { request, env } = context;
  if (!env.DB) {
    return json({ ok: false, error: 'Cloudflare D1 binding named DB is missing.' }, 500);
  }

  const rawPath = context.params?.path;
  const path = Array.isArray(rawPath) ? rawPath.join('/') : rawPath || '';
  const parts = path.split('/').filter(Boolean);
  const method = request.method.toUpperCase();
  const url = new URL(request.url);

  try {
    if (parts.length === 0) return json({ ok: true, service: 'Visitor Reception API' });

    if (parts[0] === 'setup') return await routeSetup({ method, parts, request, env });
    if (parts[0] === 'auth') return await routeAuth({ method, parts, request, env });
    if (parts[0] === 'public') return await routePublic({ method, parts, request, env, url });
    if (parts[0] === 'reception') return await routeReception({ method, parts, request, env, url });
    if (parts[0] === 'security') return await routeSecurity({ method, parts, request, env, url });
    if (parts[0] === 'admin') return await routeAdmin({ method, parts, request, env, url });

    return notFound('API route not found.');
  } catch (error) {
    if (error instanceof ValidationError) return badRequest(error.message);
    if (error.message === 'Invalid JSON body') return badRequest(error.message);
    console.error('API error', error);
    return json({ ok: false, error: 'Unexpected server error.' }, 500);
  }
}

async function routeSetup({ method, parts, request, env }) {
  if (method === 'GET' && parts[1] === 'status') {
    return json({ ok: true, admin_exists: await adminExists(env), setup_key_required: Boolean(env.SETUP_KEY) });
  }

  if (method === 'POST' && parts[1] === 'admin') {
    if (await adminExists(env)) return conflict('An admin user already exists.');
    const body = await readJson(request);
    if (env.SETUP_KEY && cleanString(body.setup_key, 256) !== env.SETUP_KEY) {
      return forbidden('Setup key is incorrect.');
    }
    const name = requireString(body, 'name', 'Name', 120);
    const username = normalizeUsername(requireString(body, 'username', 'Username', 64));
    const usernameProblem = usernameError(username);
    if (usernameProblem) throw new ValidationError(usernameProblem);
    const password = requireString(body, 'password', 'Password', 256);
    const passwordProblem = passwordPolicyError(password);
    if (passwordProblem) throw new ValidationError(passwordProblem);
    const passwordHash = await hashPassword(password);
    const result = await env.DB.prepare(
      `INSERT INTO users(name, username, password_hash, role, is_active)
       VALUES (?, ?, ?, 'admin', 1)`
    )
      .bind(name, username, passwordHash)
      .run();
    await auditLog(env, request, { id: result.meta?.last_row_id, name, role: 'admin' }, 'first_admin_created', 'users', result.meta?.last_row_id || null, { username });
    return json({ ok: true, message: 'Admin user created. You can log in now.' });
  }

  return notFound('Setup route not found.');
}

async function routeAuth({ method, parts, request, env }) {
  if (method === 'GET' && parts[1] === 'me') {
    const user = await getCurrentUser(env, request);
    return json({ ok: true, user: publicSessionUser(user) });
  }

  if (method === 'POST' && parts[1] === 'login') {
    const body = await readJson(request);
    const username = normalizeUsername(requireString(body, 'username', 'Username', 64));
    const password = requireString(body, 'password', 'Password', 256);
    const roleHint = cleanString(body.role_hint, 32) || null;
    const user = await env.DB.prepare('SELECT * FROM users WHERE username = ? AND is_active = 1 LIMIT 1')
      .bind(username)
      .first();
    if (!user || !(await verifyPassword(password, user.password_hash))) {
      await auditLog(env, request, null, 'login_failed', 'users', null, { username });
      return unauthorized('Invalid username or password.');
    }
    if (!loginRoleAllowed(user.role, roleHint)) {
      await auditLog(env, request, user, 'login_wrong_role', 'users', user.id, { role_hint: roleHint });
      return forbidden('This user cannot access this login page.');
    }
    await env.DB.prepare("DELETE FROM sessions WHERE expires_at <= datetime('now') OR revoked_at IS NOT NULL").run();
    const cookie = await createSession(env, request, user);
    await auditLog(env, request, user, 'login_success', 'users', user.id, { role: user.role });
    return json({ ok: true, user: publicSessionUser(user), redirect: roleHome(user.role) }, 200, { 'set-cookie': cookie });
  }

  if (method === 'POST' && parts[1] === 'logout') {
    const user = await getCurrentUser(env, request);
    const cookie = await revokeCurrentSession(env, request);
    await auditLog(env, request, user, 'logout', 'users', user?.id || null, null);
    return json({ ok: true }, 200, { 'set-cookie': cookie });
  }

  return notFound('Auth route not found.');
}

async function routePublic({ method, parts, request, env }) {
  if (method === 'GET' && parts[1] === 'options') {
    return json({ ok: true, country_codes: COUNTRY_CODES, document_types: DOCUMENT_TYPES });
  }

  if (method === 'GET' && parts[1] === 'screens') {
    const screens = await env.DB.prepare(
      `SELECT id, code, name_en, name_ar, reception_area, screen_number
       FROM reception_screens
       WHERE is_active = 1
       ORDER BY code`
    ).all();
    return json({ ok: true, screens: screens.results || [] });
  }

  if (method === 'GET' && parts[1] === 'hosts') {
    const hosts = await env.DB.prepare(
      `SELECT id, name, department
       FROM hosts
       WHERE is_active = 1
       ORDER BY name
       LIMIT 200`
    ).all();
    return json({ ok: true, hosts: hosts.results || [] });
  }

  if (method === 'POST' && parts[1] === 'visitor-lookup') {
    const body = await readJson(request);
    const phone = normalizePhone(body.country_code, body.mobile_number);
    const visitor = await env.DB.prepare(
      `SELECT id, full_name, country_code, mobile_number, full_phone, document_type, document_number, company
       FROM visitors
       WHERE full_phone = ?
       LIMIT 1`
    )
      .bind(phone.full_phone)
      .first();
    return json({ ok: true, visitor: visitor || null });
  }

  if (method === 'POST' && parts[1] === 'register') {
    if (env.PUBLIC_REGISTRATION_ENABLED === 'false') {
      return forbidden('Public registration is currently disabled.');
    }
    const body = await readJson(request);
    const phone = normalizePhone(body.country_code, body.mobile_number);
    const fullName = requireString(body, 'full_name', 'Full name', 160);
    const documentType = validateDocumentType(body.document_type);
    const documentNumber = requireString(body, 'document_number', 'Document number', 120).toUpperCase();
    const company = optionalString(body, 'company', 160);
    const personBeingVisited = requireString(body, 'person_being_visited', 'Person being visited', 160);
    const purpose = requireString(body, 'purpose', 'Purpose of visit', 240);
    const notes = optionalString(body, 'notes', 1000);
    const screen = await resolveScreen(env, body.reception_screen_id, body.reception_screen_code);

    const visitor = await createOrUpdateVisitor(env, {
      full_name: fullName,
      country_code: phone.country_code,
      mobile_number: phone.mobile_number,
      full_phone: phone.full_phone,
      document_type: documentType,
      document_number: documentNumber,
      company
    });

    const activeVisit = await env.DB.prepare(
      `SELECT id, status FROM visits
       WHERE visitor_id = ? AND status IN ('pending', 'inside')
       ORDER BY submitted_at DESC
       LIMIT 1`
    )
      .bind(visitor.id)
      .first();
    if (activeVisit) {
      return conflict(`This visitor already has an active ${activeVisit.status} visit request. Please contact reception.`);
    }

    const result = await env.DB.prepare(
      `INSERT INTO visits(visitor_id, person_being_visited, purpose, notes, status, reception_screen_id)
       VALUES (?, ?, ?, ?, 'pending', ?)`
    )
      .bind(visitor.id, personBeingVisited, purpose, notes, screen?.id || null)
      .run();

    await auditLog(env, request, null, 'guest_registration_submitted', 'visits', result.meta?.last_row_id || null, {
      visitor_id: visitor.id,
      screen_code: screen?.code || null
    });

    return json({
      ok: true,
      visit_id: result.meta?.last_row_id || null,
      message_en: 'Thank you. Please wait for reception confirmation.',
      message_ar: 'شكراً لك. يرجى انتظار تأكيد موظف الاستقبال.'
    });
  }

  return notFound('Public route not found.');
}

async function routeReception({ method, parts, request, env, url }) {
  const auth = await requireUser(env, request, ['receptionist']);
  if (!auth.ok) return auth.status === 401 ? unauthorized(auth.error) : forbidden(auth.error);
  const user = auth.user;

  if (method === 'GET' && parts[1] === 'stats') {
    return json({ ok: true, stats: await visitStats(env) });
  }

  if (method === 'GET' && parts[1] === 'visits') {
    return json({ ok: true, visits: await queryVisits(env, url.searchParams, user.role === 'security') });
  }

  if (method === 'GET' && parts[1] === 'access-cards') {
    const availableOnly = url.searchParams.get('available') === '1';
    const cards = await listAccessCards(env, availableOnly);
    return json({ ok: true, cards });
  }

  if (method === 'POST' && parts[1] === 'visitor-lookup') {
    const body = await readJson(request);
    const phone = normalizePhone(body.country_code, body.mobile_number);
    const visitor = await env.DB.prepare(
      `SELECT id, full_name, country_code, mobile_number, full_phone, document_type, document_number, company
       FROM visitors
       WHERE full_phone = ?
       LIMIT 1`
    )
      .bind(phone.full_phone)
      .first();
    return json({ ok: true, visitor: visitor || null });
  }

  if (parts[1] === 'visits' && parts[2]) {
    const visitId = parseId(parts[2], 'Visit ID');

    if (method === 'GET' && parts.length === 3) {
      const visit = await getVisit(env, visitId, false);
      if (!visit) return notFound('Visit not found.');
      return json({ ok: true, visit });
    }

    if (method === 'POST' && parts[3] === 'approve') {
      return await approveVisit(env, request, user, visitId);
    }

    if (method === 'POST' && parts[3] === 'reject') {
      return await rejectVisit(env, request, user, visitId);
    }

    if (method === 'POST' && parts[3] === 'checkout') {
      return await checkoutVisit(env, request, user, visitId);
    }
  }

  return notFound('Reception route not found.');
}

async function routeSecurity({ method, parts, request, env, url }) {
  const auth = await requireUser(env, request, ['security']);
  if (!auth.ok) return auth.status === 401 ? unauthorized(auth.error) : forbidden(auth.error);

  if (method === 'GET' && parts[1] === 'current-visitors') {
    const params = new URLSearchParams(url.searchParams);
    params.set('status', 'inside');
    params.set('limit', params.get('limit') || '200');
    const visits = await queryVisits(env, params, auth.user.role === 'security');
    return json({ ok: true, visits });
  }

  return notFound('Security route not found.');
}

async function routeAdmin({ method, parts, request, env, url }) {
  const auth = await requireUser(env, request, ['admin']);
  if (!auth.ok) return auth.status === 401 ? unauthorized(auth.error) : forbidden(auth.error);
  const user = auth.user;

  if (method === 'GET' && parts[1] === 'stats') {
    return json({ ok: true, stats: await visitStats(env) });
  }

  if (method === 'GET' && parts[1] === 'visits') {
    return json({ ok: true, visits: await queryVisits(env, url.searchParams, false) });
  }

  if (parts[1] === 'users') {
    return await routeAdminUsers({ method, parts, request, env, user });
  }

  if (parts[1] === 'access-cards') {
    return await routeAdminAccessCards({ method, parts, request, env, user, url });
  }

  if (parts[1] === 'reception-screens') {
    return await routeAdminScreens({ method, parts, request, env, user });
  }

  if (parts[1] === 'hosts') {
    return await routeAdminHosts({ method, parts, request, env, user });
  }

  if (parts[1] === 'settings') {
    return await routeAdminSettings({ method, request, env, user });
  }

  if (parts[1] === 'reports') {
    const visits = await queryVisits(env, url.searchParams, false, 1000);
    if (url.searchParams.get('format') === 'csv') {
      return csv(visitsToCsv(visits), `visitor-report-${new Date().toISOString().slice(0, 10)}.csv`);
    }
    return json({ ok: true, visits });
  }

  if (method === 'GET' && parts[1] === 'audit-logs') {
    const limit = parsePositiveInt(url.searchParams.get('limit'), 100, 500);
    const result = await env.DB.prepare(
      `SELECT id, actor_user_id, actor_name, actor_role, action, entity_type, entity_id, details_json, ip_address, created_at
       FROM audit_logs
       ORDER BY created_at DESC
       LIMIT ?`
    )
      .bind(limit)
      .all();
    return json({ ok: true, logs: result.results || [] });
  }

  return notFound('Admin route not found.');
}

async function routeAdminUsers({ method, parts, request, env, user }) {
  if (method === 'GET' && parts.length === 2) {
    const rows = await env.DB.prepare(
      `SELECT id, name, username, role, is_active, created_at, updated_at, last_login_at
       FROM users
       ORDER BY role, name`
    ).all();
    return json({ ok: true, users: rows.results || [] });
  }

  if (method === 'POST' && parts.length === 2) {
    const body = await readJson(request);
    const name = requireString(body, 'name', 'Name', 120);
    const username = normalizeUsername(requireString(body, 'username', 'Username', 64));
    const usernameProblem = usernameError(username);
    if (usernameProblem) throw new ValidationError(usernameProblem);
    const role = validateRole(body.role, ['receptionist', 'security']);
    const password = requireString(body, 'password', 'Password', 256);
    const passwordProblem = passwordPolicyError(password);
    if (passwordProblem) throw new ValidationError(passwordProblem);
    const passwordHash = await hashPassword(password);
    const result = await env.DB.prepare(
      `INSERT INTO users(name, username, password_hash, role, is_active)
       VALUES (?, ?, ?, ?, 1)`
    )
      .bind(name, username, passwordHash, role)
      .run();
    await auditLog(env, request, user, 'user_created', 'users', result.meta?.last_row_id || null, { username, role });
    return json({ ok: true, id: result.meta?.last_row_id || null });
  }

  if (parts[2]) {
    const targetId = parseId(parts[2], 'User ID');

    if (method === 'PATCH' && parts.length === 3) {
      const body = await readJson(request);
      if (targetId === user.id && body.is_active === false) return badRequest('You cannot disable your own account.');
      const name = body.name !== undefined ? cleanString(body.name, 120) : null;
      const isActive = body.is_active !== undefined ? toBooleanInt(body.is_active) : null;
      if (name !== null && name.length < 2) throw new ValidationError('Name is too short.');
      const target = await env.DB.prepare('SELECT id, role FROM users WHERE id = ?').bind(targetId).first();
      if (!target) return notFound('User not found.');
      const updates = [];
      const values = [];
      if (name !== null) { updates.push('name = ?'); values.push(name); }
      if (isActive !== null) { updates.push('is_active = ?'); values.push(isActive); }
      if (updates.length === 0) return badRequest('No changes submitted.');
      updates.push("updated_at = datetime('now')");
      values.push(targetId);
      await env.DB.prepare(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`).bind(...values).run();
      if (isActive === 0) {
        await env.DB.prepare("UPDATE sessions SET revoked_at = datetime('now') WHERE user_id = ? AND revoked_at IS NULL").bind(targetId).run();
      }
      await auditLog(env, request, user, 'user_updated', 'users', targetId, { name, is_active: isActive });
      return json({ ok: true });
    }

    if (method === 'POST' && parts[3] === 'reset-password') {
      const body = await readJson(request);
      const password = requireString(body, 'password', 'Password', 256);
      const passwordProblem = passwordPolicyError(password);
      if (passwordProblem) throw new ValidationError(passwordProblem);
      const passwordHash = await hashPassword(password);
      const result = await env.DB.prepare("UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?")
        .bind(passwordHash, targetId)
        .run();
      if ((result.meta?.changes || 0) === 0) return notFound('User not found.');
      await env.DB.prepare("UPDATE sessions SET revoked_at = datetime('now') WHERE user_id = ? AND revoked_at IS NULL").bind(targetId).run();
      await auditLog(env, request, user, 'user_password_reset', 'users', targetId, null);
      return json({ ok: true });
    }
  }

  return notFound('User route not found.');
}

async function routeAdminAccessCards({ method, parts, request, env, user, url }) {
  if (method === 'GET' && parts.length === 2) {
    const availableOnly = url.searchParams.get('available') === '1';
    return json({ ok: true, cards: await listAccessCards(env, availableOnly) });
  }

  if (method === 'POST' && parts.length === 2) {
    const body = await readJson(request);
    const cardNumber = requireString(body, 'card_number', 'Card number', 60).toUpperCase();
    const label = optionalString(body, 'label', 120);
    const status = validateCardStatus(body.status);
    const notes = optionalString(body, 'notes', 500);
    const result = await env.DB.prepare(
      `INSERT INTO access_cards(card_number, label, status, notes)
       VALUES (?, ?, ?, ?)`
    )
      .bind(cardNumber, label, status, notes)
      .run();
    await auditLog(env, request, user, 'access_card_created', 'access_cards', result.meta?.last_row_id || null, { card_number: cardNumber });
    return json({ ok: true, id: result.meta?.last_row_id || null });
  }

  if (method === 'PATCH' && parts[2]) {
    const id = parseId(parts[2], 'Access card ID');
    const body = await readJson(request);
    const label = body.label !== undefined ? optionalString(body, 'label', 120) : undefined;
    const status = body.status !== undefined ? validateCardStatus(body.status) : undefined;
    const notes = body.notes !== undefined ? optionalString(body, 'notes', 500) : undefined;
    const updates = [];
    const values = [];
    if (label !== undefined) { updates.push('label = ?'); values.push(label); }
    if (status !== undefined) { updates.push('status = ?'); values.push(status); }
    if (notes !== undefined) { updates.push('notes = ?'); values.push(notes); }
    if (updates.length === 0) return badRequest('No changes submitted.');
    updates.push("updated_at = datetime('now')");
    values.push(id);
    const result = await env.DB.prepare(`UPDATE access_cards SET ${updates.join(', ')} WHERE id = ?`).bind(...values).run();
    if ((result.meta?.changes || 0) === 0) return notFound('Access card not found.');
    await auditLog(env, request, user, 'access_card_updated', 'access_cards', id, { status });
    return json({ ok: true });
  }

  return notFound('Access card route not found.');
}

async function routeAdminScreens({ method, parts, request, env, user }) {
  if (method === 'GET' && parts.length === 2) {
    const rows = await env.DB.prepare(
      `SELECT id, code, name_en, name_ar, reception_area, screen_number, is_active, created_at, updated_at
       FROM reception_screens
       ORDER BY code`
    ).all();
    return json({ ok: true, screens: rows.results || [] });
  }

  if (method === 'POST' && parts.length === 2) {
    const body = await readJson(request);
    const code = requireString(body, 'code', 'Screen code', 32).toUpperCase();
    const nameEn = requireString(body, 'name_en', 'English name', 120);
    const nameAr = requireString(body, 'name_ar', 'Arabic name', 120);
    const receptionArea = optionalString(body, 'reception_area', 80);
    const screenNumber = parsePositiveInt(body.screen_number, null, 100);
    const result = await env.DB.prepare(
      `INSERT INTO reception_screens(code, name_en, name_ar, reception_area, screen_number)
       VALUES (?, ?, ?, ?, ?)`
    )
      .bind(code, nameEn, nameAr, receptionArea, screenNumber)
      .run();
    await auditLog(env, request, user, 'reception_screen_created', 'reception_screens', result.meta?.last_row_id || null, { code });
    return json({ ok: true, id: result.meta?.last_row_id || null });
  }

  if (method === 'PATCH' && parts[2]) {
    const id = parseId(parts[2], 'Screen ID');
    const body = await readJson(request);
    const fields = {
      code: body.code !== undefined ? cleanString(body.code, 32).toUpperCase() : undefined,
      name_en: body.name_en !== undefined ? cleanString(body.name_en, 120) : undefined,
      name_ar: body.name_ar !== undefined ? cleanString(body.name_ar, 120) : undefined,
      reception_area: body.reception_area !== undefined ? optionalString(body, 'reception_area', 80) : undefined,
      screen_number: body.screen_number !== undefined ? parsePositiveInt(body.screen_number, null, 100) : undefined,
      is_active: body.is_active !== undefined ? toBooleanInt(body.is_active) : undefined
    };
    const updates = [];
    const values = [];
    for (const [key, value] of Object.entries(fields)) {
      if (value !== undefined) { updates.push(`${key} = ?`); values.push(value); }
    }
    if (updates.length === 0) return badRequest('No changes submitted.');
    updates.push("updated_at = datetime('now')");
    values.push(id);
    const result = await env.DB.prepare(`UPDATE reception_screens SET ${updates.join(', ')} WHERE id = ?`).bind(...values).run();
    if ((result.meta?.changes || 0) === 0) return notFound('Screen not found.');
    await auditLog(env, request, user, 'reception_screen_updated', 'reception_screens', id, fields);
    return json({ ok: true });
  }

  return notFound('Reception screen route not found.');
}

async function routeAdminHosts({ method, parts, request, env, user }) {
  if (method === 'GET' && parts.length === 2) {
    const rows = await env.DB.prepare(
      `SELECT id, name, department, email, phone, is_active, created_at, updated_at
       FROM hosts
       ORDER BY is_active DESC, name`
    ).all();
    return json({ ok: true, hosts: rows.results || [] });
  }

  if (method === 'POST' && parts.length === 2) {
    const body = await readJson(request);
    const name = requireString(body, 'name', 'Host name', 160);
    const department = optionalString(body, 'department', 120);
    const email = optionalString(body, 'email', 160);
    const phone = optionalString(body, 'phone', 80);
    const result = await env.DB.prepare(
      `INSERT INTO hosts(name, department, email, phone)
       VALUES (?, ?, ?, ?)`
    )
      .bind(name, department, email, phone)
      .run();
    await auditLog(env, request, user, 'host_created', 'hosts', result.meta?.last_row_id || null, { name });
    return json({ ok: true, id: result.meta?.last_row_id || null });
  }

  if (method === 'PATCH' && parts[2]) {
    const id = parseId(parts[2], 'Host ID');
    const body = await readJson(request);
    const fields = {
      name: body.name !== undefined ? cleanString(body.name, 160) : undefined,
      department: body.department !== undefined ? optionalString(body, 'department', 120) : undefined,
      email: body.email !== undefined ? optionalString(body, 'email', 160) : undefined,
      phone: body.phone !== undefined ? optionalString(body, 'phone', 80) : undefined,
      is_active: body.is_active !== undefined ? toBooleanInt(body.is_active) : undefined
    };
    if (fields.name !== undefined && fields.name.length < 2) throw new ValidationError('Host name is too short.');
    const updates = [];
    const values = [];
    for (const [key, value] of Object.entries(fields)) {
      if (value !== undefined) { updates.push(`${key} = ?`); values.push(value); }
    }
    if (updates.length === 0) return badRequest('No changes submitted.');
    updates.push("updated_at = datetime('now')");
    values.push(id);
    const result = await env.DB.prepare(`UPDATE hosts SET ${updates.join(', ')} WHERE id = ?`).bind(...values).run();
    if ((result.meta?.changes || 0) === 0) return notFound('Host not found.');
    await auditLog(env, request, user, 'host_updated', 'hosts', id, fields);
    return json({ ok: true });
  }

  return notFound('Host route not found.');
}

async function routeAdminSettings({ method, request, env, user }) {
  if (method === 'GET') {
    const rows = await env.DB.prepare('SELECT key, value, description, updated_at FROM settings ORDER BY key').all();
    return json({ ok: true, settings: rows.results || [] });
  }

  if (method === 'POST') {
    const body = await readJson(request);
    const key = requireString(body, 'key', 'Setting key', 100);
    const value = requireString(body, 'value', 'Setting value', 1000);
    const description = optionalString(body, 'description', 500);
    await env.DB.prepare(
      `INSERT INTO settings(key, value, description, updated_at, updated_by_user_id)
       VALUES (?, ?, ?, datetime('now'), ?)
       ON CONFLICT(key) DO UPDATE SET
         value = excluded.value,
         description = excluded.description,
         updated_at = datetime('now'),
         updated_by_user_id = excluded.updated_by_user_id`
    )
      .bind(key, value, description, user.id)
      .run();
    await auditLog(env, request, user, 'setting_updated', 'settings', null, { key });
    return json({ ok: true });
  }

  return notFound('Settings route not found.');
}

async function createOrUpdateVisitor(env, visitor) {
  let existing = await env.DB.prepare('SELECT * FROM visitors WHERE full_phone = ? LIMIT 1')
    .bind(visitor.full_phone)
    .first();

  if (!existing) {
    existing = await env.DB.prepare('SELECT * FROM visitors WHERE document_type = ? AND document_number = ? LIMIT 1')
      .bind(visitor.document_type, visitor.document_number)
      .first();
  }

  if (existing) {
    await env.DB.prepare(
      `UPDATE visitors
       SET full_name = ?, country_code = ?, mobile_number = ?, full_phone = ?, document_type = ?, document_number = ?, company = ?, updated_at = datetime('now')
       WHERE id = ?`
    )
      .bind(
        visitor.full_name,
        visitor.country_code,
        visitor.mobile_number,
        visitor.full_phone,
        visitor.document_type,
        visitor.document_number,
        visitor.company,
        existing.id
      )
      .run();
    return { ...existing, ...visitor, id: existing.id };
  }

  const result = await env.DB.prepare(
    `INSERT INTO visitors(full_name, country_code, mobile_number, full_phone, document_type, document_number, company)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(visitor.full_name, visitor.country_code, visitor.mobile_number, visitor.full_phone, visitor.document_type, visitor.document_number, visitor.company)
    .run();
  return { ...visitor, id: result.meta?.last_row_id };
}

async function resolveScreen(env, idValue, codeValue) {
  const code = cleanString(codeValue, 32).toUpperCase();
  if (code) {
    return await env.DB.prepare('SELECT id, code FROM reception_screens WHERE code = ? AND is_active = 1 LIMIT 1').bind(code).first();
  }
  if (idValue) {
    const id = parseId(idValue, 'Reception screen ID');
    return await env.DB.prepare('SELECT id, code FROM reception_screens WHERE id = ? AND is_active = 1 LIMIT 1').bind(id).first();
  }
  return null;
}

async function approveVisit(env, request, user, visitId) {
  const body = await readJson(request);
  const accessCardNumber = requireString(body, 'access_card_number', 'Access card number', 60).toUpperCase();
  const receptionistNotes = optionalString(body, 'receptionist_notes', 1000);
  const personBeingVisited = optionalString(body, 'person_being_visited', 160);

  const visit = await env.DB.prepare('SELECT id, visitor_id, status FROM visits WHERE id = ? LIMIT 1').bind(visitId).first();
  if (!visit) return notFound('Visit not found.');
  if (visit.status !== 'pending') return conflict('Only pending visits can be approved.');

  const duplicateActiveVisit = await env.DB.prepare(
    `SELECT id FROM visits
     WHERE visitor_id = ? AND status = 'inside' AND id <> ?
     LIMIT 1`
  )
    .bind(visit.visitor_id, visitId)
    .first();
  if (duplicateActiveVisit) return conflict('This visitor is already checked in.');

  const activeCard = await env.DB.prepare(
    `SELECT id FROM visits
     WHERE access_card_number = ? AND status = 'inside' AND id <> ?
     LIMIT 1`
  )
    .bind(accessCardNumber, visitId)
    .first();
  if (activeCard) return conflict('This access card is already assigned to a visitor currently inside.');

  await env.DB.prepare(
    `INSERT OR IGNORE INTO access_cards(card_number, label, status)
     VALUES (?, ?, 'available')`
  )
    .bind(accessCardNumber, `Access Card ${accessCardNumber}`)
    .run();

  const card = await env.DB.prepare('SELECT id, status FROM access_cards WHERE card_number = ? LIMIT 1').bind(accessCardNumber).first();
  if (!card) return badRequest('Access card could not be found or created.');
  if (card.status === 'inactive') return conflict('This access card is inactive.');

  const updatePerson = personBeingVisited ? 'person_being_visited = ?, ' : '';
  const values = personBeingVisited
    ? [personBeingVisited, receptionistNotes, accessCardNumber, user.id, visitId]
    : [receptionistNotes, accessCardNumber, user.id, visitId];

  await env.DB.prepare(
    `UPDATE visits
     SET ${updatePerson}receptionist_notes = ?, access_card_number = ?, status = 'inside', approved_at = datetime('now'), approved_by_user_id = ?, check_in_time = datetime('now'), updated_at = datetime('now')
     WHERE id = ?`
  )
    .bind(...values)
    .run();

  await env.DB.prepare("UPDATE access_cards SET status = 'in_use', updated_at = datetime('now') WHERE card_number = ?")
    .bind(accessCardNumber)
    .run();

  await auditLog(env, request, user, 'visit_approved_checked_in', 'visits', visitId, { access_card_number: accessCardNumber });
  return json({ ok: true, visit: await getVisit(env, visitId, false) });
}

async function rejectVisit(env, request, user, visitId) {
  const body = await readJson(request);
  const reason = optionalString(body, 'rejection_reason', 1000);
  const visit = await env.DB.prepare('SELECT id, status FROM visits WHERE id = ? LIMIT 1').bind(visitId).first();
  if (!visit) return notFound('Visit not found.');
  if (visit.status !== 'pending') return conflict('Only pending visits can be rejected.');
  await env.DB.prepare(
    `UPDATE visits
     SET status = 'rejected', rejected_at = datetime('now'), rejected_by_user_id = ?, rejection_reason = ?, updated_at = datetime('now')
     WHERE id = ?`
  )
    .bind(user.id, reason, visitId)
    .run();
  await auditLog(env, request, user, 'visit_rejected', 'visits', visitId, { rejection_reason: reason });
  return json({ ok: true, visit: await getVisit(env, visitId, false) });
}

async function checkoutVisit(env, request, user, visitId) {
  const visit = await env.DB.prepare('SELECT id, status, access_card_number FROM visits WHERE id = ? LIMIT 1').bind(visitId).first();
  if (!visit) return notFound('Visit not found.');
  if (visit.status !== 'inside') return conflict('Only visitors currently inside can be checked out.');
  await env.DB.prepare(
    `UPDATE visits
     SET status = 'checked_out', check_out_time = datetime('now'), updated_at = datetime('now')
     WHERE id = ?`
  )
    .bind(visitId)
    .run();
  if (visit.access_card_number) {
    await env.DB.prepare("UPDATE access_cards SET status = 'available', updated_at = datetime('now') WHERE card_number = ?")
      .bind(visit.access_card_number)
      .run();
  }
  await auditLog(env, request, user, 'visit_checked_out', 'visits', visitId, { access_card_number: visit.access_card_number });
  return json({ ok: true, visit: await getVisit(env, visitId, false) });
}

async function getVisit(env, visitId, maskSensitive) {
  const row = await env.DB.prepare(visitSelectSql('WHERE visits.id = ?', 'LIMIT 1')).bind(visitId).first();
  return row ? mapVisit(row, maskSensitive) : null;
}

async function queryVisits(env, searchParams, maskSensitive = false, hardLimit = 500) {
  const status = validateVisitStatus(searchParams.get('status') || 'all', true);
  const search = escapeLike(searchParams.get('search') || '');
  const limit = Math.min(parsePositiveInt(searchParams.get('limit'), 100, 500), hardLimit);
  const offset = Number.parseInt(searchParams.get('offset') || '0', 10) || 0;
  const from = cleanString(searchParams.get('from'), 20);
  const to = cleanString(searchParams.get('to'), 20);

  const conditions = [];
  const values = [];
  if (status !== 'all') {
    conditions.push('visits.status = ?');
    values.push(status);
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(from)) {
    conditions.push('visits.submitted_at >= ?');
    values.push(`${from} 00:00:00`);
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(to)) {
    conditions.push('visits.submitted_at <= ?');
    values.push(`${to} 23:59:59`);
  }
  if (search) {
    conditions.push(`(
      visitors.full_name LIKE ? OR visitors.full_phone LIKE ? OR visitors.document_number LIKE ? OR
      visitors.company LIKE ? OR visits.access_card_number LIKE ? OR visits.person_being_visited LIKE ? OR visits.purpose LIKE ?
    )`);
    const like = `%${search}%`;
    values.push(like, like, like, like, like, like, like);
  }
  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const sql = visitSelectSql(whereClause, 'ORDER BY visits.submitted_at DESC LIMIT ? OFFSET ?');
  values.push(limit, Math.max(0, offset));
  const result = await env.DB.prepare(sql).bind(...values).all();
  return (result.results || []).map((row) => mapVisit(row, maskSensitive));
}

function visitSelectSql(whereClause = '', tail = '') {
  return `SELECT
      visits.id,
      visits.visitor_id,
      visits.person_being_visited,
      visits.purpose,
      visits.notes,
      visits.receptionist_notes,
      visits.status,
      visits.reception_screen_id,
      visits.access_card_number,
      visits.submitted_at,
      visits.approved_at,
      visits.rejected_at,
      visits.rejection_reason,
      visits.check_in_time,
      visits.check_out_time,
      visitors.full_name,
      visitors.country_code,
      visitors.mobile_number,
      visitors.full_phone,
      visitors.document_type,
      visitors.document_number,
      visitors.company,
      reception_screens.code AS screen_code,
      reception_screens.name_en AS screen_name_en,
      reception_screens.name_ar AS screen_name_ar,
      approver.name AS approved_by_name,
      rejecter.name AS rejected_by_name
    FROM visits
    INNER JOIN visitors ON visitors.id = visits.visitor_id
    LEFT JOIN reception_screens ON reception_screens.id = visits.reception_screen_id
    LEFT JOIN users approver ON approver.id = visits.approved_by_user_id
    LEFT JOIN users rejecter ON rejecter.id = visits.rejected_by_user_id
    ${whereClause}
    ${tail}`;
}

function mapVisit(row, maskSensitive) {
  return {
    ...row,
    document_number: maskSensitive ? maskDocument(row.document_number) : row.document_number
  };
}

async function visitStats(env) {
  const rows = await env.DB.prepare(
    `SELECT
       SUM(CASE WHEN date(submitted_at) = date('now') THEN 1 ELSE 0 END) AS visitors_today,
       SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending,
       SUM(CASE WHEN status = 'inside' THEN 1 ELSE 0 END) AS inside,
       SUM(CASE WHEN status = 'checked_out' AND date(check_out_time) = date('now') THEN 1 ELSE 0 END) AS checked_out_today,
       SUM(CASE WHEN status = 'rejected' AND date(rejected_at) = date('now') THEN 1 ELSE 0 END) AS rejected_today
     FROM visits`
  ).first();
  return {
    visitors_today: rows?.visitors_today || 0,
    pending: rows?.pending || 0,
    inside: rows?.inside || 0,
    checked_out_today: rows?.checked_out_today || 0,
    rejected_today: rows?.rejected_today || 0
  };
}

async function listAccessCards(env, availableOnly) {
  const condition = availableOnly ? "WHERE access_cards.status = 'available'" : '';
  const result = await env.DB.prepare(
    `SELECT access_cards.id, access_cards.card_number, access_cards.label, access_cards.status, access_cards.notes, access_cards.created_at, access_cards.updated_at,
            active.id AS active_visit_id,
            visitors.full_name AS active_visitor_name
     FROM access_cards
     LEFT JOIN visits active ON active.access_card_number = access_cards.card_number AND active.status = 'inside'
     LEFT JOIN visitors ON visitors.id = active.visitor_id
     ${condition}
     ORDER BY access_cards.card_number`
  ).all();
  return result.results || [];
}

function visitsToCsv(visits) {
  const headers = [
    'Visit ID', 'Status', 'Submitted At', 'Check In Time', 'Check Out Time', 'Full Name', 'Full Phone',
    'Document Type', 'Document Number', 'Company', 'Person Being Visited', 'Purpose', 'Access Card',
    'Screen Code', 'Approved By', 'Rejected By', 'Rejection Reason', 'Guest Notes', 'Receptionist Notes'
  ];
  const rows = visits.map((visit) => [
    visit.id,
    visit.status,
    visit.submitted_at,
    visit.check_in_time,
    visit.check_out_time,
    visit.full_name,
    visit.full_phone,
    visit.document_type,
    visit.document_number,
    visit.company,
    visit.person_being_visited,
    visit.purpose,
    visit.access_card_number,
    visit.screen_code,
    visit.approved_by_name,
    visit.rejected_by_name,
    visit.rejection_reason,
    visit.notes,
    visit.receptionist_notes
  ]);
  return [headers, ...rows].map((row) => row.map(csvCell).join(',')).join('\n');
}

function csvCell(value) {
  const text = value === null || value === undefined ? '' : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}
