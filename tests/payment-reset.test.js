const assert = require('assert');
const payment = require('../data/scripts/user/payment.js');
const account = require('../data/scripts/user/account.js');
const resets = require('../data/scripts/admin/admin-resets.js');

// 1. Simulated bank transfer
assert.strictEqual(payment.paymentReference('ab12cd'), 'FLIGHTPATH AB12CD');

const rec = payment.paymentRecord(1350000.4, 'AB12CD', 1766300000000);
assert.deepStrictEqual(rec, {
  method: 'bank_transfer',
  simulated: true,
  status: 'paid',
  amount: 1350000,
  reference: 'FLIGHTPATH AB12CD',
  paidAt: 1766300000000
});
assert.strictEqual(payment.paymentStatusOf({ payment: rec }), 'paid');
assert.strictEqual(payment.paymentStatusOf({}), 'none');
assert.strictEqual(payment.paymentStatusOf({ payment: { status: 'pending' } }), 'none');
assert.strictEqual(payment.paymentStatusOf(null), 'none');

// The demo bank is fictional and holds no real card or bank details
assert.ok(/DEMO|Demo/.test(payment.DEMO_BANK.name.vi + payment.DEMO_BANK.name.en));
assert.ok(/DEMO/.test(payment.DEMO_BANK.holder));

// QR placeholder: same text gives the same picture, different text a different one
const q1 = payment.demoQrMatrix('FLIGHTPATH AB12CD|1350000', 25);
const q2 = payment.demoQrMatrix('FLIGHTPATH AB12CD|1350000', 25);
const q3 = payment.demoQrMatrix('FLIGHTPATH ZZ99ZZ|1350000', 25);
assert.strictEqual(q1.length, 25);
assert.ok(q1.every(row => row.length === 25));
assert.deepStrictEqual(q1, q2);
assert.notDeepStrictEqual(q1, q3);
// three corner squares: solid border, gap ring, solid 3x3 centre
for (const [top, left] of [[0, 0], [0, 18], [18, 0]]) {
  assert.strictEqual(q1[top][left], true);
  assert.strictEqual(q1[top + 6][left + 6], true);
  assert.strictEqual(q1[top + 1][left + 1], false);
  assert.strictEqual(q1[top + 3][left + 3], true);
}
const svg = payment.demoQrSvg('FLIGHTPATH AB12CD');
assert.ok(svg.startsWith('<svg') && svg.includes('<rect'));

// 2. Password reset request form
assert.deepStrictEqual(account.validateResetRequest({ email: '  An@Mail.COM ', note: '  quên   mật khẩu ' }),
  { ok: true, normalized: { email: 'an@mail.com', note: 'quên mật khẩu' } });
assert.strictEqual(account.validateResetRequest({ email: '' }).errorKey, 'authInvalidEmail');
assert.strictEqual(account.validateResetRequest({ email: 'not-an-email' }).field, 'authEmail');
assert.strictEqual(account.validateResetRequest({ email: 'a@b.co', note: 'x'.repeat(301) }).errorKey, 'resetNoteTooLong');
assert.strictEqual(account.validateResetRequest({ email: 'a@b.co', note: 'x'.repeat(300) }).ok, true);

// 3. Admin list: pending first (newest first), matched to accounts by email
const requests = [
  { id: 'r1', email: 'old@mail.com', status: 'sent', createdAt: 5 },
  { id: 'r2', email: 'AN@mail.com', status: 'pending', createdAt: 1 },
  { id: 'r3', email: 'ghost@mail.com', status: 'pending', createdAt: 9 },
  { id: 'r4', email: 'x@mail.com', status: 'rejected', createdAt: 20 }
];
const users = [{ id: 'u1', email: 'an@mail.com', name: 'An' }, { id: 'u2', email: 'old@mail.com', name: 'Cũ' }];
const rows = resets.resetRequestRows(requests, users);
assert.deepStrictEqual(rows.map(r => r.id), ['r3', 'r2', 'r1', 'r4']);
assert.strictEqual(rows[1].user.name, 'An');
assert.strictEqual(rows[0].user, null);
assert.strictEqual(resets.pendingResetCount(requests), 2);
assert.strictEqual(resets.pendingResetCount([]), 0);

console.log('payment-reset tests passed');
