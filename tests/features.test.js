const assert = require('assert');
const pricing = require('../data/scripts/user/pricing.js');
const seats = require('../data/scripts/user/seats.js');
const trip = require('../data/scripts/user/trip.js');
const account = require('../data/scripts/user/account.js');

// 1. Promo code evaluation & quote voucher discount
const promos = [
  { id: 'auto1', name: 'Auto 10%', percent: 10, route: 'SGN-HAN', dateFrom: '2026-12-01', dateTo: '2026-12-10', fareClass: 'all', active: true },
  { id: 'code1', code: 'SALE20', name: 'Voucher 20%', percent: 20, route: 'SGN-HAN', dateFrom: '2026-12-01', dateTo: '2026-12-31', fareClass: 'economy', active: true },
  { id: 'code2', code: 'OFF50', name: 'Disabled', percent: 50, route: null, dateFrom: '2026-12-01', dateTo: '2026-12-31', fareClass: 'all', active: false }
];

const sampleLeg = { id: 'VN100', from: 'SGN', to: 'HAN', date: '2026-12-05', depart: '08:00', arrive: '10:10', price: 1000000, listPrice: 1000000, fareClass: 'economy' };
const sampleRoute = { totalPrice: 1000000, legs: [sampleLeg] };

// Code-based promo must NOT auto-apply
assert.strictEqual(pricing.promoApplies(promos[0], sampleLeg, 'economy'), true);
assert.strictEqual(pricing.promoApplies(promos[1], sampleLeg, 'economy'), false);

// Evaluate promo codes
assert.strictEqual(pricing.evaluatePromoCode('', promos, [sampleRoute], 'economy').reason, 'empty');
assert.strictEqual(pricing.evaluatePromoCode('NOPE', promos, [sampleRoute], 'economy').reason, 'not_found');
assert.strictEqual(pricing.evaluatePromoCode('off50', promos, [sampleRoute], 'economy').reason, 'inactive');
assert.strictEqual(pricing.evaluatePromoCode('sale20', promos, [sampleRoute], 'business').reason, 'not_applicable');

const validEval = pricing.evaluatePromoCode('  sale20 ', promos, [sampleRoute], 'economy');
assert.strictEqual(validEval.ok, true);
assert.strictEqual(validEval.promo.code, 'SALE20');

const qWithVoucher = pricing.quote([sampleRoute], { adult: 2, child: 0, infant: 0 }, 'standard', pricing.DEFAULT_PRICING, validEval.promo);
assert.strictEqual(qWithVoucher.subtotal, 2000000);
assert.strictEqual(qWithVoucher.voucherCode, 'SALE20');
assert.strictEqual(qWithVoucher.voucherPercent, 20);
assert.strictEqual(qWithVoucher.voucherDiscount, 400000);
assert.strictEqual(qWithVoucher.total, 1600000);

// 2. Airplane seat map & remaining seats
assert.strictEqual(seats.requiredSeatCount({ adult: 2, child: 1, infant: 2 }), 3);
assert.strictEqual(seats.requiredSeatCount({ adult: 1, child: 0, infant: 1 }), 1);

const map1 = seats.buildSeatMap(sampleLeg, 'economy', []);
const map2 = seats.buildSeatMap(sampleLeg, 'economy', []);
assert.strictEqual(map1.totalCount, 48);
assert.strictEqual(map1.availableCount, map2.availableCount);
assert.ok(map1.availableCount >= 9 && map1.availableCount < map1.totalCount);

const freeSeat = map1.allSeats.find(s => !map1.occupied.has(s));
const mapAfterBook = seats.buildSeatMap(sampleLeg, 'economy', [freeSeat]);
assert.strictEqual(mapAfterBook.occupied.has(freeSeat), true);
assert.strictEqual(mapAfterBook.availableCount, map1.availableCount - 1);

const bizMap = seats.buildSeatMap(sampleLeg, 'business', []);
assert.strictEqual(bizMap.totalCount, 16);
const firstMap = seats.buildSeatMap(sampleLeg, 'first', []);
assert.strictEqual(firstMap.totalCount, 8);

