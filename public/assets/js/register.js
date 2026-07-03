import { apiGet, apiPost } from './api.js';
import { currentLang, setupLanguageSwitcher, t } from './i18n.js';
import { $, escapeHtml, getFormData, setAlert, setLoading } from './shared.js';

let countryCodes = [];
let screens = [];
let hosts = [];

window.addEventListener('DOMContentLoaded', async () => {
  setupLanguageSwitcher();
  document.querySelectorAll('[data-lang]').forEach((button) => button.addEventListener('click', () => {
    renderCountryCodes();
    renderScreens();
    renderHosts();
  }));

  const alertBox = $('#form-alert');
  try {
    const options = await apiGet('/api/public/options');
    countryCodes = options.country_codes || [];
    renderCountryCodes();

    const [screenResult, hostResult] = await Promise.all([
      apiGet('/api/public/screens'),
      apiGet('/api/public/hosts')
    ]);
    screens = screenResult.screens || [];
    hosts = hostResult.hosts || [];
    renderScreens();
    renderHosts();
  } catch (error) {
    setAlert(alertBox, error.message, 'error');
  }

  const form = $('#guest-form');
  const mobile = form.elements.mobile_number;
  const country = form.elements.country_code;
  mobile.addEventListener('blur', () => lookupVisitor());
  country.addEventListener('change', () => lookupVisitor());
  form.addEventListener('submit', submitRegistration);
});

function renderCountryCodes() {
  const select = $('#country-code');
  if (!select) return;
  const lang = currentLang();
  const selected = select.value || '+971';
  select.innerHTML = countryCodes.map((item) => {
    const label = `${item.code} — ${lang === 'ar' ? item.ar : item.en}`;
    return `<option value="${escapeHtml(item.code)}">${escapeHtml(label)}</option>`;
  }).join('');
  select.value = countryCodes.some((item) => item.code === selected) ? selected : '+971';
}

function renderScreens() {
  const select = $('#reception-screen');
  if (!select) return;
  const lang = currentLang();
  const params = new URLSearchParams(window.location.search);
  const screenCode = (params.get('screen') || '').toUpperCase();
  select.innerHTML = `<option value="">${escapeHtml(t('selectScreen'))}</option>` + screens.map((screen) => {
    const name = lang === 'ar' ? screen.name_ar : screen.name_en;
    return `<option value="${escapeHtml(screen.code)}">${escapeHtml(name)}</option>`;
  }).join('');
  if (screenCode) select.value = screenCode;
}

function renderHosts() {
  const datalist = $('#hosts-list');
  if (!datalist) return;
  datalist.innerHTML = hosts.map((host) => {
    const label = host.department ? `${host.name} — ${host.department}` : host.name;
    return `<option value="${escapeHtml(host.name)}" label="${escapeHtml(label)}"></option>`;
  }).join('');
}

async function lookupVisitor() {
  const form = $('#guest-form');
  const alertBox = $('#form-alert');
  const mobile = form.elements.mobile_number.value.trim();
  if (mobile.replace(/[^0-9]/g, '').length < 5) return;
  try {
    const result = await apiPost('/api/public/visitor-lookup', {
      country_code: form.elements.country_code.value,
      mobile_number: mobile
    });
    if (result.visitor) {
      form.elements.full_name.value = result.visitor.full_name || '';
      form.elements.document_type.value = result.visitor.document_type || 'emirates_id';
      form.elements.document_number.value = result.visitor.document_number || '';
      form.elements.company.value = result.visitor.company || '';
      setAlert(alertBox, t('returningVisitorFound'), 'info');
    }
  } catch (_error) {
    // Do not block registration if lookup fails.
  }
}

async function submitRegistration(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector('button[type="submit"]');
  const alertBox = $('#form-alert');
  setLoading(button, true);
  try {
    const data = getFormData(form);
    data.reception_screen_code = data.reception_screen_code || null;
    const result = await apiPost('/api/public/register', data);
    setAlert(alertBox, currentLang() === 'ar' ? result.message_ar : result.message_en, 'success');
    const keepCountry = form.elements.country_code.value;
    const keepScreen = form.elements.reception_screen_code.value;
    form.reset();
    form.elements.country_code.value = keepCountry || '+971';
    form.elements.reception_screen_code.value = keepScreen || '';
  } catch (error) {
    setAlert(alertBox, error.message, 'error');
  } finally {
    setLoading(button, false);
  }
}
