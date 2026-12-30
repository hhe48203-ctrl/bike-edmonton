// @ts-nocheck
import { BuildingFlag, Material, Side, Style } from '../world/schema.ts';
import { randomOf3 } from '../core/random.ts';
import { brighten, mix, surfaceSpec, trimsOf } from './styles/trims.ts';
import { allStylesOf } from './all-styles.ts';
import { shopTop } from './parts.ts';
import { ringsOf5 } from './rings.ts';
import { makeLooks } from './pave.ts';

const faces = {
  light: 0.1,
  warm: 7,
};
const looksTable = {};
const looksTable2 = {};
const byKey = new WeakMap();
export const looksOf = (tile, t) => looksOf4(tile).find((buildings) => buildings.id === t);
const looksOf2 = (sum) =>
  (sum.ring ? -1 : 0) +
  (sum.kind === Side.Street
    ? 1000 + (sum.street ? 40 : 0)
    : sum.kind === Side.Side
      ? 500
      : sum.kind === Side.Open
        ? 400
        : 0) +
  Math.min(sum.length, 400);
const looksOf3 = (edge) => edge === Side.Street || edge === Side.Side || edge === Side.Open;
const looksTable3 = {
  pave: () => 0,
  low: 0,
  high: 0,
};
const byKey2 = new WeakMap();
const byKey3 = new WeakMap();
export function looksOf4(tile) {
  let list = byKey.get(tile);
  if (list) {
    return list;
  }
  byKey.set(tile, (list = []));
  const tile2 = ringsOf5(tile);
  const { buildings } = tile2.data.t;
  const byKey2 = new Map();
  const byKey3 = new Map();
  const byKey4 = new Map();
  for (let i = 0; i < buildings.rows; i++) {
    if (buildings.parent[i]) {
      byKey3.set(buildings.parent[i], (byKey3.get(buildings.parent[i]) ?? 0) + 1);
    } else {
      byKey2.set(buildings.id[i], i);
    }
  }
  for (let i = 0; i < buildings.rows; i++) {
    const parent = buildings.parent[i] || buildings.id[i];
    const override = tile2.override(parent) ?? looksTable;
    const override2 = buildings.parent[i] ? tile2.override(buildings.id[i]) : undefined;
    const notes = override2
      ? {
          ...override,
          ...override2,
          settings: {
            ...override.settings,
            ...override2.settings,
          },
        }
      : override;
    if (buildings.flags[i] & BuildingFlag.HasParts || notes.gone) {
      continue;
    }
    const part = byKey4.get(parent) ?? 0;
    byKey4.set(parent, part + 1);
    const p = looksOf5(tile2, i, byKey2.get(parent) ?? i, parent, part, byKey3.get(parent) ?? 1, notes);
    if (p) {
      list.push(p);
    }
  }
  doLooks(list);
  for (const buildings of list) {
    allStylesOf(buildings.style).plan?.(buildings);
    doLooks3(buildings);
  }
  return list;
}
function doLooks(list) {
  for (let i = 0; i < list.length; i++) {
    const n = list[i];
    if (!(n.parts < 2)) {
      for (const tier of list) {
        if (tier !== n && tier.id === n.id) {
          for (const side of n.sides) {
            for (const side2 of tier.sides) {
              if (
                side.nx * side2.nx + side.nz * side2.nz < 0.999 ||
                Math.abs((side2.a[0] - side.a[0]) * side.nx + (side2.a[1] - side.a[1]) * side.nz) > 0.25
              ) {
                continue;
              }
              const nz = -side.nz * -1;
              const nx = -side.nx;
              const o = (side2.a[0] - side.a[0]) * nz + (side2.a[1] - side.a[1]) * nx;
              const s = (side2.b[0] - side.a[0]) * nz + (side2.b[1] - side.a[1]) * nx;
              if (o > 0.4 || s < side.length - 0.4) {
                continue;
              }
              const c = side2.length - side.length < 0.8;
              const start = tier.base + tier.roof - n.base;
              const u = tier.base + tier.foot - n.base;
              const roof = n.roof;
              if (c && (start < roof - 0.05 || (start < roof + 0.05 && n.part < tier.part))) {
                continue;
              }
              const side3 = side;
              if (!(u > Math.max(side3.start, n.foot) + 0.5)) {
                if (start > side3.start) {
                  side3.start = start;
                  side3.shops = false;
                }
              }
            }
          }
        }
      }
    }
  }
}
function looksOf5(tile, i, whole, parent, part, parts, notes) {
  const { buildings } = tile.data.t;
  const strings = tile.data.strings;
  const fn = (e) => (t) => randomOf3(e + ':' + t);
  const rowId = buildings.row[whole] || parent;
  const random = fn(parts > 1 ? parent * 31 + part : parent);
  const together = fn(rowId);
  const whole0 = fn(parent);
  const base = buildings.baseY[i] / 100;
  const foot = buildings.bottom[i] / 100;
  const year = notes.year ?? (buildings.year[i] || 1905);
  let roof = buildings.top[i] / 100;
  if (notes.height && parts === 1) {
    roof = notes.height;
  }
  if (roof - foot < 0.5) {
    return null;
  }
  const [rings, sides] = listLooks(tile, i, whole, base, foot, parts > 1);
  if (!sides.length) {
    return null;
  }
  let D = Infinity;
  let O = -1 / 0;
  let k = Infinity;
  let A = -1 / 0;
  for (const [e, t] of rings[0]) {
    D = Math.min(D, e);
    O = Math.max(O, e);
    k = Math.min(k, t);
    A = Math.max(A, t);
  }
  const side = sides.reduce((sum, sum2) => (looksOf2(sum2) > looksOf2(sum) ? sum2 : sum));
  side.main = side.seen;
  const style = notes.style ?? Style[buildings.style[i]] ?? 'Unknown';
  const flags = buildings.flags[whole] | buildings.flags[i];
  let mix2 = mix(
    [buildings.wallRGB[i * 3], buildings.wallRGB[i * 3 + 1], buildings.wallRGB[i * 3 + 2]],
    [170, 150, 130],
    0.04,
  );
  const ee = together('wall')();
  const surface = notes.surface ?? trimsOf(buildings.wall[i] || Material.RedBrick, year, ee);
  if (mix2[1] > mix2[0] - 1 && mix2[0] > 150 && /^(brick|stone|stucco|concrete)/.test(surface)) {
    mix2 = [mix2[0], mix2[0] - 3, Math.max(mix2[2], mix2[0] - 16)];
  }
  const whole0_2 = parts > 1 ? whole0('tone') : random('tone');
  const re = 1 + (whole0_2() - 0.5) * faces.light;
  const ie = (whole0_2() - 0.5) * faces.warm;
  const to = notes.tint ? [...notes.tint] : [mix2[0] * re + ie, mix2[1] * re, mix2[2] * re - ie];
  const wear = Math.min(0.75, 0.22 + Math.max(0, 1975 - year) / 400 + whole0_2() * 0.16);
  const wall = surfaceSpec(surface, to, wear);
  const ce = surface.startsWith('brick');
  const F =
    (style === 'Mansion' && surface.startsWith('stone')) ||
    (year > 1904 &&
      (style === 'PrewarFlats' || style === 'PostwarFlats') &&
      (surface.startsWith('stone') || surface === 'brick.buff' || surface === 'brick.white'));
  const roofColour = notes.trim ? [...notes.trim] : mix([188, 178, 158], to, 0.12);
  const de = {
    tile,
    i,
    whole,
    id: parent,
    part,
    parts,
    rowId,
    flags,
    use: buildings.use[whole],
    year,
    name: strings[buildings.name[whole]] ?? '',
    style,
    notes,
    settings: notes.settings ?? looksTable2,
    place: tile.placeAt((D + O) / 2, (k + A) / 2),
    base,
    foot,
    roof,
    roofShape: buildings.roof[i],
    rise: buildings.roofH[i] / 100,
    roofDir: buildings.roofDir[i],
    levels: [],
    crown: 0.6,
    rings,
    sides,
    width: Math.max(O - D, 1),
    depth: Math.max(A - k, 1),
    wall,
    trim: surfaceSpec(notes.trim ? 'stucco' : 'stone.limestone', roofColour, wear),
    frame: {
      surface: 'paint.gloss',
      tint: [40, 38, 36],
      wear: 0.3,
    },
    back: F
      ? surfaceSpec('brick.buff', mix([158, 134, 106], to, 0.25), Math.min(0.85, wear + 0.2))
      : ce && surface !== 'brick.painted'
        ? surfaceSpec('brick.old', mix(brighten(to, 0.92), [128, 84, 68], 0.55), Math.min(0.85, wear + 0.2))
        : surfaceSpec(year < 1940 ? 'brick.old' : 'brick.red', mix([134, 88, 72], to, 0.25), wear + 0.15),
    roofColour: [buildings.roofRGB[i * 3], buildings.roofRGB[i * 3 + 1], buildings.roofRGB[i * 3 + 2]],
    cornice: false,
    fireEscape: notes.fireEscape ?? !!(flags & BuildingFlag.FireEscape),
    waterTank: notes.waterTank ?? !!(flags & BuildingFlag.WaterTank),
    stoop: notes.stoop ?? !!(flags & BuildingFlag.Stoop),
    own: {},
    random,
    together,
    whole0,
  };
  const I = side.seen && foot < 1 ? Math.max(0, side.pave(side.length / 2) - 0.15) : 0;
  const fe = I > 0.5 && roof - I > 4 ? I : 0;
  doLooks2(de, notes.floors ?? buildings.floors[i], (notes.groundFloor ?? buildings.groundH[i] / 100) + fe, 0.6);
  return de;
}
export function doLooks2(prev, count, groundFloor, high, i = 2.55, a = 5.2) {
  const roof = prev.roof - high;
  let floors = Math.max(1, count);
  let groundFloor2 = Math.min(groundFloor || 3.6, roof);
  if (roof - groundFloor2 < i * 0.8) {
    floors = 1;
    groundFloor2 = roof;
  } else {
    floors = Math.max(2, floors);
    let e = (roof - groundFloor2) / (floors - 1);
    if (e < i) {
      groundFloor2 = Math.max(3, groundFloor2 - (i - e) * (floors - 1));
      e = (roof - groundFloor2) / (floors - 1);
    }
    if (e < i || e > a) {
      floors = 1 + Math.max(1, Math.round((roof - groundFloor2) / (e < i ? i + 0.25 : Math.min(a, 3.6))));
    }
  }
  prev.crown = high;
  prev.levels = [0];
  for (let i = 1; i <= floors; i++) {
    prev.levels.push(floors === 1 ? roof : groundFloor2 + ((roof - groundFloor2) * (i - 1)) / (floors - 1));
  }
}
function doLooks3(buildings) {
  if (buildings.far) {
    return;
  }
  const tint = buildings.wall.tint ?? [255, 255, 255];
  const n = 1 - 0.62 * (buildings.own.glazed ?? 0.22);
  buildings.far = {
    ...buildings.wall,
    tint: [tint[0] * n, tint[1] * n, tint[2] * n],
  };
}
function listLooks(tile, t, whole, base, foot, a) {
  const { buildings, rings, ringPoints } = tile.data.t;
  const strings = tile.data.strings;
  const list = [];
  const list2 = [];
  const fn = (e) => [ringPoints.xz[e * 2] / 100, ringPoints.xz[e * 2 + 1] / 100];
  const point = rings.point[buildings.ring[whole]];
  const point2 = rings.point[buildings.ring[whole] + 1];
  for (let ring = buildings.ring[t]; ring < buildings.ring[t + 1]; ring++) {
    const point3 = rings.point[ring];
    const point4 = rings.point[ring + 1];
    const list3 = [];
    const list4 = [];
    for (let point5 = point3; point5 < point4; point5++) {
      const point6 = fn(point5);
      const point7 = fn(point5 + 1 < point4 ? point5 + 1 : point3);
      const edge = ringPoints.edge[point5];
      if (Math.hypot(point7[0] - point6[0], point7[1] - point6[1]) < 0.02) {
        continue;
      }
      let shops = 0;
      if (foot < 1 && looksOf3(edge) && ring === buildings.ring[t]) {
        const point4 = a ? looksOf9(fn, point, point2, point6, point7) : point5 - point3;
        if (point4 >= 0) {
          shops = shopTop(tile, buildings.id[whole], point4);
        }
      }
      const S = a && foot < 1 && ringPoints.hidden[point5] > 8 && looksOf8(tile, whole, point6, point7);
      list3.push(point6);
      list4.push({
        kind: S && !looksOf3(edge) ? Side.Open : edge,
        hidden:
          S || (ringPoints.hidden[point5] > 8 && looksOf6(tile, point6, point7)) ? 0 : ringPoints.hidden[point5] / 10,
        setback: ringPoints.setback[point5] === 255 ? 99 : ringPoints.setback[point5] / 10,
        street: strings[ringPoints.street[point5]] ?? '',
        houseNo: ringPoints.houseNo[point5],
        shops,
      });
    }
    doLooks4(list3, list4);
    const count = list3.length;
    const count2 = list2.length;
    if (!(count < 3)) {
      for (let i = 0; i < count; i++) {
        const a = list3[i];
        const b = list3[(i + 1) % count];
        const side = list4[i];
        const s = b[0] - a[0];
        const c = b[1] - a[1];
        const distance = Math.hypot(s, c);
        const nx = -c / distance;
        const nz = s / distance;
        const seen = looksOf3(side.kind);
        const { pave, low, high } =
          seen && foot < 1 ? makeLooks(tile, a, s / distance, c / distance, distance, nx, nz, base) : looksTable3;
        const hidden = side.hidden > 0.8 ? side.hidden - 0.25 : -1 / 0;
        const shops = side.shops > 0 && hidden < side.shops;
        list2.push({
          ring: list.length,
          index: i,
          kind: side.kind,
          seen,
          main: false,
          a,
          b,
          length: distance,
          yaw: Math.atan2(c, s),
          nx,
          nz,
          hidden: side.hidden,
          street: side.street,
          houseNo: side.houseNo,
          setback: side.setback,
          left: null,
          right: null,
          pave,
          low,
          high,
          start: Math.max(hidden, shops ? side.shops : foot >= 1 ? foot : low - 0.3),
          shops,
        });
      }
      for (let i = 0; i < count; i++) {
        const side = list2[count2 + i];
        const side2 = list2[count2 + ((i + 1) % count)];
        const r = side.nx * side2.nz - side.nz * side2.nx;
        const turn = Math.abs(r) < 0.12 && side.nx * side2.nx + side.nz * side2.nz > 0 ? 0 : r < 0 ? 1 : -1;
        side.right = {
          turn,
          side: side2,
        };
        side2.left = {
          turn,
          side,
        };
      }
      list.push(list3);
    }
  }
  return [list, list2];
}
function looksOf6(tile, t, n) {
  let list = byKey2.get(tile);
  if (!list) {
    byKey2.set(tile, (list = []));
    const { buildings, rings, ringPoints } = tile.data.t;
    for (let i = 0; i < buildings.rows; i++) {
      if (!buildings.parent[i] && tile.override(buildings.id[i])?.gone) {
        list.push(
          Array.from(
            {
              length: rings.point[buildings.ring[i] + 1] - rings.point[buildings.ring[i]],
            },
            (_, index) => {
              const o = rings.point[buildings.ring[i]] + index;
              return [ringPoints.xz[o * 2] / 100, ringPoints.xz[o * 2 + 1] / 100];
            },
          ),
        );
      }
    }
  }
  return list.some((bay) => looksOf7(bay, t, n));
}
function looksOf7(bay, point, point2, r = 0.5) {
  const i = point2[0] - point[0];
  const a = point2[1] - point[1];
  const distance = Math.hypot(i, a);
  const s = point[0] + i * r - (a / distance) * 0.5;
  const c = point[1] + a * r + (i / distance) * 0.5;
  let l = false;
  for (let t = 0, count = bay.length - 1; t < bay.length; count = t++) {
    if (
      bay[t][1] > c != bay[count][1] > c &&
      s < ((bay[count][0] - bay[t][0]) * (c - bay[t][1])) / (bay[count][1] - bay[t][1]) + bay[t][0]
    ) {
      l = !l;
    }
  }
  return l;
}
function looksOf8(tile, whole, point, point2) {
  const { buildings, rings, ringPoints } = tile.data.t;
  let table = byKey3.get(tile);
  if (!table) {
    byKey3.set(tile, (table = new Map()));
  }
  let c = table.get(whole);
  if (!c) {
    table.set(
      whole,
      (c = {
        bays: [],
        grounded: [],
      }),
    );
    for (let i = 0; i < buildings.rows; i++) {
      if (buildings.parent[i] === buildings.id[whole]) {
        (buildings.bottom[i] > 250 ? c.bays : c.grounded).push(
          Array.from(
            {
              length: rings.point[buildings.ring[i] + 1] - rings.point[buildings.ring[i]],
            },
            (_, index) => {
              const r = rings.point[buildings.ring[i]] + index;
              return [ringPoints.xz[r * 2] / 100, ringPoints.xz[r * 2 + 1] / 100];
            },
          ),
        );
      }
    }
  }
  const l = Math.max(1, Math.round(Math.hypot(point2[0] - point[0], point2[1] - point[1]) / 0.9));
  let u = 0;
  let d = 0;
  for (let i = 0; i < l; i++) {
    const t = (i + 0.5) / l;
    if (c.grounded.some((bay) => looksOf7(bay, point, point2, t))) {
      u++;
    } else if (c.bays.some((bay) => looksOf7(bay, point, point2, t))) {
      return true;
    } else {
      d++;
    }
  }
  return u > 0 && d > 0;
}
function looksOf9(fn, point, point2, point3, point4) {
  const a = (point3[0] + point4[0]) / 2;
  const o = (point3[1] + point4[1]) / 2;
  for (let point5 = point; point5 < point2; point5++) {
    const point6 = fn(point5);
    const point7 = fn(point5 + 1 < point2 ? point5 + 1 : point);
    const u = point7[0] - point6[0];
    const d = point7[1] - point6[1];
    const distance = Math.hypot(u, d);
    if (distance < 0.02) {
      continue;
    }
    const p = ((a - point6[0]) * u + (o - point6[1]) * d) / distance;
    if (
      Math.abs((a - point6[0]) * d - (o - point6[1]) * u) / distance < 0.4 &&
      p > 0 &&
      p < distance &&
      ((point4[0] - point3[0]) * u + (point4[1] - point3[1]) * d) / distance >
        0.97 * Math.hypot(point4[0] - point3[0], point4[1] - point3[1])
    ) {
      return point5 - point;
    }
  }
  return -1;
}
function doLooks4(list, t) {
  for (let n = 0; n < list.length && list.length > 3;) {
    const count = list.length;
    const i = (n + count - 1) % count;
    const point = list[i];
    const point2 = list[n];
    const point3 = list[(n + 1) % count];
    const side = t[i];
    const side2 = t[n];
    const u = point3[0] - point[0];
    const d = point3[1] - point[1];
    const distance = Math.hypot(u, d) || 1;
    const p = Math.abs((point2[0] - point[0]) * d - (point2[1] - point[1]) * u) / distance;
    const m = (point2[0] - point[0]) * (point3[0] - point2[0]) + (point2[1] - point[1]) * (point3[1] - point2[1]) > 0;
    const h =
      side.kind === side2.kind &&
      Math.abs(side.shops - side2.shops) < 0.01 &&
      Math.abs(side.hidden - side2.hidden) < 0.6;
    if (m && p < 0.06 && h) {
      if (!side.street) {
        side.street = side2.street;
        side.houseNo = side2.houseNo;
      }
      side.setback = Math.min(side.setback, side2.setback);
      if (n === 0) {
        t[0] = side;
        t.splice(i, 1);
        list.splice(0, 1);
        t.push(t.shift());
      } else {
        list.splice(n, 1);
        t.splice(n, 1);
      }
    } else {
      n++;
    }
  }
}
