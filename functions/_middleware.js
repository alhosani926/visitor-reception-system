import { adminExists, getCurrentUser, hasRole } from './lib/auth.js';
import { redirect } from './lib/http.js';

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/$/, '') || '/';

  if (path.startsWith('/api') || path.startsWith('/assets') || path === '/' || path === '/register' || path.startsWith('/register/') || path === '/qr/verify' || path.startsWith('/qr/verify/')) {
    return context.next();
  }

  if (path === '/admin/login' || path.startsWith('/admin/login/') || path === '/admin/setup' || path.startsWith('/admin/setup/')) {
    return context.next();
  }
  if (path === '/reception/login' || path.startsWith('/reception/login/')) return context.next();
  if (path === '/security/login' || path.startsWith('/security/login/')) return context.next();

  if (path === '/admin') return redirect('/admin/dashboard');
  if (path === '/reception') return redirect('/reception/dashboard');
  if (path === '/security') return redirect('/security/dashboard');

  if (path.startsWith('/admin')) {
    if (!(await adminExists(env))) return redirect('/admin/setup');
    return await requirePageRole(context, ['admin'], '/admin/login');
  }
  if (path.startsWith('/reception')) {
    return await requirePageRole(context, ['receptionist'], '/reception/login');
  }
  if (path.startsWith('/security')) {
    return await requirePageRole(context, ['security'], '/security/login');
  }

  return context.next();
}

async function requirePageRole(context, roles, loginPath) {
  const { request, env } = context;
  const user = await getCurrentUser(env, request);
  const url = new URL(request.url);
  if (!user) {
    return redirect(`${loginPath}?next=${encodeURIComponent(url.pathname + url.search)}`);
  }
  if (!hasRole(user, roles)) {
    return redirect('/register');
  }
  return context.next();
}