// 3. Registration validation constraints
const validReg = {
  name: 'Nguyễn Văn An',
  email: 'an.nguyen@example.com',
  password: 'Password123',
  confirmPassword: 'Password123',
  phone: '0912345678'
};
const okReg = account.validateRegistration(validReg);
assert.strictEqual(okReg.ok, true);
assert.strictEqual(okReg.normalized.phone, '0912345678');

// +84 normalization
const okPlus84 = account.validateRegistration({ ...validReg, phone: '+84 912-345-678' });
assert.strictEqual(okPlus84.ok, true);
assert.strictEqual(okPlus84.normalized.phone, '0912345678');

assert.strictEqual(account.validateRegistration({ ...validReg, name: '' }).errorKey, 'authNameRequired');
assert.strictEqual(account.validateRegistration({ ...validReg, name: 'A' }).errorKey, 'authNameLength');
assert.strictEqual(account.validateRegistration({ ...validReg, name: 'Nguyen 123' }).errorKey, 'authNameInvalid');
assert.strictEqual(account.validateRegistration({ ...validReg, email: 'bad@email' }).errorKey, 'authInvalidEmail');
assert.strictEqual(account.validateRegistration({ ...validReg, password: 'Pass 1234', confirmPassword: 'Pass 1234' }).errorKey, 'authPasswordSpace');
assert.strictEqual(account.validateRegistration({ ...validReg, password: 'Ab1', confirmPassword: 'Ab1' }).errorKey, 'authPasswordLength');
assert.strictEqual(account.validateRegistration({ ...validReg, password: 'password123', confirmPassword: 'password123' }).errorKey, 'authPasswordStrength');
assert.strictEqual(account.validateRegistration({ ...validReg, confirmPassword: 'Password999' }).errorKey, 'authPasswordMismatch');
assert.strictEqual(account.validateRegistration({ ...validReg, phone: '' }).errorKey, 'authPhoneRequired');
assert.strictEqual(account.validateRegistration({ ...validReg, phone: '0123456789' }).errorKey, 'authPhoneInvalid');
assert.strictEqual(account.validateRegistration({ ...validReg, phone: 'abc' }).errorKey, 'authPhoneInvalid');

// 4. Round-trip & multi-segment date/time validation
const segsValid = [
  { from: 'SGN', to: 'HAN', date: '2026-12-05', kind: 'out' },
  { from: 'HAN', to: 'SGN', date: '2026-12-08', kind: 'return' }
];
assert.strictEqual(trip.validateTripOrder(segsValid).valid, true);

const segsDepartAfterReturn = [
  { from: 'SGN', to: 'HAN', date: '2026-12-10', kind: 'out' },
  { from: 'HAN', to: 'SGN', date: '2026-12-05', kind: 'return' }
];
const resReturnBefore = trip.validateTripOrder(segsDepartAfterReturn);
assert.strictEqual(resReturnBefore.valid, false);
assert.strictEqual(resReturnBefore.reason, 'return_before_depart');

// Same-day round-trip with return departing before outbound arrives
const segsSameDay = [
  { from: 'SGN', to: 'HAN', date: '2026-12-05', kind: 'out' },
  { from: 'HAN', to: 'SGN', date: '2026-12-05', kind: 'return' }
];
const routesConflict = [
  { legs: [{ depart: '14:00', arrive: '16:10', nextDay: false }] },
  { legs: [{ depart: '15:00', arrive: '17:10', nextDay: false }] }
];
const resSameDayConflict = trip.validateTripOrder(segsSameDay, routesConflict);
assert.strictEqual(resSameDayConflict.valid, false);
assert.strictEqual(resSameDayConflict.reason, 'same_day_time');

const routesSameDayOk = [
  { legs: [{ depart: '08:00', arrive: '10:10', nextDay: false }] },
  { legs: [{ depart: '15:00', arrive: '17:10', nextDay: false }] }
];
assert.strictEqual(trip.validateTripOrder(segsSameDay, routesSameDayOk).valid, true);

console.log('OK: promo codes, airplane seat map, registration validation, round-trip date/time checks.');
