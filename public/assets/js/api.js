export async function apiGet(path) {
  return await apiRequest(path, { method: 'GET' });
}

export async function apiPost(path, body = {}) {
  return await apiRequest(path, { method: 'POST', body });
}

export async function apiPatch(path, body = {}) {
  return await apiRequest(path, { method: 'PATCH', body });
}

export async function apiRequest(path, options = {}) {
  const init = {
    method: options.method || 'GET',
    headers: {
      accept: 'application/json',
      ...(options.headers || {})
    },
    credentials: 'same-origin'
  };

  if (options.body !== undefined) {
    init.headers['content-type'] = 'application/json';
    init.body = JSON.stringify(options.body);
  }

  const response = await fetch(path, init);
  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : { ok: response.ok, text: await response.text() };

  if (!response.ok || data.ok === false) {
    const error = new Error(data.error || `Request failed with status ${response.status}`);
    error.status = response.status;
    error.data = data;
    throw error;
  }
  return data;
}

export function reportError(error) {
  if (error?.status === 401) {
    window.location.href = loginPathForCurrentArea();
    return;
  }
  return error?.message || 'Unexpected error.';
}

function loginPathForCurrentArea() {
  const path = window.location.pathname;
  if (path.startsWith('/admin')) return '/admin/login';
  if (path.startsWith('/reception')) return '/reception/login';
  if (path.startsWith('/security')) return '/security/login';
  return '/register';
}
