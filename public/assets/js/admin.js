import { apiGet, apiPatch, apiPost } from './api.js';
import { currentLang, roleLabel, statusLabel, t } from './i18n.js';
import {
  $, escapeHtml, formatDate, getFormData, initPageChrome, openFormModal, queryStringFromForm,
  renderEmpty, renderStats, setAlert, setLoading, statusBadge, roleBadge
} from './shared.js';

window.addEventListener('DOMContentLoaded', async () => {
  await initPageChrome('admin');
  const page = document.body.dataset.page;
  if (page === 'admin-dashboard') await initDashboard();
  if (page === 'admin-users') await initUsers();
  if (page === 'admin-reports') await initReports();
  if (page === 'admin-settings') await initSettings();
});

async function initDashboard() {
  await loadStats();
  await loadRecentVisits('/api/admin/visits?limit=12', $('#recent-visits-body'));
}

async function loadStats() {
  const result = await apiGet('/api/admin/stats');
  renderStats($('#stats-grid'), result.stats);
}

async function loadRecentVisits(path, tbody) {
  tbody.innerHTML = `<tr><td colspan="9" class="loading">${escapeHtml(t('loading'))}</td></tr>`;
  const result = await apiGet(path);
  renderVisitsRows(tbody, result.visits || [], false);
}

function renderVisitsRows(tbody, visits) {
  if (!tbody) return;
  if (!visits.length) {
    tbody.innerHTML = renderEmpty(9);
    return;
  }
  tbody.innerHTML = visits.map((visit) => `
    <tr>
      <td>${escapeHtml(visit.id)}</td>
      <td>${statusBadge(visit.status)}</td>
      <td><strong>${escapeHtml(visit.full_name)}</strong><br><span class="hint">${escapeHtml(visit.full_phone)}</span></td>
      <td>${escapeHtml(documentLabel(visit.document_type))}<br><span class="hint">${escapeHtml(visit.document_number)}</span></td>
      <td>${escapeHtml(visit.company || '-')}</td>
      <td>${escapeHtml(visit.person_being_visited)}</td>
      <td>${escapeHtml(visit.access_card_number || '-')}</td>
      <td>${escapeHtml(visit.screen_code || '-')}</td>
      <td>${formatDate(visit.submitted_at)}</td>
    </tr>
  `).join('');
}

async function initUsers() {
  await loadUsers();
  const form = $('#create-user-form');
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = form.querySelector('button[type="submit"]');
    const alertBox = $('#users-alert');
    setLoading(button, true);
    try {
      await apiPost('/api/admin/users', getFormData(form));
      form.reset();
      setAlert(alertBox, t('actionCompleted'), 'success');
      await loadUsers();
    } catch (error) {
      setAlert(alertBox, error.message, 'error');
    } finally {
      setLoading(button, false);
    }
  });

  $('#users-body').addEventListener('click', async (event) => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;
    const id = button.dataset.id;
    const alertBox = $('#users-alert');
    try {
      if (button.dataset.action === 'toggle') {
        await apiPatch(`/api/admin/users/${id}`, { is_active: button.dataset.active !== '1' });
      }
      if (button.dataset.action === 'reset') {
        const data = await openFormModal({
          title: t('resetPassword'),
          submitLabel: 'save',
          fields: [{ name: 'password', label: t('password'), type: 'password', required: true, placeholder: t('passwordPolicy') }]
        });
        if (!data) return;
        await apiPost(`/api/admin/users/${id}/reset-password`, data);
      }
      setAlert(alertBox, t('actionCompleted'), 'success');
      await loadUsers();
    } catch (error) {
      setAlert(alertBox, error.message, 'error');
    }
  });
}

