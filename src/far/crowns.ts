// @ts-nocheck
import { earcutOf } from '../core/earcut.ts';
import { Grower } from '../core/grower.ts';
import { Material, RoofShape, Style } from '../world/schema.ts';
import { ringsOf4 } from '../buildings/rings.ts';
import { makeLook } from '../buildings/curtain-looks.ts';
import { bays, wallListsList } from './wall-lists.ts';
import { numbersOf, stand } from './numbers.ts';

const crownsTable = {
  [Style.CastIron]: [1.9, 0.68, 0.74],
  [Style.Loft]: [2.5, 0.66, 0.64],
  [Style.Tenement]: [1.9, 0.46, 0.56],
  [Style.Rowhouse]: [2.1, 0.46, 0.56],
  [Style.Brownstone]: [2.1, 0.46, 0.6],
  [Style.PrewarFlats]: [2.3, 0.48, 0.52],
  [Style.PostwarFlats]: [3.1, 0.62, 0.46],
  [Style.PrewarOffice]: [2.1, 0.5, 0.6],
  [Style.MidcenturyOffice]: [1.7, 0.8, 0.56],
  [Style.GlassTower]: [1.5, 0.94, 0.9],
  [Style.Civic]: [3.4, 0.4, 0.56],
  [Style.Church]: [4.6, 0.22, 0.5],
  [Style.Warehouse]: [4, 0.5, 0.4],
  [Style.Modern]: [2.4, 0.76, 0.72],
  [Style.Infill]: [2.4, 0.56, 0.58],
  [Style.Projects]: [3, 0.44, 0.42],
  [Style.Mansion]: [2.6, 0.42, 0.56],
  [Style.House]: [3.2, 0.36, 0.42],
  [Style.Works]: [40, 0, 0],
};
const crownsList = [2.3, 0.48, 0.52];
const crownsOf = (seed, t) => (seed * t) % 1;
const crownsOf2 = (e) => (Math.imul(e ^ (e >>> 15), 739982445) >>> 0) / 4294967296;
const promise = new Set([Style.GlassTower, Style.MidcenturyOffice, Style.Modern]);
const listCrowns = (glass) => {
  const t = 0.3 * glass[0] + 0.59 * glass[1] + 0.11 * glass[2];
  return [t + (glass[0] - t) * 0.7, t + (glass[1] - t) * 0.7, t + (glass[2] - t) * 0.7];
};
const ringOf = (xz, point, point2) =>
  Array.from(
    {
      length: point2 - point,
    },
    (_, index) => [xz[(point + index) * 2] / 100, xz[(point + index) * 2 + 1] / 100],
  );
