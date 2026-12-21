function buildSegments(from, stops, to, dates, roundTrip) {
  const points = [from].concat(stops, [to]);
  const segments = [];
  for (let i = 0; i < points.length - 1; i++) {
    segments.push({ from: points[i], to: points[i + 1], date: dates[i], kind: 'out' });
  }
  if (roundTrip) {
    segments.push({ from: to, to: from, date: dates[points.length - 1], kind: 'return' });
  }
  return segments;
}

function routeFromLegs(from, legs) {
  return {
    path: [from].concat(legs.map(f => f.to)),
    legs: legs,
    totalPrice: legs.reduce((sum, f) => sum + f.price, 0),
    totalTime: legs.reduce((sum, f) => sum + f.duration, 0)
  };
}

function samePath(a, b) {
  return a.length === b.length && a.every((code, i) => code === b[i]);
}

function solveSegment(cityCodes, flights, segment, mode, incidents, maxLegs) {
  const graph = buildGraph(cityCodes, flights, segment.date, mode, incidents);
  if (segment.from === segment.to) return { graph: graph, result: null, routes: [] };

  const result = dijkstra(graph, segment.from, segment.to);
  const routes = sortRoutes(findAllPaths(graph, segment.from, segment.to, maxLegs), mode);
  if (result.path.length && !routes.some(r => samePath(r.path, result.path))) {
    routes.unshift(routeFromLegs(segment.from, result.legs));
  }
  return { graph: graph, result: result, routes: routes };
}

function reroute(route, legIndex, graph, target, recordSteps = true) {
  const at = route.path[legIndex];
  const result = dijkstra(graph, at, target, recordSteps);
  if (!result.path.length) return { at: at, result: result, newRoute: null };
  const flown = route.legs.slice(0, legIndex);
  return { at: at, result: result, newRoute: routeFromLegs(route.path[0], flown.concat(result.legs)) };
}

function legHit(flight, incident) {
  if (flight.date !== incident.date) return false;
  if (incident.type === 'close') return flight.from === incident.code || flight.to === incident.code;
  return flight.from === incident.from && flight.to === incident.to && (!incident.flightId || incident.flightId === flight.id);
}

function affectedLegIndex(route, incident) {
  if (incident.type === 'close') {
    const arriving = route.legs.findIndex(f => f.date === incident.date && f.to === incident.code);
    if (arriving >= 0) return arriving;
  }
  return route.legs.findIndex(f => legHit(f, incident));
}

function rebaseRoute(route, flights, incidents) {
  const legs = [];
  for (const leg of route.legs) {
    const match = flights.find(f => f.id === leg.id && f.from === leg.from && f.to === leg.to && f.date === leg.date);
    if (!match) return null;
    const todays = (incidents || []).filter(inc => inc.date === match.date);
    legs.push(applyIncidents(match, todays) || match);
  }
  return routeFromLegs(route.path[0], legs);
}

function syncTripDates(prevDates, prevHadReturn, stopCount, roundTrip, shiftDate) {
  const outDates = prevDates.slice();
  const prevReturn = prevHadReturn && outDates.length > 1 ? outDates.pop() : null;
  const outCount = stopCount + 1;
  const dates = outDates.slice(0, outCount);
  while (dates.length < outCount) dates.push(shiftDate(dates[dates.length - 1], 1));
  if (roundTrip) dates.push(prevReturn || shiftDate(dates[dates.length - 1], 3));
  return dates;
}

function affectsBookedTickets(incident) {
  return !!incident && incident.type !== 'surge';
}

function clockToMinutes(clock) {
  if (!clock || typeof clock !== 'string') return 0;
  const [h, m] = clock.split(':').map(Number);
  return h * 60 + m;
}

function validateTripOrder(segments, routes) {
  if (!segments || segments.length < 2) return { valid: true, reason: null };

  for (let i = 1; i < segments.length; i++) {
    const prev = segments[i - 1];
    const curr = segments[i];
    if (prev.date > curr.date) {
      return {
        valid: false,
        reason: curr.kind === 'return' ? 'return_before_depart' : 'date_order',
        index: i,
        prevDate: prev.date,
        currDate: curr.date
      };
    }
    if (prev.date === curr.date && routes && routes[i - 1] && routes[i]) {
      const prevLegs = routes[i - 1].legs || [];
      const currLegs = routes[i].legs || [];
      if (prevLegs.length && currLegs.length) {
        const lastPrev = prevLegs[prevLegs.length - 1];
        const firstCurr = currLegs[0];
        const crossesMidnight = prevLegs.some(l => l.nextDay);
        if (crossesMidnight || clockToMinutes(lastPrev.arrive) >= clockToMinutes(firstCurr.depart)) {
          return {
            valid: false,
            reason: 'same_day_time',
            index: i,
            prevDate: prev.date,
            currDate: curr.date,
            prevArrive: lastPrev.arrive,
            currDepart: firstCurr.depart
          };
        }
      }
    }
  }
  return { valid: true, reason: null };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    buildSegments, routeFromLegs, samePath, solveSegment, reroute, legHit, affectedLegIndex, validateTripOrder,
    rebaseRoute, syncTripDates, affectsBookedTickets
  };
}