async function loadUsers() {
  const tbody = $('#users-body');
  tbody.innerHTML = `<tr><td colspan="8" class="loading">${escapeHtml(t('loading'))}</td></tr>`;
  const result = await apiGet('/api/admin/users');
  const users = result.users || [];
  if (!users.length) {
    tbody.innerHTML = renderEmpty(8);
    return;
  }
  tbody.innerHTML = users.map((user) => `
    <tr>
      <td>${escapeHtml(user.id)}</td>
      <td><strong>${escapeHtml(user.name)}</strong><br><span class="hint">${escapeHtml(user.username)}</span></td>
      <td>${roleBadge(user.role)}</td>
      <td>${user.is_active ? `<span class="badge status-available">${escapeHtml(t('enabled'))}</span>` : `<span class="badge status-rejected">${escapeHtml(t('disabled'))}</span>`}</td>
      <td>${formatDate(user.created_at)}</td>
      <td>${formatDate(user.last_login_at)}</td>
      <td class="action-row">
        <button class="btn btn-muted" data-action="reset" data-id="${escapeHtml(user.id)}">${escapeHtml(t('resetPassword'))}</button>
        ${user.role === 'admin' ? '' : `<button class="btn ${user.is_active ? 'btn-danger' : 'btn-success'}" data-action="toggle" data-id="${escapeHtml(user.id)}" data-active="${user.is_active ? '1' : '0'}">${escapeHtml(user.is_active ? t('disable') : t('enable'))}</button>`}
      </td>
    </tr>
  `).join('');
}

async function initReports() {
  const form = $('#reports-filter-form');
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    await loadReports();
  });
  $('#export-reports').addEventListener('click', () => {
    const qs = queryStringFromForm(form);
    window.location.href = `/api/admin/reports?${qs ? `${qs}&` : ''}format=csv`;
  });
  await loadReports();
}

async function loadReports() {
  const tbody = $('#reports-body');
  const form = $('#reports-filter-form');
  tbody.innerHTML = `<tr><td colspan="9" class="loading">${escapeHtml(t('loading'))}</td></tr>`;
  const qs = queryStringFromForm(form);
  const result = await apiGet(`/api/admin/reports${qs ? `?${qs}` : ''}`);
  renderVisitsRows(tbody, result.visits || []);
}

async function initSettings() {
  await Promise.all([loadCards(), loadScreens(), loadHosts(), loadSettings(), loadAuditLogs()]);
  initCardForm();
  initScreenForm();
  initHostForm();
  initSettingForm();
}

function initCardForm() {
  const form = $('#add-card-form');
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const alertBox = $('#settings-alert');
    try {
      await apiPost('/api/admin/access-cards', getFormData(form));
      form.reset();
      setAlert(alertBox, t('actionCompleted'), 'success');
      await loadCards();
    } catch (error) {
      setAlert(alertBox, error.message, 'error');
    }
  });
  $('#cards-body').addEventListener('click', async (event) => {
    const button = event.target.closest('button[data-card-status]');
    if (!button) return;
    try {
      await apiPatch(`/api/admin/access-cards/${button.dataset.id}`, { status: button.dataset.cardStatus });
      await loadCards();
    } catch (error) {
      setAlert($('#settings-alert'), error.message, 'error');
    }
  });
}

async function loadCards() {
  const tbody = $('#cards-body');
  if (!tbody) return;
  const result = await apiGet('/api/admin/access-cards');
  const cards = result.cards || [];
  tbody.innerHTML = cards.length ? cards.map((card) => `
    <tr>
      <td>${escapeHtml(card.card_number)}</td>
      <td>${escapeHtml(card.label || '-')}</td>
      <td><span class="badge status-${escapeHtml(card.status)}">${escapeHtml(statusLabel(card.status))}</span></td>
      <td>${escapeHtml(card.active_visitor_name || '-')}</td>
      <td class="action-row">
        <button class="btn btn-success" data-id="${escapeHtml(card.id)}" data-card-status="available">${escapeHtml(t('available'))}</button>
        <button class="btn btn-danger" data-id="${escapeHtml(card.id)}" data-card-status="inactive">${escapeHtml(t('inactive'))}</button>
      </td>
    </tr>
  `).join('') : renderEmpty(5);
}

function initScreenForm() {
  const form = $('#add-screen-form');
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    try {
      await apiPost('/api/admin/reception-screens', getFormData(form));
      form.reset();
      await loadScreens();
    } catch (error) {
      setAlert($('#settings-alert'), error.message, 'error');
    }
  });
  $('#screens-body').addEventListener('click', async (event) => {
    const button = event.target.closest('button[data-screen-active]');
    if (!button) return;
    try {
      await apiPatch(`/api/admin/reception-screens/${button.dataset.id}`, { is_active: button.dataset.screenActive === '1' });
      await loadScreens();
    } catch (error) {
      setAlert($('#settings-alert'), error.message, 'error');
    }
  });
}

