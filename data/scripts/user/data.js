const DATA_YEAR = 2026;
const DATA_MONTH = 12;

const DEFAULT_AIRPORTS = [
  // Việt Nam (22 sân bay)
  { code: 'HAN', name: { vi: 'Hà Nội', en: 'Hanoi' }, airport: 'Nội Bài', province: 'Hà Nội', region: 'vn', lat: 21.2187, lng: 105.8042, label: 'left' },
  { code: 'HPH', name: { vi: 'Hải Phòng', en: 'Hai Phong' }, airport: 'Cát Bi', province: 'Hải Phòng', region: 'vn', lat: 20.8194, lng: 106.7250, label: 'right' },
  { code: 'VDO', name: { vi: 'Quảng Ninh', en: 'Quang Ninh' }, airport: 'Vân Đồn', province: 'Quảng Ninh', region: 'vn', lat: 21.1178, lng: 107.4142, label: 'right' },
  { code: 'DIN', name: { vi: 'Điện Biên', en: 'Dien Bien' }, airport: 'Điện Biên Phủ', province: 'Điện Biên', region: 'vn', lat: 21.3975, lng: 103.0078, label: 'right' },
  { code: 'THD', name: { vi: 'Thanh Hóa', en: 'Thanh Hoa' }, airport: 'Thọ Xuân', province: 'Thanh Hóa', region: 'vn', lat: 19.9017, lng: 105.4678, label: 'left' },
  { code: 'VII', name: { vi: 'Vinh', en: 'Vinh' }, airport: 'Vinh', province: 'Nghệ An', region: 'vn', lat: 18.7376, lng: 105.6708, label: 'left' },
  { code: 'VDH', name: { vi: 'Đồng Hới', en: 'Dong Hoi' }, airport: 'Đồng Hới', province: 'Quảng Trị', region: 'vn', lat: 17.5150, lng: 106.5906, label: 'left' },
  { code: 'HUI', name: { vi: 'Huế', en: 'Hue' }, airport: 'Phú Bài', province: 'Huế', region: 'vn', lat: 16.4015, lng: 107.7026, label: 'left' },
  { code: 'DAD', name: { vi: 'Đà Nẵng', en: 'Da Nang' }, airport: 'Đà Nẵng', province: 'Đà Nẵng', region: 'vn', lat: 16.0439, lng: 108.1994, label: 'right' },
  { code: 'VCL', name: { vi: 'Chu Lai', en: 'Chu Lai' }, airport: 'Chu Lai', province: 'Đà Nẵng', region: 'vn', lat: 15.4033, lng: 108.7061, label: 'right' },
  { code: 'UIH', name: { vi: 'Quy Nhơn', en: 'Quy Nhon' }, airport: 'Phù Cát', province: 'Gia Lai', region: 'vn', lat: 13.9550, lng: 109.0422, label: 'right' },
  { code: 'PXU', name: { vi: 'Pleiku', en: 'Pleiku' }, airport: 'Pleiku', province: 'Gia Lai', region: 'vn', lat: 14.0045, lng: 108.0172, label: 'left' },
  { code: 'TBB', name: { vi: 'Tuy Hòa', en: 'Tuy Hoa' }, airport: 'Tuy Hòa', province: 'Đắk Lắk', region: 'vn', lat: 13.0496, lng: 109.3337, label: 'right' },
  { code: 'BMV', name: { vi: 'Buôn Ma Thuột', en: 'Buon Ma Thuot' }, airport: 'Buôn Ma Thuột', province: 'Đắk Lắk', region: 'vn', lat: 12.6683, lng: 108.1203, label: 'left' },
  { code: 'CXR', name: { vi: 'Nha Trang', en: 'Nha Trang' }, airport: 'Cam Ranh', province: 'Khánh Hòa', region: 'vn', lat: 11.9982, lng: 109.2194, label: 'right' },
  { code: 'DLI', name: { vi: 'Đà Lạt', en: 'Da Lat' }, airport: 'Liên Khương', province: 'Lâm Đồng', region: 'vn', lat: 11.7500, lng: 108.3667, label: 'left' },
  { code: 'SGN', name: { vi: 'TP. Hồ Chí Minh', en: 'Ho Chi Minh City' }, airport: 'Tân Sơn Nhất', province: 'TP. Hồ Chí Minh', region: 'vn', lat: 10.8188, lng: 106.6519, label: 'right' },
  { code: 'VCS', name: { vi: 'Côn Đảo', en: 'Con Dao' }, airport: 'Côn Đảo', province: 'TP. Hồ Chí Minh', region: 'vn', lat: 8.7318, lng: 106.6330, label: 'right' },
  { code: 'VCA', name: { vi: 'Cần Thơ', en: 'Can Tho' }, airport: 'Cần Thơ', province: 'Cần Thơ', region: 'vn', lat: 10.0851, lng: 105.7117, label: 'right' },
  { code: 'VKG', name: { vi: 'Rạch Giá', en: 'Rach Gia' }, airport: 'Rạch Giá', province: 'An Giang', region: 'vn', lat: 9.9580, lng: 105.1324, label: 'left' },
  { code: 'PQC', name: { vi: 'Phú Quốc', en: 'Phu Quoc' }, airport: 'Phú Quốc', province: 'An Giang', region: 'vn', lat: 10.1698, lng: 103.9931, label: 'left' },
  { code: 'CAH', name: { vi: 'Cà Mau', en: 'Ca Mau' }, airport: 'Cà Mau', province: 'Cà Mau', region: 'vn', lat: 9.1777, lng: 105.1777, label: 'left' },
  // Đông Nam Á (18 sân bay quốc tế)
  { code: 'BKK', name: { vi: 'Bangkok', en: 'Bangkok' }, airport: 'Suvarnabhumi', province: 'Thái Lan', region: 'sea', lat: 13.6900, lng: 100.7501, label: 'left' },
  { code: 'CNX', name: { vi: 'Chiang Mai', en: 'Chiang Mai' }, airport: 'Chiang Mai', province: 'Thái Lan', region: 'sea', lat: 18.7668, lng: 98.9626, label: 'left' },
  { code: 'HKT', name: { vi: 'Phuket', en: 'Phuket' }, airport: 'Phuket', province: 'Thái Lan', region: 'sea', lat: 8.1132, lng: 98.3169, label: 'left' },
  { code: 'SIN', name: { vi: 'Singapore', en: 'Singapore' }, airport: 'Changi', province: 'Singapore', region: 'sea', lat: 1.3644, lng: 103.9915, label: 'right' },
  { code: 'KUL', name: { vi: 'Kuala Lumpur', en: 'Kuala Lumpur' }, airport: 'KLIA', province: 'Malaysia', region: 'sea', lat: 2.7456, lng: 101.7072, label: 'left' },
  { code: 'PEN', name: { vi: 'Penang', en: 'Penang' }, airport: 'Penang', province: 'Malaysia', region: 'sea', lat: 5.2971, lng: 100.2769, label: 'left' },
  { code: 'BKI', name: { vi: 'Kota Kinabalu', en: 'Kota Kinabalu' }, airport: 'Kota Kinabalu', province: 'Malaysia', region: 'sea', lat: 5.9372, lng: 116.0512, label: 'right' },
  { code: 'CGK', name: { vi: 'Jakarta', en: 'Jakarta' }, airport: 'Soekarno-Hatta', province: 'Indonesia', region: 'sea', lat: -6.1256, lng: 106.6559, label: 'left' },
  { code: 'DPS', name: { vi: 'Bali', en: 'Bali' }, airport: 'Ngurah Rai', province: 'Indonesia', region: 'sea', lat: -8.7482, lng: 115.1672, label: 'right' },
  { code: 'MNL', name: { vi: 'Manila', en: 'Manila' }, airport: 'Ninoy Aquino', province: 'Philippines', region: 'sea', lat: 14.5086, lng: 121.0194, label: 'right' },
  { code: 'CEB', name: { vi: 'Cebu', en: 'Cebu' }, airport: 'Mactan-Cebu', province: 'Philippines', region: 'sea', lat: 10.3075, lng: 123.9794, label: 'right' },
  { code: 'PNH', name: { vi: 'Phnom Penh', en: 'Phnom Penh' }, airport: 'Phnom Penh', province: 'Campuchia', region: 'sea', lat: 11.5466, lng: 104.8441, label: 'left' },
  { code: 'SAI', name: { vi: 'Siem Reap', en: 'Siem Reap' }, airport: 'Siem Reap–Angkor', province: 'Campuchia', region: 'sea', lat: 13.3690, lng: 104.2225, label: 'top' },
  { code: 'VTE', name: { vi: 'Viêng Chăn', en: 'Vientiane' }, airport: 'Wattay', province: 'Lào', region: 'sea', lat: 17.9883, lng: 102.5633, label: 'left' },
  { code: 'LPQ', name: { vi: 'Luang Prabang', en: 'Luang Prabang' }, airport: 'Luang Prabang', province: 'Lào', region: 'sea', lat: 19.8973, lng: 102.1608, label: 'left' },
  { code: 'RGN', name: { vi: 'Yangon', en: 'Yangon' }, airport: 'Yangon', province: 'Myanmar', region: 'sea', lat: 16.9073, lng: 96.1332, label: 'left' },
  { code: 'BWN', name: { vi: 'Bandar Seri Begawan', en: 'Bandar Seri Begawan' }, airport: 'Brunei', province: 'Brunei', region: 'sea', lat: 4.9442, lng: 114.9283, label: 'left' },
  { code: 'DIL', name: { vi: 'Dili', en: 'Dili' }, airport: 'Presidente Nicolau Lobato', province: 'Đông Timor', region: 'sea', lat: -8.5466, lng: 125.5247, label: 'right' }
];