const crownsList2 = [];
const listCrowns2 = (e, cos) => e.ring.map(([n, r]) => [e.x + (n - e.x) * cos, e.z + (r - e.z) * cos]);
const crownsList3 = [104, 106, 108];
const wall = [92, 74, 60];
const crownsNumber = 42;
export const crownsOf3 = (x) => Math.floor(x / 128);
function listCrowns3(style, wall, floor, top, seed) {
  const [s, c, l] = crownsTable[wall === Material.Glass ? Style.GlassTower : style] ?? crownsList;
  const u = floor > 0 ? Math.min(5.6, Math.max(2.7, top / floor)) : 3.4 + crownsOf(seed, 31) * 0.4;
  return [s * (0.9 + crownsOf(seed, 17) * 0.3), u, c, l];
}
function listCrowns4(e, t, n) {
  const r = 0.3 * e + 0.59 * t + 0.11 * n;
  const i = (0.87 * Math.min(186, Math.max(46, r))) / Math.max(1, r);
  return [e, t, n].map((e) => i * (r + (e - r) * 0.58));
}
function coverOf(roofRGB, roofRGB2, roofRGB3) {
  const r = roofRGB * 0.3 + roofRGB2 * 0.59 + roofRGB3 * 0.11;
  const i = Math.max(34, Math.min(232, r + (r - 122) * 0.28)) / Math.max(1, r);
  const fn = (e) => (e + (r - e) * 0.35) * i;
  return [Math.min(240, fn(roofRGB) * 1.035), Math.min(236, fn(roofRGB2)), Math.min(230, fn(roofRGB3) * 0.96)];
}
export function doCrowns(t, fn, i, a, changed) {
  const blocks = t.blocks;
  const xz = t.blockPoints.xz;
  const byKey = new Map();
  const byKey2 = new Map();
  for (let i = 0; i < blocks.rows; i++) {
    const t = blocks.id[i];
    if (t) {
      byKey.set(t, Math.max(byKey.get(t) ?? 0, blocks.top[i] / 100));
      byKey2.set(t, (byKey2.get(t) ?? 0) + 1);
    }
  }
  const blocks2 = blocks;
  for (let i2 = 0; i2 < blocks.rows; i2++) {
    const id = blocks.id[i2];
    const notes = i?.notes(id);
    if (notes?.gone) {
      continue;
    }
    const ring = crownsOf4(xz, blocks.point[i2], blocks.point[i2 + 1], i ? 0.25 : 0.7);
    if (ring.length < 3) {
      continue;
    }
    let x = 0;
    let z = 0;
    let wide = Infinity;
    for (const point of ring) {
      x += point[0] / ring.length;
      z += point[1] / ring.length;
    }
    for (const point of ring) {
      wide = Math.min(wide, Math.hypot(point[0] - x, point[1] - z));
    }
    const street = fn(x, z);
    const E = blocks.base[i2] / 100;
    const seed = crownsOf2(id || i2 * 7 + a);
    const style = blocks.style[i2];
    const wall = blocks.wall[i2];
    const top = notes?.height && E < street + 3 ? Math.max(E + 2, street + notes.height) : blocks.top[i2] / 100;
    const top2 = top - Math.min(street, E);
    const tile = blocks.tile[i2];
    const tile2 = Math.floor(tile / 65536);
    const P = tile - tile2 * 65536 - 32768;
    const wallRGB = [blocks.wallRGB[i2 * 3], blocks.wallRGB[i2 * 3 + 1], blocks.wallRGB[i2 * 3 + 2]];
    const glassy = wall === Material.Glass || style === Style.GlassTower;
    let bays = listCrowns3(style, wall, blocks.floors[i2], top2, seed);
    let wall2 = listCrowns4(...wallRGB);
    let pane = wallListsList;
    if (promise.has(style) || (glassy && top2 > 20)) {
      const look = makeLook({
        id: id || i2 * 7 + a,
        style: glassy ? Style.GlassTower : style,
        wall,
        wallRGB,
        known: blocks2.known?.[i2] ?? 0,
        year: blocks.year[i2],
        use: blocks2.use?.[i2] ?? 0,
        height: (byKey.get(id) ?? top) - street,
      });
      const { far, skin } = look;
      const o = far.share ** (far.upright > 0.3 ? 0.3 : far.upright < -0.3 ? 0.8 : 0.55);
      wall2 = listCrowns4(...far.wall);
      pane = [...listCrowns(far.glass), far.upright];
      bays = [skin.bay, blocks.floors[i2] > 3 ? bays[1] : look.storey, Math.min(0.98, far.share / o), o];
    }
    const front = {
      id,
      stand: i ? numbersOf(P, tile2) : stand,
      ring,
      x,
      z,
      wide,
      street,
      base: E < street + 2.5 ? Math.min(E, street) - 2.5 : E,
      top,
      crown: blocks.roofH[i2] / 100,
      roof: blocks.roof[i2],
      wall: wall2,
      pane,
      cover: coverOf(blocks.roofRGB[i2 * 3], blocks.roofRGB[i2 * 3 + 1], blocks.roofRGB[i2 * 3 + 2]),
      bays,
      kind: style,
      glassy,
      seed,
    };
    const list =
      i && byKey2.get(id) === 1 && !notes?.height && notes?.settings?.steps !== false
        ? ringsOf4({
            id,
            style,
            year: notes?.year ?? blocks.year[i2],
            height: top - E,
            floors: blocks.floors[i2],
            ground: 5,
            ring: ringOf(xz, blocks.point[i2], blocks.point[i2 + 1]),
          })
        : null;
    if (list) {
      list.forEach((e, index) =>
        changed.push({
          ...front,
          ring: e.ring,
          wide: index ? Math.min(...e.ring.map((point) => Math.hypot(point[0] - x, point[1] - z))) : wide,
          base: index ? E + e.from : front.base,
          top: E + e.to,
          crown: index === list.length - 1 ? front.crown : 0,
          inner: index < list.length - 1,
        }),
      );
    } else {
      changed.push(front);
    }
  }
}
function crownsOf4(xz, point, point2, r) {
  const ring = ringOf(xz, point, point2);
  for (let e = true; e && ring.length > 4;) {
    e = false;
    for (let i = 0; i < ring.length && ring.length > 4; i++) {
      const ring2 = ring[(i + ring.length - 1) % ring.length];
      const ring3 = ring[i];
      const ring4 = ring[(i + 1) % ring.length];
      const s = ring4[0] - ring2[0];
      const c = ring4[1] - ring2[1];
      const distance = Math.hypot(s, c);
      if (
        (distance < 0.01
          ? Math.hypot(ring3[0] - ring2[0], ring3[1] - ring2[1])
          : Math.abs(s * (ring3[1] - ring2[1]) - c * (ring3[0] - ring2[0])) / distance) < r
      ) {
        ring.splice(i, 1);
        e = true;
      }
    }
  }
  return ring;
}
const FRONT = 28;
/** The buildings between being read and being drawn (which empties the list), as numbers: as objects, a city of them fills a phone's worker. */
export class Fronts {
  length = 0;
  points = 0;
  numbers = new Grower(Float64Array);
  rings = new Grower(Float64Array);
  starts = new Grower(Uint32Array);
  push(...fronts) {
    for (const t of fronts) {
      this.length++;
      this.starts.push(this.points);
      this.points += t.ring.length;
      for (const point of t.ring) {
        this.rings.push(point[0], point[1]);
      }
      this.numbers.push(t.id, t.stand, t.x, t.z, t.wide, t.street, t.base, t.top, t.crown, t.roof, t.kind, t.seed);
      this.numbers.push(t.glassy ? 1 : 0, t.inner ? 1 : 0, ...t.wall, ...t.pane, ...t.cover, ...t.bays);
    }
  }
  clear() {
    this.length = this.points = 0;
    this.numbers = this.rings = this.starts = null;
  }
  height(i) {
    const { numbers } = this;
    const at = i * FRONT;
    return numbers.at(at + 7) + numbers.at(at + 8) - numbers.at(at + 5);
  }
  get(i) {
    const n = (field) => this.numbers.at(i * FRONT + field);
    const from = this.starts.at(i);
    const to = i + 1 < this.length ? this.starts.at(i + 1) : this.points;
    const ring = [];
    for (let point = from; point < to; point++) {
      ring.push([this.rings.at(point * 2), this.rings.at(point * 2 + 1)]);
    }
    return {
      id: n(0),
      stand: n(1),
      ring,
      x: n(2),
      z: n(3),
      wide: n(4),
      street: n(5),
      base: n(6),
      top: n(7),
      crown: n(8),
      roof: n(9),
      kind: n(10),
      seed: n(11),
      glassy: n(12) === 1,
      inner: n(13) === 1,
      wall: [n(14), n(15), n(16)],
      pane: [n(17), n(18), n(19), n(20)],
      cover: [n(21), n(22), n(23)],
      bays: [n(24), n(25), n(26), n(27)],
    };
  }
}
function makeCrowns(changed) {
  const t = changed.points;
  const n = 1 << Math.ceil(Math.log2(t * 2 + 16));
  const list = new Int32Array(n);
  const list2 = new Float64Array(t + 1);
  const list3 = new Float64Array(t + 1);
  const list4 = new Float32Array(t + 1);
  const fn = (point) => (Math.round(point[0] * 5) + 262144) * 524288 + Math.round(point[1] * 5) + 262144;
  const fn2 = (e, t) => {
    let o = (Math.imul(e % 4294967291, 2654435761) ^ Math.imul(t % 4294967291, 2246822507)) >>> 0;
    o = (o ^ (o >>> 15)) & (n - 1);
    while (list[o] && (list2[list[o]] !== e || list3[list[o]] !== t)) {
      o = (o + 1) & (n - 1);
    }
    return o;
  };
  let l = 0;
  for (let i = 0; i < changed.length; i++) {
    const t = changed.get(i);
    if (t.base > t.street + 1) {
      continue;
    }
    let e = fn(t.ring[t.ring.length - 1]);
    for (const n of t.ring) {
      const u = fn(n);
      const d = fn2(e, u);
      if (list[d]) {
        if (list4[list[d]] < t.top) {
          list4[list[d]] = t.top;
        }
      } else {
        list[d] = ++l;
        list2[l] = e;
        list3[l] = u;
        list4[l] = t.top;
      }
      e = u;
    }
  }
  return (e, t) => {
    const n = list[fn2(fn(t), fn(e))];
    return n ? list4[n] : -1000;
  };
}
export function doCrowns2(changed, square) {
  const n = makeCrowns(changed);
  const fn = (front) => front.top + front.crown - front.street;
  const heights = Float64Array.from({ length: changed.length }, (_, i) => changed.height(i));
  const order = Uint32Array.from(heights, (_, i) => i).sort((i, j) => heights[j] - heights[i] || i - j);
  for (const i of order) {
    const a = changed.get(i);
    const square2 = square(a.x, a.z);
    square2.block(fn(a), a.top + a.crown);
    square2.stand = a.stand;
    square2.street = a.street;
    square2.seed = a.seed;
    const top = a.roof === RoofShape.Skillion || a.roof === RoofShape.Round ? a.top + a.crown / 2 : a.top;
    doCrowns3(square2, a.ring, a.base, top, a.wall, a.bays, n, a.pane);
    drawCrowns(square2, a, top);
  }
  changed.clear();
}
function doCrowns3(pen, ring, base, top, wall, bays, o, pane = wallListsList) {
  for (let i = 0; i < ring.length; i++) {
    const ring2 = ring[i];
    const ring3 = ring[(i + 1) % ring.length];
    const base2 = Math.max(base, o?.(ring2, ring3) ?? base);
    if (base2 < top - 0.3) {
      pen.wall(ring2[0], ring2[1], ring3[0], ring3[1], base2, top, wall, bays, pane);
    }
  }
}
export function doCrowns4(pen, ring, y, u, cover) {
  crownsList2.length = 0;
  for (const point of ring) {
    crownsList2.push(point[0], point[1]);
  }
  const vertex = pen.vertex(ring[0][0], y, ring[0][1], 0, 1, 0, u, cover);
  for (let i = 1; i < ring.length; i++) {
    pen.vertex(ring[i][0], y, ring[i][1], 0, 1, 0, u, cover);
  }
  const list = earcutOf(crownsList2);
  for (let i = 0; i < list.length; i += 3) {
    const n = list[i];
    const r = list[i + 1];
    const i2 = list[i + 2];
    if (
      (crownsList2[r * 2] - crownsList2[n * 2]) * (crownsList2[i2 * 2 + 1] - crownsList2[n * 2 + 1]) -
        (crownsList2[r * 2 + 1] - crownsList2[n * 2 + 1]) * (crownsList2[i2 * 2] - crownsList2[n * 2]) <
      0
    ) {
      pen.triangle(vertex + n, vertex + r, vertex + i2);
    } else {
      pen.triangle(vertex + n, vertex + i2, vertex + r);
    }
  }
}
function doCrowns5(pen, ring, list, base, y, cover) {
  for (let i = 0; i < ring.length; i++) {
    const s = (i + 1) % ring.length;
    const ring2 = ring[i];
    const ring3 = ring[s];
    const point = list[s];
    const point2 = list[i];
    const f = ring3[0] - ring2[0];
    const p = ring3[1] - ring2[1];
    const distance = Math.hypot(f, p) || 1;
    const h = ((ring2[0] - point2[0]) * -p + (ring2[1] - point2[1]) * f) / distance;
    const y2 = y - base;
    const distance2 = Math.hypot(h, y2) || 1;
    const nx = (-p / distance) * (y2 / distance2);
    const ny = h / distance2;
    const nz = (f / distance) * (y2 / distance2);
    const vertex = pen.vertex(ring2[0], base, ring2[1], nx, ny, nz, 0, cover);
    const vertex2 = pen.vertex(ring3[0], base, ring3[1], nx, ny, nz, 0, cover);
    const vertex3 = pen.vertex(point[0], y, point[1], nx, ny, nz, 0, cover);
    const vertex4 = pen.vertex(point2[0], y, point2[1], nx, ny, nz, 0, cover);
    pen.triangle(vertex, vertex2, vertex3);
    pen.triangle(vertex, vertex3, vertex4);
  }
}
function drawCrowns(out, t, base) {
  const { crown } = t;
  const u = base - t.street < crownsNumber ? (t.stand === stand ? 1 : 0.5) : 0;
  const cover = t.cover;
  if (crown > 0.5) {
    switch (t.roof) {
      case RoofShape.Pyramid:
        doCrowns5(out, t.ring, listCrowns2(t, 0.02), base, base + crown, cover);
        return;
      case RoofShape.Hipped:
      case RoofShape.Gabled:
        doCrowns5(out, t.ring, listCrowns6(t), base, base + crown, cover);
        return;
      case RoofShape.Mansard:
        doCrowns5(out, t.ring, listCrowns2(t, 0.8), base, base + crown, cover);
        doCrowns4(out, listCrowns2(t, 0.8), base + crown, u, cover);
        return;
      case RoofShape.Dome: {
        let ring = t.ring;
        let base2 = base;
        for (let i = 1; i <= 4; i++) {
          const c = (i / 4) * (Math.PI / 2);
          const l = listCrowns2(t, Math.max(0.03, Math.cos(c)));
          const base3 = base + crown * Math.sin(c);
          doCrowns5(out, ring, l, base2, base3, cover);
          ring = l;
          base2 = base3;
        }
        return;
      }
    }
  }
  doCrowns4(out, t.ring, base, u, cover);
  const base2 = base - t.street;
  if (base2 < (t.stand === stand ? 26 : 14) || t.wide < 4.5 || t.inner || t.kind === Style.Works) {
    return;
  }
  const wide = Math.min(t.wide * 0.55, base2 > 60 ? 12 : 4.2);
  const l = base2 > 60 ? 4 + 4 * crownsOf(t.seed, 13) : 2.8 + crownsOf(t.seed, 13);
  const ring = t.ring[Math.floor(crownsOf(t.seed, 7) * t.ring.length)];
  const d = base2 > 60 ? 0 : 0.35;
  const x = t.x + (ring[0] - t.x) * d;
  const z = t.z + (ring[1] - t.z) * d;
  const wall2 = t.glassy || base2 > 90 ? crownsList3 : t.wall;
  const ring2 = listCrowns5(t.ring, x, z, wide, wide * (0.6 + 0.4 * crownsOf(t.seed, 19)));
  doCrowns3(out, ring2, base, base + l, wall2, bays);
  doCrowns4(out, ring2, base + l, 0, cover);
}
function listCrowns5(ring, x, z, wide, i) {
  let distance = 0;
  let o = 1;
  let s = 0;
  for (let i = 0; i < ring.length; i++) {
    const ring2 = ring[i];
    const ring3 = ring[(i + 1) % ring.length];
    const distance2 = Math.hypot(ring3[0] - ring2[0], ring3[1] - ring2[1]);
    if (distance2 > distance) {
      distance = distance2;
      o = (ring3[0] - ring2[0]) / distance2;
      s = (ring3[1] - ring2[1]) / distance2;
    }
  }
  const c = s;
  const l = -o;
  return [
    [-wide, -i],
    [wide, -i],
    [wide, i],
    [-wide, i],
  ].map(([e, r]) => [x + o * e + c * r, z + s * e + l * r]);
}
function listCrowns6(e) {
  const point = listCrowns5(e.ring, 0, 0, 1, 0);
  const n = point[1][0];
  const r = point[1][1];
  let a = Infinity;
  let o = -1 / 0;
  let s = Infinity;
  let c = -1 / 0;
  for (const [t, i] of e.ring) {
    const l = (t - e.x) * n + (i - e.z) * r;
    const u = (t - e.x) * r - (i - e.z) * n;
    a = Math.min(a, l);
    o = Math.max(o, l);
    s = Math.min(s, u);
    c = Math.max(c, u);
  }
  const l = (s + c) / 2;
  const u = e.roof === RoofShape.Gabled ? 0.98 : Math.max(0.05, 1 - (c - s) / (o - a || 1));
  const d = (a + o) / 2;
  return e.ring.map(([t, i]) => {
    const a = d + ((t - e.x) * n + (i - e.z) * r - d) * u;
    return [e.x + n * a + r * l, e.z + r * a - n * l];
  });
}
