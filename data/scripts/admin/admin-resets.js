// Password reset requests sent from the login form ("Quên mật khẩu?").
// The site has no server, and Firebase only lets a server (Admin SDK) set another
// user's password. So the admin approves a request by having Firebase email the
// customer a reset link; the customer then picks the new password on Firebase's page.

function resetRequestRows(requests, users) {
  const byEmail = {};
  for (const u of users || []) {
    if (u && u.email) byEmail[String(u.email).trim().toLowerCase()] = u;
  }
  const order = { pending: 0, sent: 1, rejected: 2 };
  return (requests || [])
    .map(r => ({ ...r, user: byEmail[String(r.email || '').trim().toLowerCase()] || null }))
    .sort((a, b) => (order[a.status] ?? 3) - (order[b.status] ?? 3) || (b.createdAt || 0) - (a.createdAt || 0));
}

function pendingResetCount(requests) {
  return (requests || []).filter(r => r && r.status === 'pending').length;
}

const AdminResets = {
  requests: [],
  users: [],
  unsubRequests: null,
  unsubUsers: null,

  start() {
    if (this.unsubRequests || typeof Store === 'undefined' || !Store.db) return;
    this.unsubRequests = Store.watchCollection('passwordResets', list => {
      this.requests = list;
      this.updateBadge();
      if (Admin.active && Admin.current === 'resets') this.draw();
    });
    this.unsubUsers = Store.watchCollection('users', list => {
      this.users = list;
      if (Admin.active && Admin.current === 'resets') this.draw();
    });
  },

  stop() {
    if (this.unsubRequests) this.unsubRequests();
    if (this.unsubUsers) this.unsubUsers();
    this.unsubRequests = null;
    this.unsubUsers = null;
    this.requests = [];
    this.users = [];
  },

  updateBadge() {
    const btn = document.querySelector('#adminTabs button[data-tab="resets"]');
    if (!btn) return;
    const n = pendingResetCount(this.requests);
    let badge = btn.querySelector('.nav-count');
    if (!n) {
      if (badge) badge.remove();
      return;
    }
    if (!badge) {
      badge = document.createElement('span');
      badge.className = 'nav-count';
      btn.appendChild(badge);
    }
    badge.textContent = n;
  },

  render(el) {
    this.el = el;
    this.start();
    this.draw();
  },

  draw() {
    const el = this.el;
    if (!el) return;
    const locale = currentLang === 'vi' ? 'vi-VN' : 'en-US';
    const rows = resetRequestRows(this.requests, this.users);
    el.innerHTML =
      '<div class="admin-head"><h2>' + t('tabResets') + '</h2></div>' +
      '<p class="message admin-note">' + t('resetAdminHelp') + '</p>' +
      Admin.table(
        [t('email'), t('customerName'), t('resetNote'), t('resetRequestedAt'), t('status'), t('actions')],
        rows.map(r => [
          '<b>' + esc(r.email) + '</b>',
          r.user
            ? esc(r.user.name || '—') + (r.user.role === 'admin' ? ' <span class="tag">' + t('role_admin') + '</span>' : '')
            : '<span class="warn">' + t('resetNoAccount') + '</span>',
          r.note ? esc(r.note) : '<small class="muted">—</small>',
          new Date(r.createdAt || 0).toLocaleString(locale) +
            (r.handledAt ? '<br><small class="muted">' + t('resetHandledAt') + ' ' + new Date(r.handledAt).toLocaleString(locale) + '</small>' : ''),
          '<span class="status-badge reset-' + esc(r.status) + '">' + t('resetStatus_' + (r.status || 'pending')) + '</span>',
          this.actions(r)
        ])
      );
    Admin.bindActions(el, {
      send: (id, btn) => this.send(id, btn),
      reject: (id) => this.mark(id, 'rejected'),
      remove: (id) => {
        if (confirm(t('confirmDelete'))) Admin.run(Store.deleteDoc('passwordResets', id), 'deleted');
      }
    });
    this.updateBadge();
  },

  actions(r) {
    if (r.status === 'pending') {
      return Admin.button('send', r.id, 'resetSendLink') + Admin.button('reject', r.id, 'resetReject', 'warn');
    }
    if (r.status === 'sent') {
      return Admin.button('send', r.id, 'resetSendAgain') + Admin.button('remove', r.id, 'delete', 'danger');
    }
    return Admin.button('remove', r.id, 'delete', 'danger');
  },

  async send(id, btn) {
    const r = this.requests.find(x => x.id === id);
    if (!r) return;
    if (!confirm(t('resetSendConfirm', { email: r.email }))) return;
    if (btn) btn.disabled = true;
    try {
      await Store.sendPasswordResetEmail(r.email, r.lang);
      await Store.saveDoc('passwordResets', id, { status: 'sent', handledAt: Store.now(), handledBy: Store.user.uid });
      Admin.notify(t('resetSent', { email: r.email }));
    } catch (err) {
      Admin.notify(err.code || err.message);
      if (btn) btn.disabled = false;
    }
  },

  mark(id, status) {
    Admin.run(Store.saveDoc('passwordResets', id, { status: status, handledAt: Store.now(), handledBy: Store.user.uid }), 'saved');
  }
};

if (typeof Admin !== 'undefined') Admin.register('resets', AdminResets);

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { resetRequestRows, pendingResetCount };
}
