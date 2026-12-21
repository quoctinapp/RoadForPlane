const Booking = {
  mine: [],
  unsub: null,
  draft: null,
  legs: [],
  seatMaps: {},
  selectedSeats: [],
  activeLeg: 0,
  loadingSeats: false,
  notifiedAffected: new Set(),
  step: 'select',
  pending: null,
  paid: null,

  init() {
    document.getElementById('bookConfirmBtn').addEventListener('click', () => this.primaryAction());
    document.getElementById('bookBody').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-pay-action]');
      if (btn) this.payAction(btn.dataset.payAction, btn);
    });
    document.getElementById('ticketsList').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-ticket-action]');
      if (btn) this.act(btn.dataset.ticketAction, btn.dataset.id);
    });
    document.addEventListener('storechange', (e) => {
      if (e.detail.kind === 'auth') this.watch();
    });
    document.addEventListener('languagechange', () => {
      if (!document.getElementById('ticketsModal').hidden) this.renderTickets();
      if (!document.getElementById('bookModal').hidden && this.draft) this.render();
    });
  },

  watch() {
    const uid = Store.user ? Store.user.uid : null;
    if (this.unsubUid === uid) return;
    if (this.unsub) this.unsub();
    this.unsub = null;
    this.unsubUid = uid;
    this.mine = [];
    if (!uid) return;
    this.unsub = Store.watchMyBookings(list => {
      this.mine = list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      const fresh = this.mine.filter(b => b.status === 'affected' && !this.notifiedAffected.has(b.id));
      fresh.forEach(b => this.notifiedAffected.add(b.id));
      if (fresh.length) App.toast(t('affectedTickets', { n: fresh.length }));
      if (!document.getElementById('ticketsModal').hidden) this.renderTickets();
      if (typeof App !== 'undefined' && App.segments.length) App.renderDetails();
      Account.render();
    });
  },

  affectedCount() {
    return this.mine.filter(b => b.status === 'affected').length;
  },

  statusBadge(status) {
    return '<span class="status-badge status-' + status + '">' + t('status_' + status) + '</span>';
  },

  segmentLine(seg, index) {
    const label = seg.kind === 'return' ? t('segmentReturn') : t('segmentOut', { i: index + 1 });
    const path = [seg.from].concat(seg.legs.map(l => l.to)).join(' → ');
    const legs = seg.legs.map(l => {
      const seats = Array.isArray(l.seats) && l.seats.length
        ? ' · <span class="seat-summary-tag">' + t('seatLabel') + ': ' + esc(l.seats.join(', ')) + '</span>'
        : '';
      return esc(l.id) + ' ' + l.depart + '–' + l.arrive + seats;
    }).join('<br>');
    return '<div class="ticket-seg"><b>' + label + '</b> · ' + seg.date.slice(8, 10) + '/' + seg.date.slice(5, 7) +
      '<div>' + esc(path) + '</div><small>' + legs + '</small></div>';
  },

  syncQuote() {
    if (!this.draft) return;
    const q = App.currentQuote();
    if (!q) return;
    this.draft.promoCode = q.voucherCode || null;
    this.draft.quote = {
      lines: q.lines, subtotal: q.subtotal, tierPercent: q.tierPercent, tierDiscount: q.tierDiscount,
      promoSaving: q.promoSaving, voucherCode: q.voucherCode, voucherPercent: q.voucherPercent,
      voucherDiscount: q.voucherDiscount, total: q.total
    };
    this.draft.total = q.total;
  },

  rebuildSeatMaps() {
    this.seatMaps = {};
    this.legs.forEach((item, idx) => {
      const fc = item.leg.fareClass || this.draft.fareClass;
      const map = buildSeatMap(item.leg, fc, Store.occupiedSeatsFor(item.leg, fc));
      this.seatMaps[item.key] = map;
      this.selectedSeats[idx] = (this.selectedSeats[idx] || []).filter(s => !map.occupied.has(s));
    });
  },

  async openBook() {
    if (!Store.online) return App.toast(t('bookOffline'), 'warn');
    if (!Store.user) {
      App.toast(t('bookNeedLogin'), 'warn');
      return Account.open('login');
    }
    const order = App.tripOrderCheck();
    if (!order.valid) {
      App.toast(App.tripOrderMessage(order), 'error');
      return;
    }
    this.draft = App.bookingDraft();
    if (!this.draft) return;

    this.legs = [];
    this.draft.segments.forEach((seg, segIndex) => {
      seg.legs.forEach((leg, legIndex) => {
        const fc = leg.fareClass || this.draft.fareClass;
        this.legs.push({ segIndex, legIndex, seg, leg, fareClass: fc, key: flightSeatKey(leg, fc) });
      });
    });
    this.selectedSeats = this.legs.map(() => []);
    this.activeLeg = 0;
    this.loadingSeats = true;
    this.step = 'select';
    this.pending = null;
    this.paid = null;
    this.rebuildSeatMaps();
    this.render();
    document.getElementById('bookModal').hidden = false;

    try {
      await Store.fetchFlightSeats(this.legs.map(item => item.key));
    } finally {
      this.loadingSeats = false;
      if (!document.getElementById('bookModal').hidden && this.draft && this.step === 'select') {
        this.rebuildSeatMaps();
        this.renderDraft();
      }
    }
  },

  render() {
    const btn = document.getElementById('bookConfirmBtn');
    btn.hidden = this.step !== 'select';
    btn.textContent = t('payContinue');
    document.getElementById('bookTitle').textContent = t(this.step === 'select' ? 'bookTitle' : 'payTitle');
    if (this.step === 'select') this.renderDraft();
    else this.renderPayment();
  },

  primaryAction() {
    if (this.step === 'select') this.goToPayment();
  },

  seatsReady() {
    const needed = requiredSeatCount(this.draft.passengers);
    for (let i = 0; i < this.legs.length; i++) {
      const map = this.seatMaps[this.legs[i].key];
      const chosen = (this.selectedSeats[i] || []).filter(s => map && !map.occupied.has(s));
      if (chosen.length < needed) {
        this.activeLeg = i;
        this.renderDraft();
        App.toast(t('seatIncomplete', { route: this.legs[i].leg.from + ' → ' + this.legs[i].leg.to, need: needed }), 'error');
        return false;
      }
    }
    return true;
  },

  goToPayment() {
    const order = App.tripOrderCheck();
    if (!order.valid) {
      App.toast(App.tripOrderMessage(order), 'error');
      return;
    }
    if (!this.seatsReady()) return;
    this.syncQuote();
    if (!this.pending) this.pending = Store.newBookingRef();
    this.step = 'pay';
    this.render();
    document.querySelector('#bookModal .modal-box').scrollTop = 0;
  },

  payAction(action, btn) {
    if (action === 'back' && this.step === 'pay') {
      this.step = 'select';
      this.render();
    } else if (action === 'paid' && this.step === 'pay') {
      this.confirm();
    } else if (action === 'copy') {
      const value = btn.dataset.value || '';
      const done = () => App.toast(t('payCopied'), 'success');
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(value).then(done, () => {});
      }
    } else if (action === 'tickets') {
      document.getElementById('bookModal').hidden = true;
      this.openMyTickets();
    } else if (action === 'close') {
      document.getElementById('bookModal').hidden = true;
    }
  },

  payRow(label, value, copyValue) {
    return '<div class="pay-row"><span>' + label + '</span><b>' + value + '</b>' +
      (copyValue ? '<button type="button" class="mini-btn" data-pay-action="copy" data-value="' + esc(copyValue) + '">' + t('payCopy') + '</button>' : '<i></i>') +
      '</div>';
  },

  renderPayment() {
    const body = document.getElementById('bookBody');
    if (this.step === 'done' && this.paid) {
      const p = this.paid;
      body.innerHTML =
        '<div class="pay-done">' +
          '<div class="pay-done-icon" aria-hidden="true">✓</div>' +
          '<h3>' + t('payDoneTitle') + ' <span class="tag tag-sim">' + t('paySimulatedTag') + '</span></h3>' +
          '<p>' + t('payDoneText', { code: '<b>' + esc(p.code) + '</b>' }) + '</p>' +
          '<div class="pay-info">' +
            this.payRow(t('bookCode'), esc(p.code)) +
            this.payRow(t('payAmount'), formatMoney(p.payment.amount)) +
            this.payRow(t('payContent'), esc(p.payment.reference)) +
            this.payRow(t('payPaidAt'), new Date(p.payment.paidAt).toLocaleString(currentLang === 'vi' ? 'vi-VN' : 'en-US')) +
          '</div>' +
          '<div class="pay-actions">' +
            '<button type="button" class="ghost-btn" data-pay-action="close">' + t('close') + '</button>' +
            '<button type="button" class="primary-btn" data-pay-action="tickets">' + t('payViewTickets') + '</button>' +
          '</div>' +
        '</div>';
      return;
    }

    const d = this.draft;
    const code = this.pending.code;
    const reference = paymentReference(code);
    const checking = this.step === 'processing';
    body.innerHTML =
      '<p class="message pay-demo-note">' + t('payDemoNote') + '</p>' +
      '<div class="pay-grid">' +
        '<div class="pay-qr">' + demoQrSvg(reference + '|' + d.total) +
          '<small>' + t('payQrCaption') + '</small></div>' +
        '<div class="pay-info">' +
          '<p class="muted">' + t('payStep1') + '</p>' +
          this.payRow(t('payBank'), esc(DEMO_BANK.name[currentLang] || DEMO_BANK.name.vi)) +
          this.payRow(t('payAccountNo'), esc(DEMO_BANK.accountNo), DEMO_BANK.accountNo.replace(/\s/g, '')) +
          this.payRow(t('payAccountName'), esc(DEMO_BANK.holder), DEMO_BANK.holder) +
          this.payRow(t('payAmount'), '<span class="pay-amount">' + formatMoney(d.total) + '</span>', String(d.total)) +
          this.payRow(t('payContent'), esc(reference), reference) +
        '</div>' +
      '</div>' +
      (checking ? '<p class="message pay-checking"><span class="pay-spinner" aria-hidden="true"></span>' + t('payChecking') + '</p>' : '') +
      '<div class="pay-actions">' +
        '<button type="button" class="ghost-btn" data-pay-action="back"' + (checking ? ' disabled' : '') + '>' + t('payBack') + '</button>' +
        '<button type="button" class="primary-btn" data-pay-action="paid"' + (checking ? ' disabled' : '') + '>' + t('payIHavePaid') + '</button>' +
      '</div>';
  },

  toggleSeat(legIdx, seatCode) {
    const item = this.legs[legIdx];
    if (!item) return;
    const map = this.seatMaps[item.key];
    if (!map || map.occupied.has(seatCode)) return;

    const needed = requiredSeatCount(this.draft.passengers);
    const chosen = this.selectedSeats[legIdx] || [];
    const pos = chosen.indexOf(seatCode);
    if (pos >= 0) {
      chosen.splice(pos, 1);
    } else if (needed === 1) {
      this.selectedSeats[legIdx] = [seatCode];
    } else if (chosen.length < needed) {
      chosen.push(seatCode);
      this.selectedSeats[legIdx] = chosen;
    } else {
      App.toast(t('seatLimitReached', { n: needed }), 'warn');
      return;
    }
    this.renderDraft();
  },

  autoPickSeats(legIdx) {
    const item = this.legs[legIdx];
    if (!item) return;
    const map = this.seatMaps[item.key];
    const needed = requiredSeatCount(this.draft.passengers);
    const free = map.allSeats.filter(s => !map.occupied.has(s));
    if (free.length < needed) {
      App.toast(t('notEnoughSeats', { avail: free.length, need: needed }), 'error');
      return;
    }
    this.selectedSeats[legIdx] = free.slice(0, needed);
    this.renderDraft();
  },

  clearSeats(legIdx) {
    this.selectedSeats[legIdx] = [];
    this.renderDraft();
  },

  seatPickerHtml() {
    const needed = requiredSeatCount(this.draft.passengers);
    const infants = this.draft.passengers.infant || 0;
    const item = this.legs[this.activeLeg];
    if (!item) return '';
    const map = this.seatMaps[item.key];
    const chosen = this.selectedSeats[this.activeLeg] || [];
    const notEnough = map.availableCount < needed;

    let tabsHtml = '';
    if (this.legs.length > 1) {
      tabsHtml = '<div class="seat-leg-tabs">' + this.legs.map((lg, idx) => {
        const picked = this.selectedSeats[idx] || [];
        const done = picked.length === needed;
        return '<button type="button" class="seat-leg-tab' + (idx === this.activeLeg ? ' active' : '') + (done ? ' done' : '') + '" data-seat-leg="' + idx + '">' +
          '<span>' + esc(lg.leg.from + ' → ' + lg.leg.to) + ' · ' + esc(lg.leg.id) + '</span>' +
          '<small>' + (done ? '✓ ' + esc(picked.join(', ')) : picked.length + '/' + needed) + '</small></button>';
      }).join('') + '</div>';
    }

    const headCols =
      '<div class="seat-col-headers">' +
        '<div class="seat-group">' + map.layout.left.map(c => '<span>' + c + '</span>').join('') + '</div>' +
        '<span class="seat-aisle"></span>' +
        '<div class="seat-group">' + map.layout.right.map(c => '<span>' + c + '</span>').join('') + '</div>' +
      '</div>';

    const seatBtn = (code) => {
      const isOccupied = map.occupied.has(code);
      const isSelected = chosen.includes(code);
      const cls = isOccupied ? 'seat-btn occupied' : (isSelected ? 'seat-btn selected' : 'seat-btn available');
      return '<button type="button" class="' + cls + '" data-seat="' + code + '"' + (isOccupied ? ' disabled' : '') + ' title="' + code + '">' + code + '</button>';
    };

    const rowsHtml = map.rows.map(r =>
      '<div class="seat-row">' +
        '<div class="seat-group">' + r.left.map(seatBtn).join('') + '</div>' +
        '<span class="seat-aisle">' + r.row + '</span>' +
        '<div class="seat-group">' + r.right.map(seatBtn).join('') + '</div>' +
      '</div>'
    ).join('');

    return '<div class="seat-section">' +
      '<div class="seat-section-head">' +
        '<div><h3>' + t('seatSelectTitle') + '</h3>' +
        '<small class="muted">' + t('seatNeedHint', { n: needed }) + (infants > 0 ? ' · ' + t('seatInfantNote', { n: infants }) : '') + '</small></div>' +
        '<div class="seat-tools">' +
          '<button type="button" class="ghost-btn small" data-seat-auto="1">' + t('seatAutoPick') + '</button>' +
          (chosen.length ? '<button type="button" class="ghost-btn small" data-seat-clear="1">' + t('seatClear') + '</button>' : '') +
        '</div>' +
      '</div>' +
      tabsHtml +
      '<div class="seat-flight-bar">' +
        '<b>' + esc(item.leg.airline) + ' · ' + esc(item.leg.id) + '</b>' +
        '<span>' + esc(item.leg.from + ' → ' + item.leg.to) + ' · ' + item.leg.date.slice(8, 10) + '/' + item.leg.date.slice(5, 7) + '</span>' +
        '<span class="tag ' + (notEnough ? 'tag-warn' : 'tag-seats') + '">' +
          t('seatsRemaining', { avail: map.availableCount, total: map.totalCount }) + '</span>' +
      '</div>' +
      (this.loadingSeats ? '<p class="message">' + t('seatLoading') + '</p>' : '') +
      (notEnough ? '<p class="message error-box">⚠ ' + t('notEnoughSeats', { avail: map.availableCount, need: needed }) + '</p>' : '') +
      '<div class="seat-legend">' +
        '<span><i class="seat-sample available"></i>' + t('seatAvailable') + '</span>' +
        '<span><i class="seat-sample selected"></i>' + t('seatSelected') + ' (' + chosen.length + '/' + needed + ')</span>' +
        '<span><i class="seat-sample occupied"></i>' + t('seatOccupied') + '</span>' +
      '</div>' +
      '<div class="cabin-wrap">' +
        '<div class="cabin-nose">' + t('fc_' + item.fareClass) + '</div>' +
        headCols +
        '<div class="seat-grid">' + rowsHtml + '</div>' +
      '</div>' +
      '<div class="seat-chosen-line">' + t('seatChosen') + ': <b>' + (chosen.length ? esc(chosen.join(', ')) : '—') + '</b></div>' +
    '</div>';
  },

  renderDraft() {
    const d = this.draft;
    const profile = Store.profile || {};
    const q = d.quote;
    let flatIdx = 0;
    const segsHtml = d.segments.map((seg, i) => {
      const segWithSeats = {
        ...seg,
        legs: seg.legs.map(leg => ({ ...leg, seats: this.selectedSeats[flatIdx++] || [] }))
      };
      return this.segmentLine(segWithSeats, i);
    }).join('');

    let html = '<div class="book-meta"><span class="tag">' + t('fc_' + d.fareClass) + '</span> ' +
      '<span class="tag">' + t('tier_' + d.tier) + '</span></div>' +
      segsHtml +
      this.seatPickerHtml() +
      '<div class="quote">' +
      App.promoBoxHtml('book');
    for (const line of q.lines) {
      html += '<div class="summary-row"><span>' + t('pax_' + line.type) + ' × ' + line.count + '</span><b>' + formatMoney(line.amount) + '</b></div>';
    }
    if (q.promoSaving > 0) html += '<div class="summary-row promo"><span>' + t('promoSaving') + '</span><b>−' + formatMoney(q.promoSaving) + '</b></div>';
    if (q.voucherDiscount > 0) html += '<div class="summary-row promo"><span>' + t('voucherDiscount', { code: esc(q.voucherCode), p: q.voucherPercent }) + '</span><b>−' + formatMoney(q.voucherDiscount) + '</b></div>';
    if (q.tierDiscount > 0) html += '<div class="summary-row promo"><span>' + t('memberDiscount', { tier: t('tier_' + d.tier), p: q.tierPercent }) + '</span><b>−' + formatMoney(q.tierDiscount) + '</b></div>';
    html += '<div class="summary-row grand"><span>' + t('grandTotal') + '</span><b>' + formatMoney(d.total) + '</b></div></div>' +
      '<p class="message">' + t('contact') + ': ' + esc(profile.name || '') + ' · ' + esc(Store.user.email) + ' · ' + esc(profile.phone || '') + '</p>';

    const body = document.getElementById('bookBody');
    body.innerHTML = html;

    body.querySelectorAll('[data-seat-leg]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.activeLeg = Number(btn.dataset.seatLeg);
        this.renderDraft();
      });
    });
    body.querySelectorAll('[data-seat]').forEach(btn => {
      btn.addEventListener('click', () => this.toggleSeat(this.activeLeg, btn.dataset.seat));
    });
    const autoBtn = body.querySelector('[data-seat-auto]');
    if (autoBtn) autoBtn.addEventListener('click', () => this.autoPickSeats(this.activeLeg));
    const clearBtn = body.querySelector('[data-seat-clear]');
    if (clearBtn) clearBtn.addEventListener('click', () => this.clearSeats(this.activeLeg));

    App.bindPromoBox(body, 'book', () => {
      this.syncQuote();
      this.renderDraft();
    });
  },

  async confirm() {
    if (this.step !== 'pay' || !this.pending) return;
    this.step = 'processing';
    this.render();
    try {
      await new Promise(resolve => setTimeout(resolve, PAYMENT_CHECK_MS));
      const profile = Store.profile || {};
      let flatIdx = 0;
      const seatEntries = [];
      const segments = this.draft.segments.map(seg => ({
        ...seg,
        legs: seg.legs.map(leg => {
          const seats = (this.selectedSeats[flatIdx] || []).slice();
          seatEntries.push({ key: this.legs[flatIdx].key, seats: seats });
          flatIdx++;
          return { ...leg, seats: seats };
        })
      }));

      const now = Store.now();
      const payment = paymentRecord(this.draft.total, this.pending.code, now);
      const code = await Store.createBooking({
        ...this.draft,
        segments: segments,
        contact: { name: profile.name || '', email: Store.user.email, phone: profile.phone || '' },
        payment: payment,
        history: [{ at: now, action: 'created', by: 'customer' }, { at: now, action: 'paid', by: 'customer' }]
      }, this.pending);
      await Store.reserveFlightSeats(seatEntries);
      this.paid = { code: code, payment: payment };
      this.step = 'done';
      if (!document.getElementById('bookModal').hidden) this.render();
      App.renderDetails();
      App.toast(t('bookDone', { code: code }), 'success');
    } catch (err) {
      this.step = 'pay';
      if (!document.getElementById('bookModal').hidden) this.render();
      App.toast(err.code || err.message, 'error');
    }
  },

  paymentLine(b) {
    if (paymentStatusOf(b) !== 'paid') return '';
    const at = new Date(b.payment.paidAt).toLocaleString(currentLang === 'vi' ? 'vi-VN' : 'en-US');
    return '<div class="pay-line"><span class="tag tag-paid">✓ ' + t('payStatus_paid') + '</span> ' +
      '<small class="muted">' + t('payMethodTransfer') + ' · ' + esc(b.payment.reference || '') + ' · ' + at +
      ' (' + t('paySimulatedTag') + ')</small></div>';
  },

  openMyTickets() {
    this.renderTickets();
    document.getElementById('ticketsModal').hidden = false;
  },

  renderTickets() {
    const box = document.getElementById('ticketsList');
    if (!this.mine.length) {
      box.innerHTML = '<p class="message">' + t('noTickets') + '</p>';
      return;
    }
    box.innerHTML = this.mine.map(b => this.ticketHtml(b)).join('');
  },

  ticketHtml(b) {
    const pax = (b.passengers.adult || 0) + (b.passengers.child || 0) + (b.passengers.infant || 0);
    const promoBadge = b.promoCode
      ? ' · <span class="tag tag-promo">' + t('promoCodeShort', { code: esc(b.promoCode) }) + '</span>'
      : '';
    let html = '<div class="ticket status-' + b.status + '">' +
      '<div class="ticket-head"><b>' + t('bookCode') + ': ' + esc(b.code) + '</b>' + this.statusBadge(b.status) + '</div>' +
      '<div class="ticket-meta">' + t('fc_' + b.fareClass) + ' · ' + t('passengersCount', { n: pax }) + ' · ' +
        t('bookedAt') + ' ' + new Date(b.createdAt).toLocaleDateString(currentLang === 'vi' ? 'vi-VN' : 'en-US') + promoBadge + '</div>' +
      b.segments.map((seg, i) => this.segmentLine(seg, i)).join('') +
      '<div class="summary-row grand"><span>' + t('grandTotal') + '</span><b>' + formatMoney(b.total) + '</b></div>' +
      this.paymentLine(b);

    if (b.status === 'affected' && b.affected) {
      html += '<div class="ticket-alert"><p>' + t('affectedBy', { incident: esc(b.affected.text) }) + '</p>';
      if (b.suggestion && b.suggestion.segments) {
        const seg = b.suggestion.segments[b.affected.segmentIndex];
        html += '<p><b>' + t('suggestionTitle') + '</b></p>' + this.segmentLine(seg, b.affected.segmentIndex);
        html += '<button type="button" class="primary-btn small" data-ticket-action="change" data-id="' + b.id + '">' + t('acceptChange') + '</button> ';
      } else {
        html += '<p class="warn">' + t('noSuggestion') + '</p>';
      }
      html += '<button type="button" class="ghost-btn small" data-ticket-action="refund" data-id="' + b.id + '">' + t('refundFull') + '</button></div>';
    }
    if (b.status === 'confirmed' || b.status === 'changed') {
      html += '<div class="ticket-actions"><button type="button" class="ghost-btn small" data-ticket-action="refund" data-id="' + b.id + '">' +
        t('requestRefund', { p: Store.pricing.refundVoluntary }) + '</button></div>';
    }
    if (b.refund) {
      html += '<p class="message">' + t('refundAmount', { amount: formatMoney(b.refund.amount) }) + ' (' + b.refund.percent + '%)</p>';
    }
    html += '<details class="ticket-history"><summary>' + t('history') + '</summary><ul>' +
      (b.history || []).map(h => '<li>' + new Date(h.at).toLocaleString(currentLang === 'vi' ? 'vi-VN' : 'en-US') + ' – ' + t('h_' + h.action) +
        (h.note ? ': ' + esc(h.note) : '') + '</li>').join('') + '</ul></details></div>';
    return html;
  },

  async act(action, id) {
    const b = this.mine.find(x => x.id === id);
    if (!b) return;
    const history = (b.history || []).concat({ at: Store.now(), action: action === 'change' ? 'changed' : 'refund_requested', by: 'customer' });
    try {
      if (action === 'change') {
        await Store.updateBooking(id, { status: 'changed', segments: b.suggestion.segments, total: b.suggestion.total, history: history });
        App.toast(t('changeDone'), 'success');
      } else {
        const percent = b.status === 'affected' ? 100 : Store.pricing.refundVoluntary;
        const amount = Math.round(b.total * percent / 100 / 1000) * 1000;
        if (!confirm(t('refundConfirm', { amount: formatMoney(amount) }))) return;
        await Store.updateBooking(id, {
          status: 'refund_requested',
          refund: { percent: percent, amount: amount, reason: b.status === 'affected' ? 'incident' : 'voluntary', from: b.status, requestedAt: Store.now() },
          history: history
        });
        App.toast(t('refundRequested'), 'info');
      }
    } catch (err) {
      App.toast(err.code || err.message, 'error');
    }
  }
};
