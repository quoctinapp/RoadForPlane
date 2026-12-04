const FARE_CLASSES = ['economy', 'premium', 'business', 'first'];
const TIME_SLOTS = ['morning', 'afternoon', 'evening'];
const PASSENGER_TYPES = ['adult', 'child', 'infant'];
const MEMBER_TIERS = ['standard', 'silver', 'gold', 'platinum'];

const DEFAULT_PRICING = {
  fareClass: { economy: 1, premium: 1.5, business: 2.5, first: 4 },
  passenger: { adult: 1, child: 0.75, infant: 0.1 },
  tier: { standard: 0, silver: 5, gold: 10, platinum: 15 },
  refundVoluntary: 70
};

const DEFAULT_PROMOTIONS = [
  { id: 'promo-welcome10', code: 'WELCOME10', name: 'Ưu đãi thành viên mới', percent: 10, route: null, dateFrom: '2026-12-01', dateTo: '2026-12-31', fareClass: 'all', active: true },
  { id: 'promo-winter15', code: 'WINTER15', name: 'Bay mùa đông HAN ⇄ SGN', percent: 15, route: 'HAN-SGN', dateFrom: '2026-12-01', dateTo: '2026-12-31', fareClass: 'all', active: true }
];

function roundTo(value, step) {
  return Math.round(value / step) * step;
}

function slotOf(clock) {
  const [h, m] = clock.split(':').map(Number);
  const minutes = h * 60 + m;
  if (minutes >= 300 && minutes < 720) return 'morning';
  if (minutes >= 720 && minutes < 1080) return 'afternoon';
  return 'evening';
}

function promoMatchesFlight(promo, flight, fareClass) {
  if (!promo || promo.active === false) return false;
  if (promo.route) {
    const [a, b] = promo.route.split('-');
    const match = (flight.from === a && flight.to === b) || (flight.from === b && flight.to === a);
    if (!match) return false;
  }
  if (promo.dateFrom && flight.date < promo.dateFrom) return false;
  if (promo.dateTo && flight.date > promo.dateTo) return false;
  if (promo.fareClass && promo.fareClass !== 'all' && promo.fareClass !== fareClass) return false;
  return true;
}

function promoApplies(promo, flight, fareClass) {
  if (promo && promo.code && String(promo.code).trim()) return false;
  return promoMatchesFlight(promo, flight, fareClass);
}

function normalizePromoCode(code) {
  return String(code == null ? '' : code).trim().toUpperCase();
}

function evaluatePromoCode(code, promotions, routes, fareClass) {
  const normalized = normalizePromoCode(code);
  if (!normalized) return { ok: false, reason: 'empty', promo: null, matchedLegs: 0 };

  const list = promotions || [];
  const promo = list.find(p => p && normalizePromoCode(p.code) === normalized);
  if (!promo) return { ok: false, reason: 'not_found', promo: null, matchedLegs: 0 };
  if (promo.active === false) return { ok: false, reason: 'inactive', promo: promo, matchedLegs: 0 };

  const legs = [];
  for (const r of (routes || [])) {
    if (r && r.legs) legs.push(...r.legs);
  }
  if (!legs.length) return { ok: false, reason: 'not_applicable', promo: promo, matchedLegs: 0 };

  const matched = legs.filter(leg => promoMatchesFlight(promo, leg, fareClass || leg.fareClass || 'economy'));
  if (!matched.length) return { ok: false, reason: 'not_applicable', promo: promo, matchedLegs: 0 };

  return { ok: true, reason: null, promo: promo, matchedLegs: matched.length };
}

function bestPromo(promotions, flight, fareClass) {
  let best = null;
  for (const promo of promotions) {
    if (promoApplies(promo, flight, fareClass) && (!best || promo.percent > best.percent)) best = promo;
  }
  return best;
}

function prepareFlights(flights, options = {}) {
  const fareClass = options.fareClass || 'economy';
  const slots = options.slots && options.slots.length ? options.slots : null;
  const promotions = options.promotions || [];
  const pricing = options.pricing || DEFAULT_PRICING;
  const factor = pricing.fareClass[fareClass] || 1;

  const result = [];
  for (const f of flights) {
    if (f.classes && !f.classes.includes(fareClass)) continue;
    if (slots && !slots.includes(slotOf(f.depart))) continue;

    const listPrice = roundTo(f.price * factor, 10000);
    const promo = bestPromo(promotions, f, fareClass);
    const price = promo ? roundTo(listPrice * (1 - promo.percent / 100), 10000) : listPrice;
    result.push({
      ...f,
      fareClass: fareClass,
      listPrice: listPrice,
      price: price,
      promo: promo ? { id: promo.id || null, name: promo.name || '', percent: promo.percent } : null
    });
  }
  return result;
}

function quote(routes, passengers, tier, pricing = DEFAULT_PRICING, voucher = null) {
  const base = routes.reduce((sum, r) => sum + r.totalPrice, 0);
  const listBase = routes.reduce((sum, r) => sum + r.legs.reduce((s, f) => s + (f.listPrice || f.price), 0), 0);
  const lines = PASSENGER_TYPES
    .filter(type => (passengers[type] || 0) > 0)
    .map(type => {
      const unit = roundTo(base * pricing.passenger[type], 1000);
      return { type: type, count: passengers[type], unit: unit, amount: unit * passengers[type] };
    });
  const subtotal = lines.reduce((sum, l) => sum + l.amount, 0);
  const tierPercent = pricing.tier[tier] || 0;
  const tierDiscount = roundTo(subtotal * tierPercent / 100, 1000);
  const weight = PASSENGER_TYPES.reduce((sum, type) => sum + (passengers[type] || 0) * pricing.passenger[type], 0);

  let voucherDiscount = 0;
  let voucherCode = null;
  let voucherPercent = 0;
  if (voucher && voucher.percent > 0 && voucher.active !== false) {
    let matchedBase = 0;
    for (const r of routes) {
      for (const leg of (r.legs || [])) {
        if (promoMatchesFlight(voucher, leg, leg.fareClass || 'economy')) {
          matchedBase += leg.price;
        }
      }
    }
    if (matchedBase > 0) {
      const matchedSubtotal = PASSENGER_TYPES
        .filter(type => (passengers[type] || 0) > 0)
        .reduce((sum, type) => sum + roundTo(matchedBase * pricing.passenger[type], 1000) * passengers[type], 0);
      voucherDiscount = roundTo(matchedSubtotal * voucher.percent / 100, 1000);
      if (voucherDiscount > 0) {
        voucherCode = normalizePromoCode(voucher.code || voucher.name);
        voucherPercent = voucher.percent;
      }
    }
  }

  return {
    base: base,
    lines: lines,
    subtotal: subtotal,
    tier: tier,
    tierPercent: tierPercent,
    tierDiscount: tierDiscount,
    promoSaving: roundTo((listBase - base) * weight, 1000),
    voucherCode: voucherCode,
    voucherPercent: voucherPercent,
    voucherDiscount: voucherDiscount,
    total: Math.max(0, subtotal - tierDiscount - voucherDiscount)
  };
}

function validPassengers(passengers) {
  const { adult = 0, child = 0, infant = 0 } = passengers;
  return adult >= 1 && adult + child <= 9 && infant <= adult && child >= 0 && infant >= 0;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    FARE_CLASSES, TIME_SLOTS, PASSENGER_TYPES, MEMBER_TIERS, DEFAULT_PRICING, DEFAULT_PROMOTIONS,
    slotOf, promoMatchesFlight, promoApplies, normalizePromoCode, evaluatePromoCode,
    prepareFlights, quote, validPassengers
  };
}
