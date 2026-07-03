import { publicUser } from './db.js';
import { randomToken, sha256Hex } from './crypto.js';

export function getCookie(request, name) {
  const cookieHeader = request.headers.get('cookie') || '';
  const parts = cookieHeader.split(';');
  for (const part of parts) {
    const [rawKey, ...rawValue] = part.trim().split('=');
    if (rawKey === name) {
      return decodeURIComponent(rawValue.join('='));
    }
  }
  return null;
}

export function getSessionCookieName(env) {
  return env.SESSION_COOKIE_NAME || 'vras_session';
}

export function sqliteDate(date = new Date()) {
  return date.toISOString().slice(0, 19).replace('T', ' ');
}

export function sessionTtlHours(env) {
  const value = Number(env.SESSION_TTL_HOURS || 12);
  if (!Number.isFinite(value) || value < 1 || value > 72) return 12;
  return value;
}

export async function createSession(env, request, user) {
  const token = randomToken(32);
  const tokenHash = await sha256Hex(token);
  const ttlHours = sessionTtlHours(env);
  const expiresAt = sqliteDate(new Date(Date.now() + ttlHours * 60 * 60 * 1000));

  await env.DB.prepare(
    `INSERT INTO sessions(user_id, token_hash, user_agent, ip_address, expires_at)
     VALUES (?, ?, ?, ?, ?)`
  )
    .bind(
      user.id,
      tokenHash,
      request.headers.get('user-agent') || null,
      request.headers.get('cf-connecting-ip') || request.headers.get('x-forwarded-for') || null,
      expiresAt
    )
    .run();

  await env.DB.prepare('UPDATE users SET last_login_at = datetime(\'now\'), updated_at = datetime(\'now\') WHERE id = ?')
    .bind(user.id)
    .run();

  return buildSessionCookie(env, request, token, ttlHours * 60 * 60);
}

export async function revokeCurrentSession(env, request) {
  const cookieName = getSessionCookieName(env);
  const token = getCookie(request, cookieName);
  if (token) {
    const tokenHash = await sha256Hex(token);
    await env.DB.prepare('UPDATE sessions SET revoked_at = datetime(\'now\') WHERE token_hash = ? AND revoked_at IS NULL')
      .bind(tokenHash)
      .run();
  }
  return clearSessionCookie(env, request);
}

export async function getCurrentUser(env, request) {
  const token = getCookie(request, getSessionCookieName(env));
  if (!token) return null;
  const tokenHash = await sha256Hex(token);
  const row = await env.DB.prepare(
    `SELECT users.id, users.name, users.username, users.role, users.is_active, users.last_login_at, sessions.expires_at
     FROM sessions
     INNER JOIN users ON users.id = sessions.user_id
     WHERE sessions.token_hash = ?
       AND sessions.revoked_at IS NULL
       AND sessions.expires_at > datetime('now')
       AND users.is_active = 1
     LIMIT 1`
  )
    .bind(tokenHash)
    .first();
  return row || null;
}

export function hasRole(user, roles = []) {
  if (!user) return false;
  if (user.role === 'admin') return true;
  return roles.includes(user.role);
}

export async function requireUser(env, request, roles = []) {
  const user = await getCurrentUser(env, request);
  if (!user) return { ok: false, status: 401, error: 'Login required' };
  if (roles.length > 0 && !hasRole(user, roles)) {
    return { ok: false, status: 403, error: 'Permission denied' };
  }
  return { ok: true, user };
}

export function roleHome(role) {
  if (role === 'admin') return '/admin/dashboard';
  if (role === 'receptionist') return '/reception/dashboard';
  if (role === 'security') return '/security/dashboard';
  return '/register';
}

export function publicSessionUser(user) {
  return publicUser(user);
}

export async function adminExists(env) {
  const row = await env.DB.prepare("SELECT id FROM users WHERE role = 'admin' LIMIT 1").first();
  return Boolean(row);
}

export function normalizeUsername(username) {
  return String(username || '').trim().toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 64);
}

export function usernameError(username) {
  if (!username || username.length < 3) return 'Username must be at least 3 characters.';
  if (!/^[a-z0-9._-]+$/.test(username)) return 'Username can include lowercase letters, numbers, dot, underscore, and hyphen only.';
  return null;
}

export function loginRoleAllowed(userRole, roleHint) {
  if (!roleHint) return true;
  if (roleHint === 'admin') return userRole === 'admin';
  if (roleHint === 'receptionist') return userRole === 'admin' || userRole === 'receptionist';
  if (roleHint === 'security') return userRole === 'admin' || userRole === 'security';
  return false;
}

function buildSessionCookie(env, request, token, maxAgeSeconds) {
  const secure = shouldUseSecureCookie(env, request) ? '; Secure' : '';
  return `${getSessionCookieName(env)}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSeconds}${secure}`;
}

function clearSessionCookie(env, request) {
  const secure = shouldUseSecureCookie(env, request) ? '; Secure' : '';
  return `${getSessionCookieName(env)}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
}

function shouldUseSecureCookie(env, request) {
  if (env.COOKIE_SECURE === 'true') return true;
  if (env.COOKIE_SECURE === 'false') return false;
  try {
    return new URL(request.url).protocol === 'https:';
  } catch (_error) {
    return true;
  }
}
