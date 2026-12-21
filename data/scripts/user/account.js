function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || '').trim());
}

function normalizePhone(phone) {
  const cleaned = String(phone || '').trim().replace(/[\s.-]/g, '');
  if (cleaned.startsWith('+84')) return '0' + cleaned.slice(3);
  return cleaned;
}

function validateRegistration(info) {
  const name = String(info.name || '').trim().replace(/\s+/g, ' ');
  const email = String(info.email || '').trim();
  const password = String(info.password || '');
  const confirmPassword = String(info.confirmPassword || '');
  const rawPhone = String(info.phone || '').trim();
  const phone = normalizePhone(rawPhone);

  if (!name) return { ok: false, field: 'authName', errorKey: 'authNameRequired' };
  if (name.length < 2 || name.length > 60) return { ok: false, field: 'authName', errorKey: 'authNameLength' };
  if (!/^[\p{L}\s'.-]+$/u.test(name) || (name.match(/\p{L}/gu) || []).length < 2) {
    return { ok: false, field: 'authName', errorKey: 'authNameInvalid' };
  }

  if (!isValidEmail(email)) return { ok: false, field: 'authEmail', errorKey: 'authInvalidEmail' };

  if (/\s/.test(password)) return { ok: false, field: 'authPassword', errorKey: 'authPasswordSpace' };
  if (password.length < 8) return { ok: false, field: 'authPassword', errorKey: 'authPasswordLength' };
  if (!(/[A-Z]/.test(password) && /[a-z]/.test(password) && /\d/.test(password))) {
    return { ok: false, field: 'authPassword', errorKey: 'authPasswordStrength' };
  }

  if (password !== confirmPassword) return { ok: false, field: 'authConfirmPassword', errorKey: 'authPasswordMismatch' };

  if (!rawPhone) return { ok: false, field: 'authPhone', errorKey: 'authPhoneRequired' };
  if (!/^0[35789]\d{8}$/.test(phone)) return { ok: false, field: 'authPhone', errorKey: 'authPhoneInvalid' };

  return { ok: true, normalized: { name: name, email: email, phone: phone } };
}

function validateResetRequest(info) {
  const email = String(info.email || '').trim().toLowerCase();
  const note = String(info.note || '').trim().replace(/\s+/g, ' ');
  if (!email) return { ok: false, field: 'authEmail', errorKey: 'authInvalidEmail' };
  if (!isValidEmail(email) || email.length > 120) return { ok: false, field: 'authEmail', errorKey: 'authInvalidEmail' };
  if (note.length > 300) return { ok: false, field: 'authResetNote', errorKey: 'resetNoteTooLong' };
  return { ok: true, normalized: { email: email, note: note } };
}

const Account = {
  tab: 'login',

  init() {
    document.querySelectorAll('#authTabs button').forEach(btn => {
      btn.addEventListener('click', () => this.setTab(btn.dataset.tab));
    });
    document.getElementById('authForgotBtn').addEventListener('click', () => {
      this.setTab('reset');
      document.getElementById('authEmail').focus();
    });
    document.getElementById('authBackToLogin').addEventListener('click', () => this.setTab('login'));
    const form = document.getElementById('authForm');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      this.submit();
    });
    form.addEventListener('input', (e) => {
      if (e.target && e.target.classList) e.target.classList.remove('input-invalid');
      document.getElementById('authError').hidden = true;
      document.getElementById('authInfo').hidden = true;
    });
    document.querySelectorAll('[data-close-modal]').forEach(btn => {
      btn.addEventListener('click', () => {
        document.getElementById(btn.dataset.closeModal).hidden = true;
      });
    });
    document.querySelectorAll('.modal').forEach(modal => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.hidden = true;
      });
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') document.querySelectorAll('.modal').forEach(modal => { modal.hidden = true; });
    });
    document.addEventListener('storechange', (e) => {
      if (e.detail.kind === 'auth') this.render();
    });
    document.addEventListener('languagechange', () => {
      this.render();
      document.getElementById('authSubmit').textContent = t(this.submitKey());
    });
    this.render();
  },

  clearInvalid() {
    document.querySelectorAll('#authForm .input-invalid').forEach(el => el.classList.remove('input-invalid'));
  },

  submitKey() {
    return this.tab === 'register' ? 'register' : (this.tab === 'reset' ? 'resetSend' : 'login');
  },

  showError(message, fieldId) {
    this.clearInvalid();
    document.getElementById('authInfo').hidden = true;
    const error = document.getElementById('authError');
    error.textContent = message;
    error.hidden = false;
    if (fieldId) {
      const input = document.getElementById(fieldId);
      if (input) {
        input.classList.add('input-invalid');
        input.focus();
      }
    }
  },

  open(tab) {
    this.setTab(tab || 'login');
    document.getElementById('authError').hidden = true;
    document.getElementById('authInfo').hidden = true;
    this.clearInvalid();
    document.getElementById('authModal').hidden = false;
    const first = tab === 'register' ? document.getElementById('authName') : document.getElementById('authEmail');
    if (first) first.focus();
  },

  close() {
    document.getElementById('authModal').hidden = true;
  },

  setTab(tab) {
    this.tab = tab;
    document.querySelectorAll('#authTabs button').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    document.querySelectorAll('#authForm .reg-only').forEach(el => { el.hidden = tab !== 'register'; });
    document.querySelectorAll('#authForm .login-only').forEach(el => { el.hidden = tab !== 'login'; });
    document.querySelectorAll('#authForm .reset-only').forEach(el => { el.hidden = tab !== 'reset'; });
    document.getElementById('authPasswordField').hidden = tab === 'reset';
    document.getElementById('authPassword').required = tab !== 'reset';
    document.getElementById('authName').required = tab === 'register';
    document.getElementById('authConfirmPassword').required = tab === 'register';
    document.getElementById('authPhone').required = tab === 'register';
    document.getElementById('authPassword').autocomplete = tab === 'register' ? 'new-password' : 'current-password';
    document.getElementById('authSubmit').textContent = t(this.submitKey());
    document.getElementById('authError').hidden = true;
    document.getElementById('authInfo').hidden = true;
    this.clearInvalid();
  },

  errorText(err) {
    const map = {
      'auth/invalid-credential': 'authWrong',
      'auth/wrong-password': 'authWrong',
      'auth/user-not-found': 'authWrong',
      'auth/invalid-login-credentials': 'authWrong',
      'auth/email-already-in-use': 'authEmailUsed',
      'auth/weak-password': 'authWeak',
      'auth/invalid-email': 'authInvalidEmail',
      'auth/operation-not-allowed': 'authNotEnabled'
    };
    return map[err.code] ? t(map[err.code]) : t('authFailed', { code: err.code || err.message });
  },

  async submit() {
    const email = document.getElementById('authEmail').value.trim();
    const password = document.getElementById('authPassword').value;
    const error = document.getElementById('authError');
    const button = document.getElementById('authSubmit');
    error.hidden = true;
    this.clearInvalid();

    if (this.tab === 'reset') {
      const check = validateResetRequest({ email: email, note: document.getElementById('authResetNote').value });
      if (!check.ok) {
        this.showError(t(check.errorKey), check.field);
        return;
      }
      button.disabled = true;
      try {
        await Store.requestPasswordReset({ email: check.normalized.email, note: check.normalized.note, lang: currentLang });
        document.getElementById('authResetNote').value = '';
        const info = document.getElementById('authInfo');
        info.textContent = t('resetRequested');
        info.hidden = false;
      } catch (err) {
        this.showError(err.code === 'permission-denied' ? t('resetNotReady') : this.errorText(err));
      } finally {
        button.disabled = false;
      }
      return;
    }

    if (this.tab === 'register') {
      const check = validateRegistration({
        name: document.getElementById('authName').value,
        email: email,
        password: password,
        confirmPassword: document.getElementById('authConfirmPassword').value,
        phone: document.getElementById('authPhone').value
      });
      if (!check.ok) {
        this.showError(t(check.errorKey), check.field);
        return;
      }
      button.disabled = true;
      try {
        await Store.signUp({
          email: check.normalized.email,
          password: password,
          name: check.normalized.name,
          phone: check.normalized.phone
        });
        document.getElementById('authForm').reset();
        this.close();
        App.toast(t('authRegisterSuccess'), 'success');
      } catch (err) {
        this.showError(this.errorText(err));
      } finally {
        button.disabled = false;
      }
      return;
    }

    if (!isValidEmail(email)) {
      this.showError(t('authInvalidEmail'), 'authEmail');
      return;
    }
    if (!password) {
      this.showError(t('authPasswordRequired'), 'authPassword');
      return;
    }

    button.disabled = true;
    try {
      await Store.signIn(email, password);
      document.getElementById('authForm').reset();
      this.close();
      App.toast(t('authLoginSuccess'), 'success');
    } catch (err) {
      this.showError(this.errorText(err));
    } finally {
      button.disabled = false;
    }
  },

  async logout() {
    try {
      await Store.signOut();
      App.toast(t('authLogoutSuccess'), 'info');
    } catch (err) {
      App.toast(this.errorText(err), 'error');
    }
  },

  render() {
    const area = document.getElementById('accountArea');
    area.innerHTML = '';
    if (!Store.online) return;

    if (!Store.user) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ghost-btn small';
      btn.id = 'loginBtn';
      btn.textContent = t('login');
      btn.addEventListener('click', () => this.open('login'));
      area.appendChild(btn);
      return;
    }

    const profile = Store.profile || {};
    const tier = Store.tier();
    const chip = document.createElement('span');
    chip.className = 'user-chip';
    chip.innerHTML = '<b>' + esc(profile.name || Store.user.email) + '</b>' +
      '<span class="tier-badge tier-' + tier + '">' + t('tier_' + tier) + '</span>' +
      (Store.isAdmin() ? '<span class="tier-badge tier-admin">' + t('adminRole') + '</span>' : '');
    area.appendChild(chip);

    const buttons = [];
    if (typeof Booking !== 'undefined') buttons.push({ id: 'myTicketsBtn', key: 'myTickets', count: Booking.affectedCount(), run: () => Booking.openMyTickets() });
    if (Store.isAdmin()) buttons.push({ id: 'adminBtn', key: 'adminPage', run: () => { location.hash = '#admin'; } });
    buttons.push({ id: 'logoutBtn', key: 'logout', run: () => this.logout() });

    for (const b of buttons) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ghost-btn small';
      btn.id = b.id;
      btn.textContent = t(b.key) + (b.count ? ' (' + b.count + ')' : '');
      if (b.count) btn.classList.add('alert');
      btn.addEventListener('click', b.run);
      area.appendChild(btn);
    }
  }
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { isValidEmail, normalizePhone, validateRegistration, validateResetRequest };
}
