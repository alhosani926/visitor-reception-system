import { apiGet, apiPost } from './api.js';
import { applyI18n, currentLang, roleLabel, setupLanguageSwitcher, statusLabel, t } from './i18n.js';

export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

export function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

export function formatDate(value) {
  if (!value) return '-';
  const date = new Date(String(value).replace(' ', 'T') + 'Z');
  if (Number.isNaN(date.getTime())) return escapeHtml(value);
  return new Intl.DateTimeFormat(currentLang() === 'ar' ? 'ar-AE' : 'en-GB', {
    year: 'numeric', month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit'
  }).format(date);
}

export function statusBadge(status) {
  const safe = escapeHtml(status || '');
  return `<span class="badge status-${safe}">${escapeHtml(statusLabel(status))}</span>`;
}

export function roleBadge(role) {
  return `<span class="badge status-${role === 'admin' ? 'inside' : 'available'}">${escapeHtml(roleLabel(role))}</span>`;
}

export async function initPageChrome(requiredRole = null) {
  setupLanguageSwitcher();
  highlightCurrentNav();
  const logoutButton = $('[data-logout]');
  if (logoutButton) {
    logoutButton.addEventListener('click', async () => {
      await apiPost('/api/auth/logout');
      window.location.href = logoutButton.dataset.logout || '/register';
    });
  }

  if (requiredRole) {
    const { user } = await apiGet('/api/auth/me');
    if (!user) {
      window.location.href = loginPath(requiredRole);
      return null;
    }
    const userLabel = $('[data-user-label]');
    if (userLabel) userLabel.textContent = `${user.name} (${roleLabel(user.role)})`;
    return user;
  }
  return null;
}

export function highlightCurrentNav() {
  const current = window.location.pathname.replace(/\/$/, '');
  $$('[data-nav] a').forEach((link) => {
    const href = link.getAttribute('href')?.replace(/\/$/, '');
    link.classList.toggle('active', href === current);
  });
}

export function loginPath(role) {
  if (role === 'admin') return '/admin/login';
  if (role === 'receptionist') return '/reception/login';
  if (role === 'security') return '/security/login';
  return '/register';
}

export function setAlert(container, message, type = 'info') {
  if (!container) return;
  container.innerHTML = `<div class="alert ${escapeHtml(type)}">${escapeHtml(message)}</div>`;
}

export function clearAlert(container) {
  if (container) container.innerHTML = '';
}

export function setLoading(button, isLoading, label = null) {
  if (!button) return;
  if (isLoading) {
    button.dataset.originalText = button.textContent;
    button.textContent = label || t('loading');
    button.disabled = true;
  } else {
    button.textContent = button.dataset.originalText || button.textContent;
    button.disabled = false;
  }
}

export function renderStats(container, stats) {
  if (!container) return;
  const items = [
    ['visitorsToday', stats.visitors_today || 0],
    ['pendingVisitors', stats.pending || 0],
    ['insideNow', stats.inside || 0],
    ['checkedOutToday', stats.checked_out_today || 0],
    ['rejectedToday', stats.rejected_today || 0]
  ];
  container.innerHTML = items.map(([label, value]) => `
    <div class="stat-card">
      <span>${escapeHtml(t(label))}</span>
      <strong>${escapeHtml(value)}</strong>
    </div>
  `).join('');
}

export function renderEmpty(colspan = 8) {
  return `<tr><td colspan="${colspan}" class="empty">${escapeHtml(t('noData'))}</td></tr>`;
}

export function getFormData(form) {
  const data = {};
  new FormData(form).forEach((value, key) => {
    data[key] = typeof value === 'string' ? value.trim() : value;
  });
  return data;
}

export function queryStringFromForm(form) {
  const params = new URLSearchParams();
  Object.entries(getFormData(form)).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') params.set(key, value);
  });
  return params.toString();
}

export async function openFormModal({ title, fields, submitLabel = 'save', cancelLabel = 'cancel' }) {
  return new Promise((resolve) => {
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    const card = document.createElement('div');
    card.className = 'modal-card';
    const heading = document.createElement('h3');
    heading.textContent = title;
    const form = document.createElement('form');
    form.className = 'grid';

    fields.forEach((field) => {
      const wrapper = document.createElement('label');
      wrapper.className = 'field';
      const label = document.createElement('span');
      label.textContent = field.label;
      wrapper.append(label);
      let input;
      if (field.type === 'textarea') {
        input = document.createElement('textarea');
      } else if (field.type === 'select') {
        input = document.createElement('select');
        (field.options || []).forEach((option) => {
          const opt = document.createElement('option');
          opt.value = option.value;
          opt.textContent = option.label;
          input.append(opt);
        });
      } else {
        input = document.createElement('input');
        input.type = field.type || 'text';
      }
      input.name = field.name;
      input.required = Boolean(field.required);
      if (field.value !== undefined && field.value !== null) input.value = field.value;
      if (field.placeholder) input.placeholder = field.placeholder;
      wrapper.append(input);
      form.append(wrapper);
    });

    const actions = document.createElement('div');
    actions.className = 'action-row';
    const submit = document.createElement('button');
    submit.className = 'btn btn-primary';
    submit.type = 'submit';
    submit.textContent = t(submitLabel);
    const cancel = document.createElement('button');
    cancel.className = 'btn btn-muted';
    cancel.type = 'button';
    cancel.textContent = t(cancelLabel);
    actions.append(submit, cancel);
    form.append(actions);
    card.append(heading, form);
    backdrop.append(card);
    document.body.append(backdrop);
    applyI18n(backdrop);

    const close = (value) => {
      backdrop.remove();
      resolve(value);
    };
    cancel.addEventListener('click', () => close(null));
    backdrop.addEventListener('click', (event) => {
      if (event.target === backdrop) close(null);
    });
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      close(getFormData(form));
    });
  });
}

export function showBadge(visit) {
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop no-print';
  backdrop.innerHTML = `
    <div class="modal-card">
      <div class="print-area badge-preview">
        <img src="/assets/logo.png" alt="Logo">
        <div class="badge-title">${escapeHtml(t('badgeTitle'))}</div>
        ${badgeLine(t('visitor'), visit.full_name)}
        ${badgeLine(t('company'), visit.company || '-')}
        ${badgeLine(t('host'), visit.person_being_visited)}
        ${badgeLine(t('purpose'), visit.purpose)}
        ${badgeLine(t('card'), visit.access_card_number || '-')}
        ${badgeLine(t('dateTime'), formatDate(visit.check_in_time || visit.submitted_at))}
        ${badgeLine(t('status'), statusLabel(visit.status))}
      </div>
      <div class="action-row no-print">
        <button class="btn btn-primary" data-print>${escapeHtml(t('printBadge'))}</button>
        <button class="btn btn-muted" data-close>${escapeHtml(t('close'))}</button>
      </div>
    </div>`;
  document.body.append(backdrop);
  $('[data-close]', backdrop).addEventListener('click', () => backdrop.remove());
  $('[data-print]', backdrop).addEventListener('click', () => window.print());
}

function badgeLine(label, value) {
  return `<div class="badge-line"><span>${escapeHtml(label)}</span><strong>${escapeHtml(value || '-')}</strong></div>`;
}