const AIRLINES = [
  { code: 'VN', name: 'Vietnam Airlines', factor: 1.15, classes: ['economy', 'premium', 'business', 'first'] },
  { code: 'VJ', name: 'Vietjet Air', factor: 0.85, classes: ['economy', 'business'] },
  { code: 'QH', name: 'Bamboo Airways', factor: 1.00, classes: ['economy', 'premium', 'business'] },
  { code: 'VU', name: 'Vietravel Airlines', factor: 0.92, classes: ['economy'] }
];

const DEFAULT_ROUTE_PAIRS = [
  // Nội địa Việt Nam
  'HAN-SGN', 'HAN-DAD', 'HAN-HUI', 'HAN-DIN', 'HAN-VCL', 'HAN-UIH', 'HAN-PXU', 'HAN-TBB',
  'HAN-BMV', 'HAN-CXR', 'HAN-DLI', 'HAN-VCA', 'HAN-PQC', 'HAN-VCS',
  'SGN-HPH', 'SGN-VDO', 'SGN-THD', 'SGN-VII', 'SGN-VDH', 'SGN-HUI', 'SGN-DAD', 'SGN-VCL',
  'SGN-UIH', 'SGN-PXU', 'SGN-TBB', 'SGN-BMV', 'SGN-CXR', 'SGN-DLI', 'SGN-VCS', 'SGN-VKG',
  'SGN-PQC', 'SGN-CAH',
  'DAD-HPH', 'DAD-VCA', 'DAD-DLI', 'DAD-CXR', 'DAD-PQC',
  'HPH-CXR', 'HPH-PQC', 'HPH-BMV', 'HPH-DLI', 'HPH-VCA', 'HPH-UIH', 'HPH-PXU',
  'VII-DLI', 'VII-BMV', 'VII-PXU', 'VII-CXR', 'VII-PQC',
  'THD-DLI', 'THD-CXR', 'THD-BMV', 'THD-PQC',
  'VCA-PQC', 'VCA-VCS',
  // Việt Nam <-> Đông Nam Á
  'SGN-BKK', 'SGN-HKT', 'SGN-SIN', 'SGN-KUL', 'SGN-PEN', 'SGN-CGK', 'SGN-DPS',
  'SGN-MNL', 'SGN-PNH', 'SGN-SAI', 'SGN-VTE', 'SGN-RGN', 'SGN-BWN',
  'HAN-BKK', 'HAN-CNX', 'HAN-SIN', 'HAN-KUL', 'HAN-CGK', 'HAN-DPS',
  'HAN-MNL', 'HAN-PNH', 'HAN-SAI', 'HAN-VTE', 'HAN-LPQ', 'HAN-RGN',
  'DAD-BKK', 'DAD-CNX', 'DAD-SIN', 'DAD-KUL', 'DAD-SAI', 'DAD-VTE', 'DAD-MNL',
  'PQC-BKK', 'PQC-SIN', 'PQC-KUL',
  'CXR-BKK', 'CXR-KUL',
  // Nội khu Đông Nam Á
  'BKK-CNX', 'BKK-HKT', 'CNX-HKT', 'BKK-SIN', 'BKK-KUL', 'BKK-PEN', 'BKK-CGK',
  'BKK-DPS', 'BKK-MNL', 'BKK-PNH', 'BKK-SAI', 'BKK-VTE', 'BKK-LPQ', 'BKK-RGN',
  'SIN-KUL', 'SIN-PEN', 'SIN-BKI', 'SIN-CGK', 'SIN-DPS', 'SIN-MNL', 'SIN-CEB',
  'SIN-PNH', 'SIN-SAI', 'SIN-RGN', 'SIN-BWN', 'SIN-HKT', 'SIN-DIL',
  'KUL-PEN', 'KUL-BKI', 'KUL-CGK', 'KUL-DPS', 'KUL-MNL', 'KUL-CEB',
  'KUL-PNH', 'KUL-SAI', 'KUL-RGN', 'KUL-BWN', 'KUL-HKT', 'KUL-VTE',
  'CGK-DPS', 'CGK-MNL', 'CGK-BWN', 'DPS-DIL',
  'MNL-CEB', 'MNL-BKI', 'MNL-BWN', 'CEB-BKI',
  'PNH-SAI', 'PNH-VTE', 'VTE-LPQ', 'BKI-BWN', 'CNX-LPQ', 'CNX-RGN'
];

