import { apiGet, apiPost } from './api.js';
import { setupLanguageSwitcher, t } from './i18n.js';
import { $, getFormData, setAlert, setLoading } from './shared.js';

window.addEventListener('DOMContentLoaded', async () => {
  setupLanguageSwitcher();
  const page = document.body.dataset.page;
  if (page === 'setup') {
    await initSetup();
  } else {
    await initLogin();
  }
});

async function initLogin() {
  const roleHint = document.body.dataset.roleHint;
  const alertBox = $('#login-alert');
  if (roleHint === 'admin') {
    try {
      const setup = await apiGet('/api/setup/status');
      if (!setup.admin_exists) {
        setAlert(alertBox, 'No admin exists yet. Open /admin/setup to create the first administrator.', 'info');
      }
    } catch (_error) {
      // Ignore setup status failure on login page.
    }
  }

  const form = $('#login-form');
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = form.querySelector('button[type="submit"]');
    setLoading(button, true);
    try {
      const data = getFormData(form);
      data.role_hint = roleHint;
      const result = await apiPost('/api/auth/login', data);
      const params = new URLSearchParams(window.location.search);
      window.location.href = params.get('next') || result.redirect || '/register';
    } catch (error) {
      setAlert(alertBox, error.message, 'error');
    } finally {
      setLoading(button, false);
    }
  });
}

async function initSetup() {
  const alertBox = $('#setup-alert');
  const form = $('#setup-form');
  try {
    const status = await apiGet('/api/setup/status');
    if (status.admin_exists) {
      form.classList.add('hidden');
      setAlert(alertBox, t('adminSetupExists'), 'info');
      return;
    }
    const keyField = $('[data-setup-key-field]');
    if (keyField) keyField.classList.toggle('hidden', !status.setup_key_required);
  } catch (error) {
    setAlert(alertBox, error.message, 'error');
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = form.querySelector('button[type="submit"]');
    setLoading(button, true);
    try {
      const result = await apiPost('/api/setup/admin', getFormData(form));
      setAlert(alertBox, result.message, 'success');
      setTimeout(() => { window.location.href = '/admin/login'; }, 900);
    } catch (error) {
      setAlert(alertBox, error.message, 'error');
    } finally {
      setLoading(button, false);
    }
  });
}
