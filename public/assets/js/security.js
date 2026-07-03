import { apiGet } from './api.js';
import { currentLang, t } from './i18n.js';
import { $, escapeHtml, formatDate, initPageChrome, renderEmpty, setAlert, statusBadge } from './shared.js';

let timer = null;

window.addEventListener('DOMContentLoaded', async () => {
  await initPageChrome('security');
  $('#refresh-security')?.addEventListener('click', loadCurrentVisitors);
  await loadCurrentVisitors();
  timer = setInterval(loadCurrentVisitors, 10000);
  window.addEventListener('beforeunload', () => clearInterval(timer));
});

async function loadCurrentVisitors() {
  const tbody = $('#security-current-body');
  if (!tbody) return;
  tbody.innerHTML = `<tr><td colspan="9" class="loading">${escapeHtml(t('loading'))}</td></tr>`;
  try {
    const result = await apiGet('/api/security/current-visitors?limit=300');
    const visits = result.visits || [];
    if (!visits.length) {
      tbody.innerHTML = renderEmpty(9);
      return;
    }
    tbody.innerHTML = visits.map((visit) => `
      <tr>
        <td>${escapeHtml(visit.id)}</td>
        <td>${statusBadge(visit.status)}</td>
        <td><strong>${escapeHtml(visit.full_name)}</strong><br><span class="hint">${escapeHtml(visit.full_phone)}</span></td>
        <td>${escapeHtml(visit.document_type === 'passport' ? (currentLang() === 'ar' ? 'جواز السفر' : 'Passport') : (currentLang() === 'ar' ? 'الهوية الإماراتية' : 'Emirates ID'))}<br><span class="hint">${escapeHtml(visit.document_number)}</span></td>
        <td>${escapeHtml(visit.company || '-')}</td>
        <td>${escapeHtml(visit.person_being_visited)}</td>
        <td>${escapeHtml(visit.access_card_number || '-')}</td>
        <td>${escapeHtml(visit.screen_code || '-')}</td>
        <td>${formatDate(visit.check_in_time)}</td>
      </tr>
    `).join('');
  } catch (error) {
    setAlert($('#security-alert'), error.message, 'error');
  }
}
