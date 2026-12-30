// @ts-nocheck
import { BuildingFlag, Style } from '../world/schema.ts';

// The survey gives a house the height of the lowest ground it touches. On a slope that buries its
// upper side: windows, doors, and at worst everything but the roof end up under the lawn. This
// raises each house until it stands on the ground. Its walls then run on down to the lower side: see
// `groundSides` in styles/house.ts.
const STEP = 2;
const GENTLE = 1.2;
const STOREY = 2.7;

function eachPoint(t, i, fn) {
  const { buildings, rings, ringPoints } = t;
  const from = rings.point[buildings.ring[i]];
  const to = rings.point[buildings.ring[i] + 1];
  for (let a = from; a < to; a++) {
    const b = a + 1 < to ? a + 1 : from;
    const x = ringPoints.xz[2 * a] / 100;
    const z = ringPoints.xz[2 * a + 1] / 100;
    const dx = ringPoints.xz[2 * b] / 100 - x;
    const dz = ringPoints.xz[2 * b + 1] / 100 - z;
    const count = Math.max(1, Math.ceil(Math.hypot(dx, dz) / STEP));
    for (let k = 0; k < count; k++) {
      fn(x + (dx * k) / count, z + (dz * k) / count);
    }
  }
}

// How far to raise a house whose highest ground is `rise` above its floor. A gentle slope is taken
// up whole. On a steep one a tall house may stay cut into the hill, as real ones are, so long as a
// full storey shows above the ground.
export const liftOf = (rise, top) => Math.max(0, Math.min(rise, Math.max(GENTLE, rise - Math.max(0, top - STOREY))));

export function settleHouses(t, groundY) {
  const { buildings } = t;
  const groups = new Map();
  for (let i = 0; i < buildings.rows; i++) {
    const id = buildings.parent[i] || buildings.id[i];
    let group = groups.get(id);
    if (!group) {
      groups.set(id, (group = { rows: [], lift: 0, house: true }));
    }
    group.rows.push(i);
    if (buildings.style[i] !== Style.House) {
      group.house = false;
    }
  }
  for (const { rows, house } of groups.values()) {
    if (!house) {
      continue;
    }
    let lift = 0;
    for (const i of rows) {
      if (buildings.flags[i] & BuildingFlag.HasParts || buildings.bottom[i] > 20) {
        continue;
      }
      let high = -Infinity;
      eachPoint(t, i, (x, z) => (high = Math.max(high, groundY(x, z))));
      lift = Math.max(lift, liftOf(high - buildings.baseY[i] / 100, buildings.top[i] / 100));
    }
    // Parts of one house move together, or its roofs would come apart.
    for (const i of rows) {
      buildings.baseY[i] += Math.round(lift * 100);
    }
  }
}
