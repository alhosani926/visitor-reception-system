export function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      ...extraHeaders
    }
  });
}

export function csv(text, filename = 'export.csv') {
  return new Response(text, {
    status: 200,
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': `attachment; filename="${filename}"`,
      'cache-control': 'no-store'
    }
  });
}

export function redirect(location, status = 302) {
  return new Response(null, { status, headers: { location } });
}

export function badRequest(message, details = undefined) {
  return json({ ok: false, error: message, details }, 400);
}

export function unauthorized(message = 'Login required') {
  return json({ ok: false, error: message }, 401);
}

export function forbidden(message = 'Permission denied') {
  return json({ ok: false, error: message }, 403);
}

export function notFound(message = 'Not found') {
  return json({ ok: false, error: message }, 404);
}

export function conflict(message = 'Conflict') {
  return json({ ok: false, error: message }, 409);
}

export async function readJson(request) {
  const contentType = request.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    return {};
  }
  try {
    return await request.json();
  } catch (_error) {
    throw new Error('Invalid JSON body');
  }
}
