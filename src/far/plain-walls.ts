// @ts-nocheck
import { byBearing } from '../core/cull/bearings.ts';
import { letGo } from '../core/let-go.ts';
import { isPhone } from '../core/quality.ts';
import {
  index,
  numbersList,
  numbersNumber2,
  numbersNumber3,
  numbersNumber4,
  numbersTable,
  numbersValue3,
  numbersValue4,
  numbersValue5,
  stand,
  sight,
} from './numbers.ts';

const { w, h, step, x, z } = numbersTable;
const plainWallsNumber = 720;
const plainWallsNumber2 = 10000;
const plainWallsNumber3 = 2;
const plainWallsNumber4 = 9;
const plainWallsList = [];
for (let i = 12; i < 11500; i += i < 400 ? 5 : i < 1600 ? 10 : 20) {
  plainWallsList.push(i);
}
const plainWallsArray = new Float32Array(sight.w * sight.h);
const doPlainWalls = (paint, rise, n, r) => {
  for (let i = 0; i < 4; i++) {
    rise[r + i] = paint[n + i];
  }
};
const plainWallsNumber5 = 1150;
function doPlainWalls2(list, t, stand, r) {
  plainWallsArray.fill(plainWallsNumber2);
  for (let i = 0; i < 5; i++) {
    const a = t + (i === 1 ? plainWallsNumber4 : i === 2 ? -9 : 0);
    const o = r + (i === 3 ? plainWallsNumber4 : i === 4 ? -9 : 0);
    const s = Math.floor((a - x) / step);
    const c = Math.floor((o - z) / step);
    const l = s >= 0 && c >= 0 && s < w && c < h && list[c * w + s] * numbersValue3 > stand + 1;
    for (let i2 = 0; i2 < plainWallsNumber; i2++) {
      const r = ((i2 + i / 5) / plainWallsNumber) * 2 * Math.PI;
      const cos = Math.cos(r);
      const sin = Math.sin(r);
      let u = -1;
      let d = l;
      for (let i = 0; i < plainWallsList.length; i++) {
        const r = plainWallsList[i];
        const i2 = a + cos * r;
        const l = o + sin * r;
        const f = Math.floor(i2 / 128) - sight.tx;
        const p = Math.floor(l / 128) - sight.tz;
        if (f < 0 || p < 0 || f >= sight.w || p >= sight.h) {
          break;
        }
        const h2 = p * sight.w + f;
        const stand2 = stand + u * r;
        if (stand2 < plainWallsArray[h2]) {
          plainWallsArray[h2] = stand2;
        }
        const _ = Math.floor((i2 - x) / step);
        const v = Math.floor((l - z) / step);
        if (_ < 0 || v < 0 || _ >= w || v >= h) {
          continue;
        }
        const y = list[v * w + _] * numbersValue3;
        const x2 = (y - plainWallsNumber3 - stand) / r;
        if (d) {
          if (y > stand + 1) {
            continue;
          }
          d = false;
        }
        if (x2 > u) {
          u = x2;
        }
      }
    }
  }
}
function plainWallsOf(e, t) {
  const n = Math.floor(e / 128) - sight.tx;
  const r = Math.floor(t / 128) - sight.tz;
  return n < 0 || r < 0 || n >= sight.w || r >= sight.h ? plainWallsNumber2 : plainWallsArray[r * sight.w + n];
}
export function makePlainWalls(e, t, n, r, stand2, o, s, ahead) {
  doPlainWalls2(e, r, stand2, o);
  const list = [];
  const list2 = [];
  let u = 0;
  let d = 0;
  for (const { x, z, walls, faces } of t) {
    const list3 = [];
    const list4 = [];
    for (let i = 0; i < walls.ends.length; i += 4) {
      const a = walls.ends[i] * numbersNumber2 + x;
      const c = walls.ends[i + 1] * numbersNumber2 + z;
      const l = walls.ends[i + 2] * numbersNumber2 + x;
      const u = walls.ends[i + 3] * numbersNumber2 + z;
      const d = r - (a + l) / 2;
      const p = o - (c + u) / 2;
      if (-(u - c) * d + (l - a) * p < -13.5 * (Math.abs(l - a) + Math.abs(u - c))) {
        continue;
      }
      const m = Math.sqrt(d * d + p * p);
      const h = walls.rise[i + 1] * numbersNumber2 + numbersNumber4;
      if (!(
        (m < s && walls.rise[i + 3] !== stand) ||
        h - walls.rise[i + 2] * 0.1 - -100 < m * 0.0022 ||
        h < Math.min(plainWallsOf(a, c), plainWallsOf(l, u))
      )) {
        list3.push(i);
      }
    }
    for (let i = 0; i < faces.index.length; i += 3) {
      const c = faces.index[i] * 4;
      const l = faces.index[i + 1] * 4;
      const u = faces.index[i + 2] * 4;
      const place = faces.place;
      const f = Math.max(place[c + 1], place[l + 1], place[u + 1]) * numbersNumber2;
      const h = place[c] * numbersNumber2 + x;
      const g = place[c + 2] * numbersNumber2 + z;
      const _ = r - h;
      const v = o - g;
      const y = faces.which ? faces.which[c / 4] * 4 : c;
      if (faces.facing[y + 1] > 120 && f > stand2 + 3) {
        continue;
      }
      const b = Math.sqrt(_ * _ + v * v);
      if (!(
        (b < s && place[c + 3] !== stand) ||
        f < b * 0.0022 ||
        f < plainWallsOf(h, g) ||
        (isPhone() && faces.facing[y] * _ + faces.facing[y + 2] * v + faces.facing[y + 1] * (stand2 - f) < -38.1 * b)
      )) {
        list4.push(i);
      }
    }
    list.push(list3);
    list2.push(list4);
    u += list3.length;
    d += list4.length * 3;
  }
  const fn = (e) => {
    const list = [];
    const position = n.position;
    const fn = (e, n, a) => {
      const c = e * 4;
      const l = n * 4;
      const u = a * 4;
      const d = ((position[c] + position[l] + position[u]) / 3) * numbersValue4;
      const f = ((position[c + 2] + position[l + 2] + position[u + 2]) / 3) * numbersValue4;
      if (
        (Math.abs(position[c] - position[l]) + Math.abs(position[c] - position[u])) * numbersValue4 > 200 ||
        ((position[c + 3] === stand || Math.hypot(d - r, f - o) > s) &&
          Math.max(position[c + 1], position[l + 1], position[u + 1]) * numbersValue5 + 1.5 >= plainWallsOf(d, f))
      ) {
        list.push(e, n, a);
      }
    };
    if ('wide' in e) {
      for (let i = 0; i < e.first.length; i++) {
        const first = e.first[i];
        const first2 = first + e.wide[i];
        fn(first, first2, first + 1);
        fn(first + 1, first2, first2 + 1);
      }
    } else {
      for (let i = 0; i < e.length; i += 3) {
        fn(e[i], e[i + 1], e[i + 2]);
      }
    }
    return byBearing(
      Uint32Array.from(list),
      (corner, out) => {
        out[0] = position[corner * 4] * numbersValue4;
        out[1] = position[corner * 4 + 2] * numbersValue4;
      },
      r,
      o,
      ahead,
    );
  };
  return {
    eye: [r, stand2, o],
    ...makePlainWalls3(t, list, list2, u, d),
    dry: fn(n.dry),
    coast: fn(n.coast),
  };
}
export function makePlainWalls2(e, t, n) {
  const list = [];
  const list2 = [];
  let a = 0;
  let o = 0;
  for (const { x, z, walls, faces } of e) {
    const list3 = [];
    const list4 = [];
    const fn = (e, r) => Math.abs(e * 0.1 + x - t) > plainWallsNumber5 || Math.abs(r * 0.1 + z - n) > plainWallsNumber5;
    for (let i = 0; i < walls.cuts[index] * 4; i += 4) {
      if (!fn(walls.ends[i], walls.ends[i + 1])) {
        list3.push(i);
      }
    }
    for (let i = 0; i < faces.cuts[index]; i += 3) {
      const t = faces.index[i] * 4;
      if (!fn(faces.place[t], faces.place[t + 2])) {
        list4.push(i);
      }
    }
    list.push(list3);
    list2.push(list4);
    a += list3.length;
    o += list4.length * 3;
  }
  const s = {
    x: Math.round(t),
    z: Math.round(n),
  };
  const c = makePlainWalls3(e, list, list2, a, o, s);
  const fn = (e) => new Uint32Array(numbersList.length).fill(e);
  return {
    ...s,
    top: 500,
    walls: {
      ...c.walls,
      cuts: fn(a),
    },
    faces: {
      ...c.faces,
      cuts: fn(o),
    },
  };
}
function makePlainWalls3(list, list2, list3, r, i, a) {
  const o = a ? Int16Array : Float32Array;
  const { x, z } = a ?? {
    x: 0,
    z: 0,
  };
  const fn = a ? (e) => Math.round(e / numbersNumber2) : (e) => e / numbersNumber3;
  const walls = {
    ends: new o(r * 4),
    rise: new Uint16Array(r * 4),
    paint: new Uint8Array(r * 4),
    bays: new Uint8Array(r * 4),
    pane: new Uint8Array(r * 4),
  };
  const list4 = new o(i * 4);
  const rise = new Int8Array(i * 4);
  const rise2 = new Uint8Array(i * 4);
  const rise3 = new Uint8Array(i * 4);
  const index = new Uint32Array(i);
  let _ = 0;
  let v = 0;
  let y = 0;
  list.forEach(({ x: x2, z: z2, walls: walls2, faces }, index2) => {
    for (const n of list2[index2]) {
      for (let i = 0; i < 4; i++) {
        walls.ends[_ + i] = fn(walls2.ends[n + i] * numbersNumber2 + (i % 2 ? z2 - z : x2 - x));
      }
      const t = walls2.which ? walls2.which[n / 4] * 4 : n;
      doPlainWalls(walls2.rise, walls.rise, n, _);
      doPlainWalls(walls2.paint, walls.paint, t, _);
      doPlainWalls(walls2.bays, walls.bays, t, _);
      doPlainWalls(walls2.pane, walls.pane, t, _);
      _ += 4;
    }
    const byKey = new Map();
    for (const t of list3[index2]) {
      for (let i = 0; i < 3; i++) {
        const i2 = faces.index[t + i];
        let c = byKey.get(i2);
        if (c === undefined) {
          byKey.set(i2, (c = v++));
          const t = i2 * 4;
          const n = c * 4;
          list4[n] = fn(faces.place[t] * numbersNumber2 + x2 - x);
          list4[n + 1] = fn(faces.place[t + 1] * numbersNumber2);
          list4[n + 2] = fn(faces.place[t + 2] * numbersNumber2 + z2 - z);
          list4[n + 3] = a ? faces.place[t + 3] : faces.place[t + 3] / 32767;
          const d = faces.which ? faces.which[i2] * 4 : t;
          doPlainWalls(faces.facing, rise, d, n);
          doPlainWalls(faces.paint, rise2, d, n);
          doPlainWalls(faces.bays, rise3, d, n);
        }
        index[y++] = c;
      }
    }
  });
  const fn2 = (list) => {
    const t = list.slice(0, v * 4);
    letGo(list);
    return t;
  };
  return {
    walls,
    faces: {
      place: fn2(list4),
      facing: fn2(rise),
      paint: fn2(rise2),
      bays: fn2(rise3),
      index,
    },
  };
}
