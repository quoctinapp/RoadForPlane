// Mock bank-transfer payment for the booking flow.
// This is a simulation for the course project: no real money moves,
// the bank and account below are made up, and no card or bank data is collected.

const DEMO_BANK = {
  name: { vi: 'Ngân hàng Mô Phỏng (DEMO)', en: 'Demo Bank (simulation)' },
  accountNo: '0000 0000 2026',
  holder: 'FLIGHTPATH DEMO'
};

const PAYMENT_CHECK_MS = 1200;

function paymentReference(code) {
  return 'FLIGHTPATH ' + String(code || '').toUpperCase();
}

function paymentRecord(amount, code, now) {
  return {
    method: 'bank_transfer',
    simulated: true,
    status: 'paid',
    amount: Math.round(Number(amount) || 0),
    reference: paymentReference(code),
    paidAt: now
  };
}

function paymentStatusOf(booking) {
  return booking && booking.payment && booking.payment.status === 'paid' ? 'paid' : 'none';
}

function paymentHash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// A QR-looking pattern made from the reference text. It is NOT a real QR code
// and cannot be scanned; it only illustrates where the bank's QR would be.
function demoQrMatrix(text, size) {
  const n = size || 25;
  let seed = paymentHash(String(text || '')) || 1;
  const next = () => {
    seed ^= seed << 13; seed >>>= 0;
    seed ^= seed >>> 17;
    seed ^= seed << 5; seed >>>= 0;
    return seed / 4294967296;
  };
  const grid = [];
  for (let r = 0; r < n; r++) {
    const row = [];
    for (let c = 0; c < n; c++) row.push(next() < 0.5);
    grid.push(row);
  }
  const finder = (top, left) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const y = top + r;
        const x = left + c;
        if (y < 0 || x < 0 || y >= n || x >= n) continue;
        const ring = Math.max(Math.abs(r - 3), Math.abs(c - 3));
        grid[y][x] = r >= 0 && r <= 6 && c >= 0 && c <= 6 && ring !== 2;
      }
    }
  };
  finder(0, 0);
  finder(0, n - 7);
  finder(n - 7, 0);
  return grid;
}

function demoQrSvg(text) {
  const grid = demoQrMatrix(text, 25);
  const n = grid.length;
  const pad = 2;
  let rects = '';
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (grid[r][c]) rects += '<rect x="' + (c + pad) + '" y="' + (r + pad) + '" width="1" height="1"/>';
    }
  }
  const box = n + pad * 2;
  return '<svg class="pay-qr-svg" viewBox="0 0 ' + box + ' ' + box + '" role="img" aria-hidden="true" shape-rendering="crispEdges">' +
    '<rect width="' + box + '" height="' + box + '" fill="#fff"/><g fill="#0f172a">' + rects + '</g></svg>';
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { DEMO_BANK, PAYMENT_CHECK_MS, paymentReference, paymentRecord, paymentStatusOf, demoQrMatrix, demoQrSvg };
}
