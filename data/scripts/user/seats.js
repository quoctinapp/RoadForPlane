const SEAT_LAYOUTS = {
  first:    { startRow: 1,  rows: 2, left: ['A', 'B'],      right: ['C', 'D'] },
  business: { startRow: 3,  rows: 4, left: ['A', 'B'],      right: ['C', 'D'] },
  premium:  { startRow: 7,  rows: 4, left: ['A', 'B', 'C'], right: ['D', 'E', 'F'] },
  economy:  { startRow: 11, rows: 8, left: ['A', 'B', 'C'], right: ['D', 'E', 'F'] }
};

function seatHash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seatRng(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function flightSeatKey(leg, fareClass) {
  const fc = fareClass || leg.fareClass || 'economy';
  return [leg.date, leg.from, leg.to, leg.id, fc].join('_');
}

function requiredSeatCount(passengers) {
  if (!passengers) return 1;
  return Math.max(1, (passengers.adult || 0) + (passengers.child || 0));
}

function buildSeatMap(leg, fareClass, extraOccupied) {
  const fc = fareClass || leg.fareClass || 'economy';
  const layout = SEAT_LAYOUTS[fc] || SEAT_LAYOUTS.economy;
  const cols = layout.left.concat(layout.right);
  const allSeats = [];
  const rows = [];

  for (let r = 0; r < layout.rows; r++) {
    const rowNum = layout.startRow + r;
    const rowSeats = [];
    for (const col of cols) {
      const code = rowNum + col;
      allSeats.push(code);
      rowSeats.push(code);
    }
    rows.push({ row: rowNum, left: layout.left.map(c => rowNum + c), right: layout.right.map(c => rowNum + c) });
  }

  const key = flightSeatKey(leg, fc);
  const rand = seatRng(seatHash('seatmap-' + key));
  const minFree = Math.min(allSeats.length, fc === 'first' ? 4 : 9);
  const maxBaseOccupied = Math.max(0, allSeats.length - minFree);
  const targetRatio = 0.25 + rand() * 0.30;
  const targetCount = Math.min(maxBaseOccupied, Math.floor(allSeats.length * targetRatio));

  const shuffled = allSeats.slice();
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  const occupied = new Set(shuffled.slice(0, targetCount));
  for (const s of (extraOccupied || [])) {
    if (allSeats.includes(s)) occupied.add(s);
  }

  return {
    key: key,
    fareClass: fc,
    layout: layout,
    rows: rows,
    allSeats: allSeats,
    occupied: occupied,
    totalCount: allSeats.length,
    availableCount: allSeats.length - occupied.size
  };
}

const SeatCache = {
  KEY: 'flightpath_booked_seats_v1',

  loadAll() {
    if (typeof localStorage === 'undefined') return {};
    try {
      return JSON.parse(localStorage.getItem(this.KEY) || '{}') || {};
    } catch (_) {
      return {};
    }
  },

  get(flightKey) {
    const map = this.loadAll();
    return Array.isArray(map[flightKey]) ? map[flightKey] : [];
  },

  add(flightKey, seats) {
    if (typeof localStorage === 'undefined' || !seats || !seats.length) return;
    const map = this.loadAll();
    const set = new Set(Array.isArray(map[flightKey]) ? map[flightKey] : []);
    for (const s of seats) set.add(s);
    map[flightKey] = Array.from(set);
    try {
      localStorage.setItem(this.KEY, JSON.stringify(map));
    } catch (_) {}
  }
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { SEAT_LAYOUTS, flightSeatKey, requiredSeatCount, buildSeatMap, SeatCache };
}
