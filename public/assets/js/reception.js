import { apiGet, apiPost } from './api.js';
import { currentLang, t } from './i18n.js';
import {
  $, escapeHtml, formatDate, getFormData, initPageChrome, openFormModal, queryStringFromForm,
  renderEmpty, renderStats, setAlert, showBadge, statusBadge
} from './shared.js';

let refreshTimer = null;

window.addEventListener('DOMContentLoaded', async () => {
  await initPageChrome('receptionist');
  const page = document.body.dataset.page;
  if (page === 'reception-dashboard') await initDashboard();
  if (page === 'reception-pending') await initListPage('pending');
  if (page === 'reception-current') await initListPage('inside');
});

async function initDashboard() {
  await refreshDashboard();
  refreshTimer = setInterval(refreshDashboard, 10000);
  window.addEventListener('beforeunload', () => clearInterval(refreshTimer));
}

async function refreshDashboard() {
  const stats = await apiGet('/api/reception/stats');
  renderStats($('#stats-grid'), stats.stats);
  await Promise.all([
    loadVisits('/api/reception/visits?status=pending&limit=8', $('#pending-body')),
    loadVisits('/api/reception/visits?status=inside&limit=8', $('#current-body'))
  ]);
}

async function initListPage(status) {
  const form = $('#visits-filter-form');
  if (form) {
    form.elements.status.value = status;
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      await loadFilteredVisits();
    });
  }
  $('#refresh-list')?.addEventListener('click', loadFilteredVisits);
  await loadFilteredVisits();
  refreshTimer = setInterval(loadFilteredVisits, 10000);
  window.addEventListener('beforeunload', () => clearInterval(refreshTimer));
}

async function loadFilteredVisits() {
  const form = $('#visits-filter-form');
  const qs = form ? queryStringFromForm(form) : '';
  await loadVisits(`/api/reception/visits${qs ? `?${qs}` : ''}`, $('#visits-body'));
}

async function loadVisits(path, tbody) {
  if (!tbody) return;
  tbody.innerHTML = `<tr><td colspan="10" class="loading">${escapeHtml(t('loading'))}</td></tr>`;
  try {
    const result = await apiGet(path);
    renderVisits(tbody, result.visits || []);
  } catch (error) {
    tbody.innerHTML = `<tr><td colspan="10" class="alert error">${escapeHtml(error.message)}</td></tr>`;
  }
}

function renderVisits(tbody, visits) {
  if (!visits.length) {
    tbody.innerHTML = renderEmpty(10);
    return;
  }
  tbody.innerHTML = visits.map((visit) => `
    <tr>
      <td>${escapeHtml(visit.id)}</td>
      <td>${statusBadge(visit.status)}</td>
      <td><strong>${escapeHtml(visit.full_name)}</strong><br><span class="hint">${escapeHtml(visit.full_phone)}</span></td>
      <td>${escapeHtml(visit.document_type === 'passport' ? (currentLang() === 'ar' ? 'جواز السفر' : 'Passport') : (currentLang() === 'ar' ? 'الهوية الإماراتية' : 'Emirates ID'))}<br><span class="hint">${escapeHtml(visit.document_number)}</span></td>
      <td>${escapeHtml(visit.company || '-')}</td>
      <td>${escapeHtml(visit.person_being_visited)}<br><span class="hint">${escapeHtml(visit.purpose)}</span></td>
      <td>${escapeHtml(visit.access_card_number || '-')}</td>
      <td>${escapeHtml(visit.screen_code || '-')}</td>
      <td>${formatDate(visit.submitted_at)}${visit.check_in_time ? `<br><span class="hint">${formatDate(visit.check_in_time)}</span>` : ''}</td>
      <td class="action-row">${actionButtons(visit)}</td>
    </tr>
  `).join('');

  tbody.querySelectorAll('button[data-action]').forEach((button) => {
    button.addEventListener('click', () => handleAction(button.dataset.action, button.dataset.id, visits.find((visit) => String(visit.id) === button.dataset.id)));
  });
}

function actionButtons(visit) {
  if (visit.status === 'pending') {
    return `
      <button class="btn btn-success" data-action="approve" data-id="${escapeHtml(visit.id)}">${escapeHtml(t('approve'))}</button>
      <button class="btn btn-danger" data-action="reject" data-id="${escapeHtml(visit.id)}">${escapeHtml(t('reject'))}</button>
    `;
  }
  if (visit.status === 'inside') {
    return `
      <button class="btn btn-warning" data-action="checkout" data-id="${escapeHtml(visit.id)}">${escapeHtml(t('checkout'))}</button>
      <button class="btn btn-muted" data-action="badge" data-id="${escapeHtml(visit.id)}">${escapeHtml(t('printBadge'))}</button>
    `;
  }
  return `<button class="btn btn-muted" data-action="badge" data-id="${escapeHtml(visit.id)}">${escapeHtml(t('printBadge'))}</button>`;
}

async function handleAction(action, id, visit) {
  const alertBox = $('#reception-alert');
  try {
    if (action === 'approve') {
      const cards = await apiGet('/api/reception/access-cards?available=1');
      const options = (cards.cards || []).map((card) => ({ value: card.card_number, label: card.card_number }));
      const fields = [
        options.length
          ? { name: 'access_card_number', label: t('accessCardNumber'), type: 'select', required: true, options }
          : { name: 'access_card_number', label: t('accessCardNumber'), type: 'text', required: true },
        { name: 'person_being_visited', label: t('personBeingVisited'), type: 'text', value: visit.person_being_visited, required: true },
        { name: 'receptionist_notes', label: t('receptionistNotes'), type: 'textarea' }
      ];
      const data = await openFormModal({ title: t('approve'), fields, submitLabel: 'approve' });
      if (!data) return;
      await apiPost(`/api/reception/visits/${id}/approve`, data);
    }

    if (action === 'reject') {
      const data = await openFormModal({
        title: t('reject'),
        submitLabel: 'reject',
        fields: [{ name: 'rejection_reason', label: t('rejectionReason'), type: 'textarea' }]
      });
      if (!data) return;
      await apiPost(`/api/reception/visits/${id}/reject`, data);
    }

    if (action === 'checkout') {
      if (!window.confirm(t('checkout'))) return;
      await apiPost(`/api/reception/visits/${id}/checkout`, {});
    }

    if (action === 'badge') {
      showBadge(visit);
      return;
    }

    setAlert(alertBox, t('actionCompleted'), 'success');
    if (document.body.dataset.page === 'reception-dashboard') await refreshDashboard();
    else await loadFilteredVisits();
  } catch (error) {
    setAlert(alertBox, error.message, 'error');
  }
}
