// @ts-nocheck
import { edmonton } from '../cities/edmonton.ts';
import { landingAt, landsOnStreets } from '../map/landings.ts';
import { listLatLon2 } from '../map/lat-lon.ts';
export function nearestDock(stations, x, z) {
  let station = null;
  let i = Infinity;
  for (const station2 of stations) {
    const e = (station2.x - x) ** 2 + (station2.z - z) ** 2;
    if (station2.docks > 0 && e < i) {
      i = e;
      station = station2;
    }
  }
  return station;
}
// Built from the page address alone, so no other query parameters are shared.
export const startLink = (place) => `${location.origin}${location.pathname}?fly=${encodeURIComponent(place)}`;
export function startPlaces(data, stations, world) {
  const list = [];
  const onStreets = landsOnStreets(world);
  const fn = (place, label, x, z) => {
    const station = onStreets ? landingAt(world, x, z) : nearestDock(stations, x, z);
    if (station && !list.some((seen) => seen.station === station)) {
      list.push({
        place,
        label,
        station,
      });
    }
  };
  const fn2 = (plate) => plate?.spots?.find((spot) => spot.start);
  const starts = edmonton.starts;
  for (const [t, n, lat, lon] of starts) {
    const s = fn2(data.find((buildings) => buildings.id === t));
    const [c, l] = s ? [s.x, s.z] : listLatLon2(lat, lon);
    fn(t, n, c, l);
  }
  return list;
}
