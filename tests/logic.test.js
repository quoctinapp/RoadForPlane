const assert = require('assert');
const data = require('../data/scripts/user/data.js');
const graphLib = require('../data/scripts/user/graph.js');
const { dijkstra } = require('../data/scripts/user/dijkstra.js');
const paths = require('../data/scripts/user/paths.js');
const pricing = require('../data/scripts/user/pricing.js');
Object.assign(global, graphLib, { dijkstra }, paths);
const trip = require('../data/scripts/user/trip.js');

const { CITIES, DATA_YEAR, DATA_MONTH, toDateString, flightsOn } = data;
const codes = CITIES.map(c => c.code);
const day = (d) => toDateString(DATA_YEAR, DATA_MONTH, d);
const shift = (date, days) => day(Math.min(31, Math.max(1, Number(date.slice(8, 10)) + days)));

// 1. Surge raises the list price too, so the crossed-out price and the promo saving stay right.
const promoFlight = { id: 'VN1', from: 'SGN', to: 'HAN', date: day(5), depart: '08:00', arrive: '10:10', duration: 130, price: 900000, listPrice: 1000000 };
const surged = graphLib.applyIncidents(promoFlight, [{ type: 'surge', from: 'SGN', to: 'HAN', date: day(5) }]);
assert.strictEqual(surged.price, 1350000);
assert.strictEqual(surged.listPrice, 1500000);
assert.ok(surged.listPrice >= surged.price);
const plainSurge = graphLib.applyIncidents({ ...promoFlight, listPrice: undefined }, [{ type: 'surge', from: 'SGN', to: 'HAN', date: day(5) }]);
assert.strictEqual(plainSurge.listPrice, undefined);

// 2. Trip dates keep the return date in the last slot when stops change.
assert.deepStrictEqual(trip.syncTripDates([day(1)], false, 0, true, shift), [day(1), day(4)]);
// add a stop on a round trip: new stop date goes before the return, return date stays
assert.deepStrictEqual(trip.syncTripDates([day(1), day(10)], true, 1, true, shift), [day(1), day(2), day(10)]);
// remove a stop on a round trip: the return date is not replaced by the removed stop's date
assert.deepStrictEqual(trip.syncTripDates([day(1), day(2), day(10)], true, 0, true, shift), [day(1), day(10)]);
// turn round trip off: the return date is dropped, not reused for a stop
assert.deepStrictEqual(trip.syncTripDates([day(1), day(10)], true, 1, false, shift), [day(1), day(2)]);
// turn round trip on
assert.deepStrictEqual(trip.syncTripDates([day(1), day(2)], false, 1, true, shift), [day(1), day(2), day(5)]);

// 3. Rerouted trip keeps one fare class after the fare class changes.
const date = day(3);
const economy = pricing.prepareFlights(flightsOn(date), { fareClass: 'economy' });
const business = pricing.prepareFlights(flightsOn(date), { fareClass: 'business' });
let checked = 0;
for (const from of ['SGN', 'HAN', 'DAD']) {
  for (const to of codes) {
    if (to === from) continue;
    const segment = { from, to, date };
    const { routes } = trip.solveSegment(codes, economy, segment, 'price', [], 3);
    const base = routes.find(r => r.legs.length >= 2 && r.legs.every(l => business.some(f => f.id === l.id && f.from === l.from && f.to === l.to)));
    if (!base) continue;
    const incident = { id: 'x', type: 'cancel', from: base.legs[1].from, to: base.legs[1].to, date };
    const graph = graphLib.buildGraph(codes, business, date, 'price', [incident]);
    const rebased = trip.rebaseRoute(base, business, []);
    assert.ok(rebased);
    assert.deepStrictEqual(rebased.path, base.path);
    rebased.legs.forEach(l => assert.strictEqual(l.fareClass, 'business'));
    const out = trip.reroute(rebased, 1, graph, to, false);
    if (out.newRoute) {
      out.newRoute.legs.forEach(l => assert.strictEqual(l.fareClass, 'business'));
      assert.strictEqual(out.newRoute.totalPrice, out.newRoute.legs.reduce((s, l) => s + l.price, 0));
    }
    checked++;
  }
}
assert.ok(checked > 10);
// a leg that the new filters hide cannot be kept
const someRoute = trip.routeFromLegs('SGN', [{ id: 'ZZ999', from: 'SGN', to: 'HAN', date, price: 1, duration: 1 }]);
assert.strictEqual(trip.rebaseRoute(someRoute, economy, []), null);
// other incidents on the kept legs still count (a surge stays surged)
const legA = economy.find(f => f.from === 'SGN');
const surgeA = { id: 's', type: 'surge', from: legA.from, to: legA.to, date };
const withSurge = trip.rebaseRoute(trip.routeFromLegs(legA.from, [legA]), economy, [surgeA]);
assert.strictEqual(withSurge.legs[0].surged, true);

// 4. A price surge does not touch tickets that are already paid.
assert.strictEqual(trip.affectsBookedTickets({ type: 'surge' }), false);
['cancel', 'delay', 'close'].forEach(type => assert.strictEqual(trip.affectsBookedTickets({ type }), true));

console.log('OK: surge list price, trip dates with stops/round trip, reroute fare class, surge vs booked tickets (' + checked + ' reroutes).');