const PRICE_BASE = 300000;
const PRICE_PER_KM = 1150;

function mulberry32(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function roundPrice(value) {
  return Math.round(value / 50000) * 50000;
}

function toDateString(year, month, day) {
  return year + '-' + String(month).padStart(2, '0') + '-' + String(day).padStart(2, '0');
}

function minutesToClock(totalMinutes) {
  const m = ((totalMinutes % 1440) + 1440) % 1440;
  return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
}

function distanceKm(a, b) {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

function buildRoutes(routeDefs) {
  return routeDefs.map(def => {
    const a = def.a;
    const b = def.b;
    const pair = a + '-' + b;
    const km = distanceKm(getCity(a), getCity(b));
    const factor = 0.7 + mulberry32(hashString(pair))() * 0.7;
    return {
      a: a,
      b: b,
      km: Math.round(km),
      price: def.priceOverride ? roundPrice(def.priceOverride) : roundPrice((PRICE_BASE + km * PRICE_PER_KM) * factor),
      duration: Math.round((25 + km * 0.075) / 5) * 5
    };
  });
}

function dayFactor(year, month, day) {
  if (month === 12 && (day === 24 || day === 25 || day === 31)) return 1.2;
  const weekday = new Date(year, month - 1, day).getDay();
  return (weekday === 0 || weekday === 6) ? 1.1 : 1.0;
}

function generateFlights(year, month) {
  const flights = [];
  const daysInMonth = new Date(year, month, 0).getDate();

  for (let day = 1; day <= daysInMonth; day++) {
    const date = toDateString(year, month, day);

    for (const route of ROUTES) {
      const directions = [[route.a, route.b], [route.b, route.a]];

      for (const [from, to] of directions) {
        const rand = mulberry32(hashString(from + '-' + to + '-' + date));

        const airlines = AIRLINES.slice();
        for (let i = airlines.length - 1; i > 0; i--) {
          const j = Math.floor(rand() * (i + 1));
          [airlines[i], airlines[j]] = [airlines[j], airlines[i]];
        }
        const count = 1 + Math.floor(rand() * 3);

        for (let i = 0; i < count; i++) {
          const airline = airlines[i];
          const departMin = (6 + Math.floor(rand() * 16)) * 60 + [0, 15, 30, 45][Math.floor(rand() * 4)];
          const duration = route.duration + [0, 5, 10][Math.floor(rand() * 3)];
          const noise = 0.85 + rand() * 0.35;
          const price = roundPrice(route.price * airline.factor * dayFactor(year, month, day) * noise);

          flights.push({
            id: airline.code + (100 + Math.floor(rand() * 900)),
            airline: airline.name,
            airlineCode: airline.code,
            from: from,
            to: to,
            date: date,
            depart: minutesToClock(departMin),
            arrive: minutesToClock(departMin + duration),
            nextDay: departMin + duration >= 1440,
            duration: duration,
            price: price,
            classes: airline.classes
          });
        }
      }
    }
  }
  return flights;
}

const CITIES = [];
let ROUTES = [];
let FLIGHTS = [];
let FLIGHTS_BY_DATE = {};

function getCity(code) {
  return CITIES.find(c => c.code === code);
}

function defaultRouteDefs() {
  return DEFAULT_ROUTE_PAIRS.map(pair => {
    const [a, b] = pair.split('-');
    return { a: a, b: b, active: true };
  });
}

function rebuildNetwork(airports, routeDefs) {
  const valid = (a) => a.active !== false && typeof a.code === 'string' && a.code.length > 0 &&
    Number.isFinite(Number(a.lat)) && Number.isFinite(Number(a.lng));
  CITIES.length = 0;
  for (const airport of airports.filter(valid)) {
    const clean = (text) => String(text == null ? '' : text).replace(/[<>"'&]/g, '');
    const name = airport.name && airport.name.vi ? airport.name : { vi: airport.code, en: airport.code };
    const lat = Number(airport.lat);
    const lng = Number(airport.lng);
    const inferredRegion = airport.region || (lat >= 8 && lat <= 23.5 && lng >= 102 && lng <= 110 ? 'vn' : 'sea');
    CITIES.push({
      label: 'right',
      ...airport,
      code: clean(airport.code),
      airport: clean(airport.airport || airport.code),
      province: clean(airport.province),
      region: inferredRegion,
      name: { vi: clean(name.vi), en: clean(name.en || name.vi) },
      lat: lat,
      lng: lng
    });
  }

  const codes = new Set(CITIES.map(c => c.code));
  ROUTES = buildRoutes(routeDefs.filter(r => r.active !== false && codes.has(r.a) && codes.has(r.b) && r.a !== r.b));
  FLIGHTS = generateFlights(DATA_YEAR, DATA_MONTH);
  FLIGHTS_BY_DATE = {};
  for (const f of FLIGHTS) {
    if (!FLIGHTS_BY_DATE[f.date]) FLIGHTS_BY_DATE[f.date] = [];
    FLIGHTS_BY_DATE[f.date].push(f);
  }
}

function flightsOn(date) {
  return FLIGHTS_BY_DATE[date] || [];
}

rebuildNetwork(DEFAULT_AIRPORTS, defaultRouteDefs());

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    DATA_YEAR, DATA_MONTH, CITIES, AIRLINES, DEFAULT_AIRPORTS, DEFAULT_ROUTE_PAIRS,
    get ROUTES() { return ROUTES; },
    get FLIGHTS() { return FLIGHTS; },
    generateFlights, getCity, toDateString, flightsOn, roundPrice, minutesToClock,
    rebuildNetwork, defaultRouteDefs, distanceKm, buildRoutes
  };
}