async function loadScreens() {
  const tbody = $('#screens-body');
  if (!tbody) return;
  const result = await apiGet('/api/admin/reception-screens');
  const screens = result.screens || [];
  tbody.innerHTML = screens.length ? screens.map((screen) => `
    <tr>
      <td>${escapeHtml(screen.code)}</td>
      <td>${escapeHtml(currentLang() === 'ar' ? screen.name_ar : screen.name_en)}</td>
      <td>${escapeHtml(screen.reception_area || '-')}</td>
      <td>${screen.is_active ? t('enabled') : t('disabled')}</td>
      <td class="action-row"><button class="btn ${screen.is_active ? 'btn-danger' : 'btn-success'}" data-id="${escapeHtml(screen.id)}" data-screen-active="${screen.is_active ? '0' : '1'}">${escapeHtml(screen.is_active ? t('disable') : t('enable'))}</button></td>
    </tr>
  `).join('') : renderEmpty(5);
}

function initHostForm() {
  const form = $('#add-host-form');
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    try {
      await apiPost('/api/admin/hosts', getFormData(form));
      form.reset();
      await loadHosts();
    } catch (error) {
      setAlert($('#settings-alert'), error.message, 'error');
    }
  });
  $('#hosts-body').addEventListener('click', async (event) => {
    const button = event.target.closest('button[data-host-active]');
    if (!button) return;
    try {
      await apiPatch(`/api/admin/hosts/${button.dataset.id}`, { is_active: button.dataset.hostActive === '1' });
      await loadHosts();
    } catch (error) {
      setAlert($('#settings-alert'), error.message, 'error');
    }
  });
}

async function loadHosts() {
  const tbody = $('#hosts-body');
  if (!tbody) return;
  const result = await apiGet('/api/admin/hosts');
  const hosts = result.hosts || [];
  tbody.innerHTML = hosts.length ? hosts.map((host) => `
    <tr>
      <td>${escapeHtml(host.name)}</td>
      <td>${escapeHtml(host.department || '-')}</td>
      <td>${escapeHtml(host.email || '-')}</td>
      <td>${host.is_active ? t('enabled') : t('disabled')}</td>
      <td><button class="btn ${host.is_active ? 'btn-danger' : 'btn-success'}" data-id="${escapeHtml(host.id)}" data-host-active="${host.is_active ? '0' : '1'}">${escapeHtml(host.is_active ? t('disable') : t('enable'))}</button></td>
    </tr>
  `).join('') : renderEmpty(5);
}

function initSettingForm() {
  const form = $('#setting-form');
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    try {
      await apiPost('/api/admin/settings', getFormData(form));
      form.reset();
      await loadSettings();
    } catch (error) {
      setAlert($('#settings-alert'), error.message, 'error');
    }
  });
}

async function loadSettings() {
  const tbody = $('#settings-body');
  if (!tbody) return;
  const result = await apiGet('/api/admin/settings');
  const settings = result.settings || [];
  tbody.innerHTML = settings.length ? settings.map((item) => `
    <tr>
      <td>${escapeHtml(item.key)}</td>
      <td>${escapeHtml(item.value)}</td>
      <td>${escapeHtml(item.description || '-')}</td>
      <td>${formatDate(item.updated_at)}</td>
    </tr>
  `).join('') : renderEmpty(4);
}

async function loadAuditLogs() {
  const tbody = $('#audit-body');
  if (!tbody) return;
  const result = await apiGet('/api/admin/audit-logs?limit=50');
  const logs = result.logs || [];
  tbody.innerHTML = logs.length ? logs.map((log) => `
    <tr>
      <td>${formatDate(log.created_at)}</td>
      <td>${escapeHtml(log.actor_name || '-')}</td>
      <td>${escapeHtml(log.action)}</td>
      <td>${escapeHtml(log.entity_type || '-')} #${escapeHtml(log.entity_id || '-')}</td>
    </tr>
  `).join('') : renderEmpty(4);
}

function documentLabel(type) {
  if (type === 'emirates_id') return currentLang() === 'ar' ? 'الهوية الإماراتية' : 'Emirates ID';
  if (type === 'passport') return currentLang() === 'ar' ? 'جواز السفر' : 'Passport';
  return type || '-';
}
