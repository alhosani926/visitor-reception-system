export async function first(statement) {
  return await statement.first();
}

export async function all(statement) {
  const result = await statement.all();
  return result.results || [];
}

export async function run(statement) {
  return await statement.run();
}

export async function auditLog(env, request, actor, action, entityType = null, entityId = null, details = null) {
  try {
    await env.DB.prepare(
      `INSERT INTO audit_logs(actor_user_id, actor_name, actor_role, action, entity_type, entity_id, details_json, ip_address, user_agent)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        actor?.id || null,
        actor?.name || null,
        actor?.role || null,
        action,
        entityType,
        entityId,
        details ? JSON.stringify(details) : null,
        request?.headers?.get('cf-connecting-ip') || request?.headers?.get('x-forwarded-for') || null,
        request?.headers?.get('user-agent') || null
      )
      .run();
  } catch (error) {
    console.error('auditLog failed', error);
  }
}

export function toBooleanInt(value) {
  return value === true || value === 1 || value === '1' || value === 'true' ? 1 : 0;
}

export function publicUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    name: user.name,
    username: user.username,
    role: user.role,
    is_active: user.is_active,
    last_login_at: user.last_login_at || null
  };
}
