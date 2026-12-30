// @ts-nocheck
import { Shore } from '../world/schema.ts';
import { doCrowns4 } from './crowns.ts';
import { bays } from './wall-lists.ts';
import {
  FAR_AREA,
  numbersOf,
  numbersTable2,
  numbersTable3,
  numbersValue4,
  numbersValue5,
  stand,
  sight,
} from './numbers.ts';
import { isPhone } from '../core/quality.ts';
import { Grower } from '../core/grower.ts';

const dryLandNumber = 0.12;
const dryLandNumber2 = 2.4;
const dryLandNumber3 = 0.75;
const cover = [128, 122, 112];
const dryLandList = [78, 72, 64];
const dryLandList2 = [92, 86, 68];
const dryLandNumber4 = 8;
function dryLandOf(ring) {
  let t = 0;
  let n = 0;
  for (let r = 0, count = ring.length - 2; r < ring.length; count = r, r += 2) {
    t += ring[count] * ring[r + 1] - ring[r] * ring[count + 1];
    n += Math.hypot(ring[r] - ring[count], ring[r + 1] - ring[count + 1]);
  }
  return Math.abs(t) < 3000 && Math.abs(t) < 7 * n;
}
export function dryLandOf2(coast, t) {
  const list = [];
  const fn = (e, t, n) => Float32Array.from(e.subarray(t * 2, n * 2), (e) => e / 100);
  for (const t of coast) {
    list.push({
      kind: Shore.Land,
      y: 0,
      home: true,
      rings: [t],
    });
  }
  for (const { lands, landRings, landPoints } of t) {
    for (let i = 0; i < lands.rows; i++) {
      const rings = [];
      for (let ring = lands.ring[i]; ring < lands.ring[i + 1]; ring++) {
        rings.push(fn(landPoints.xz, landRings.point[ring], landRings.point[ring + 1]));
      }
      if (!(lands.kind[i] === Shore.Land && dryLandOf(rings[0]))) {
        list.push({
          kind: lands.kind[i],
          y: lands.y[i] / 100,
          home: false,
          rings,
        });
      }
    }
  }
  return list;
}
export function dryLandOf3(list, t, n) {
  const i = n === undefined ? list : list.filter((ctx) => ctx.home === n);
  const context = new OffscreenCanvas(t.w, t.h).getContext('2d', {
    willReadFrequently: true,
  });
  context.fillStyle = '#fff';
  for (const { kind, rings } of i) {
    if (kind === Shore.Land) {
      context.beginPath();
      for (const ring of rings) {
        for (let i = 0; i < ring.length; i += 2) {
          const r = (ring[i] - t.x) / t.step;
          const i2 = (ring[i + 1] - t.z) / t.step;
          if (i) {
            context.lineTo(r, i2);
          } else {
            context.moveTo(r, i2);
          }
        }
        context.closePath();
      }
      context.fill();
    }
  }
  const list2 = new Uint8Array(t.w * t.h);
  for (let i = 0; i < t.h; i += 512) {
    const n = Math.min(512, t.h - i);
    const { data } = context.getImageData(0, i, t.w, n);
    for (let i2 = 0, a = i * t.w; i2 < n * t.w; i2++) {
      list2[a + i2] = data[i2 * 4 + 3];
    }
  }
  return list2;
}
export function makeDry(dry) {
  const count = dry.length / 6;
  const first = new Uint32Array(count);
  const wide = new Uint8Array(count);
  for (let i = 0; i < count; i++) {
    first[i] = dry[i * 6];
    wide[i] = dry[i * 6 + 1] - dry[i * 6];
  }
  return {
    first,
    wide,
  };
}
export function dryLandOf4(dry) {
  if (!('wide' in dry)) {
    return dry.slice();
  }
  const table = new Uint32Array(dry.first.length * 6);
  for (let i = 0; i < dry.first.length; i++) {
    const first = dry.first[i];
    const first2 = first + 1;
    const first3 = first + dry.wide[i];
    table.set([first, first3, first2, first2, first3, first3 + 1], i * 6);
  }
  return table;
}
export function makeDryLand(near, wide, fn, fn2, fn3) {
  // Phones keep each corner as four small whole numbers.
  const whole = (value, step) => Math.max(-32767, Math.min(32767, Math.round(value / step)));
  const list = new Grower(isPhone() ? Int16Array : Float32Array);
  const corner = isPhone()
    ? (x, y, z, at) => list.push(whole(x, numbersValue4), whole(y, numbersValue5), whole(z, numbersValue4), whole(at, 1))
    : (x, y, z, at) => list.push(x, y, z, at);
  const s = new Grower(Uint32Array);
  const c = new Grower(Uint32Array);
  function fn4(t, i, a, l, u, list2, f, fn3, m = dryLandNumber) {
    const h = a / l;
    const count = list.length / 4;
    let _ = false;
    const list3 = [];
    for (let i2 = 0; i2 < l; i2++) {
      for (let i3 = 0; i3 < l; i3++) {
        const r = t + i3 * h;
        const a = i + i2 * h;
        if (fn3 && !fn3(r, a, h)) {
          list3.push(0);
          continue;
        }
        let o = 255;
        let s = 0;
        const c = Math.max(0, Math.floor((r - f.x) / f.step) - 1);
        const l = Math.min(f.w - 1, Math.ceil((r + h - f.x) / f.step) + 1);
        const u = Math.max(0, Math.floor((a - f.z) / f.step) - 1);
        const m = Math.min(f.h - 1, Math.ceil((a + h - f.z) / f.step) + 1);
        for (let e = u; e <= m; e++) {
          for (let t = c; t <= l; t++) {
            const n = list2[e * f.w + t];
            if (n < o) {
              o = n;
            }
            if (n > s) {
              s = n;
            }
          }
        }
        list3.push(s === 0 ? 0 : o === 255 ? 1 : 2);
        _ ||= s > 0;
      }
    }
    if (_) {
      for (let i2 = 0; i2 <= l; i2++) {
        for (let i3 = 0; i3 <= l; i3++) {
          const c = t + i3 * h;
          const l = i + i2 * h;
          corner(c, Math.max(0.9, u === stand && list2 === near ? fn2(c, l) : fn(c, l)) - m, l, u);
        }
      }
      for (let i = 0; i < l; i++) {
        for (let i2 = 0; i2 < l; i2++) {
          const n = list3[i * l + i2];
          if (!n) {
            continue;
          }
          const r = count + i * (l + 1) + i2;
          const i3 = r + 1;
          const a = r + l + 1;
          const o = a + 1;
          (n === 1 ? s : c).push(r, a, i3, i3, a, o);
        }
      }
    }
  }
  const u = (e, t, n) => fn3(e, t, n) !== 0;
  const d = (e, t, n) => fn3(e, t, n) === 0;
  const f = (e, t, n) => {
    const r = fn3(e, t, n);
    return r === 2 || (r === 0 && fn3(e - n, t - n, n * 3) === 2);
  };
  const fn5 = (t, n, r) => {
    const i = Math.max(0, Math.floor((t - FAR_AREA.x - 100) / FAR_AREA.step));
    const w = Math.min(FAR_AREA.w, (t + r + 100 - FAR_AREA.x) / FAR_AREA.step);
    const o = Math.max(0, Math.floor((n - FAR_AREA.z - 100) / FAR_AREA.step));
    const h = Math.min(FAR_AREA.h, (n + r + 100 - FAR_AREA.z) / FAR_AREA.step);
    for (let t = o; t < h; t += 2) {
      for (let n = i; n < w; n += 2) {
        if (near[t * FAR_AREA.w + n] < 128) {
          return true;
        }
      }
    }
    return false;
  };
  for (let z = FAR_AREA.z; z < FAR_AREA.z + FAR_AREA.h * FAR_AREA.step; z += 512) {
    for (let x = FAR_AREA.x; x < FAR_AREA.x + FAR_AREA.w * FAR_AREA.step; x += 512) {
      let r = false;
      for (let i = 0; i < 16 && !r; i++) {
        r = fn3(x + (i % 4) * 128, z + Math.floor(i / 4) * 128, 128) !== 0;
      }
      if (!r) {
        fn4(x, z, 512, fn5(x, z, 512) ? 16 : 8, stand, near, FAR_AREA);
      } else {
        for (let i = 0; i < 16; i++) {
          const i2 = x / 128 + (i % 4);
          const tile = z / 128 + Math.floor(i / 4);
          fn4(i2 * 128, tile * 128, 128, 4, numbersOf(i2, tile), near, FAR_AREA, u);
          fn4(i2 * 128, tile * 128, 128, 4, stand, near, FAR_AREA, d);
          fn4(i2 * 128, tile * 128, 128, 4, stand, near, FAR_AREA, f, 0.9);
        }
      }
    }
  }
  const h = 16 * numbersTable2.step;
  const fn6 = (e, t) =>
    e >= FAR_AREA.x &&
    t >= FAR_AREA.z &&
    e + h <= FAR_AREA.x + FAR_AREA.w * FAR_AREA.step &&
    t + h <= FAR_AREA.z + FAR_AREA.h * FAR_AREA.step;
  for (let z = numbersTable2.z; z < numbersTable2.z + numbersTable2.h * numbersTable2.step; z += h) {
    for (let x = numbersTable2.x; x < numbersTable2.x + numbersTable2.w * numbersTable2.step; x += h) {
      if (!fn6(x, z)) {
        fn4(x, z, h, 4, stand, wide, numbersTable2);
      }
    }
  }
  return {
    position: list.done(),
    dry: s.done(),
    coast: c.done(),
  };
}
export function makeDryLand2(near, fn) {
  const fn2 = (t, n) => {
    const r = Math.floor((t - FAR_AREA.x) / FAR_AREA.step);
    const i = Math.floor((n - FAR_AREA.z) / FAR_AREA.step);
    return r >= 0 && i >= 0 && r < FAR_AREA.w && i < FAR_AREA.h && near[i * FAR_AREA.w + r] < 128;
  };
  return (e, r) => {
    const i = fn(e, r);
    if (i <= dryLandNumber2) {
      return i;
    }
    for (let i2 = 0; dryLandNumber2 + i2 * dryLandNumber3 < i && i2 < 90; i2 += 9) {
      for (let i = 0; i < 8; i++) {
        if (fn2(e + i2 * Math.cos((i * Math.PI) / 4), r + i2 * Math.sin((i * Math.PI) / 4))) {
          return dryLandNumber2 + i2 * dryLandNumber3;
        }
      }
    }
    return i;
  };
}
export function doDryLand(e, near, fn, square) {
  const fn2 = (e, t) =>
    e > FAR_AREA.x + 10 &&
    e < FAR_AREA.x + FAR_AREA.w * FAR_AREA.step - 10 &&
    t > FAR_AREA.z + 10 &&
    t < FAR_AREA.z + FAR_AREA.h * FAR_AREA.step - 10;
  for (const { kind, rings, y, home } of e) {
    if (kind !== Shore.Land && kind !== Shore.Pier) {
      continue;
    }
    const e = kind === Shore.Pier;
    const y2 = Math.max(2.2, Math.min(4, y));
    for (const ring of rings) {
      for (let i = 0; i < ring.length; i += 2) {
        const s = (i + 2) % ring.length;
        const ring2 = ring[i];
        const ring3 = ring[i + 1];
        const ring4 = ring[s];
        const ring5 = ring[s + 1];
        const m = (ring2 + ring4) / 2;
        const h = (ring3 + ring5) / 2;
        if (
          !fn2(ring2, ring3) ||
          !fn2(ring4, ring5) ||
          Math.abs(ring2 - ring4) + Math.abs(ring3 - ring5) < 0.5 ||
          Math.hypot(ring2 - ring4, ring3 - ring5) > 1500
        ) {
          continue;
        }
        const distance = Math.hypot(ring4 - ring2, ring5 - ring3);
        const v = m - ((ring5 - ring3) / distance) * 9;
        const y = h + ((ring4 - ring2) / distance) * 9;
        if (
          !e &&
          near[
            Math.floor((y - FAR_AREA.z) / FAR_AREA.step) * FAR_AREA.w + Math.floor((v - FAR_AREA.x) / FAR_AREA.step)
          ] > 128
        ) {
          continue;
        }
        const square2 = square(m, h);
        square2.block(2, 3);
        square2.stand = home ? numbersOf(Math.floor(m / 128), Math.floor(h / 128)) : stand;
        square2.street = 0;
        square2.seed = 0.5;
        const y3 = e ? y2 : Math.max(0.9, home ? fn(m, h) : Math.min(dryLandNumber2, fn(m, h))) - dryLandNumber;
        square2.wall(ring2, ring3, ring4, ring5, -1, y3, e ? dryLandList : y3 > 7 ? dryLandList2 : cover, bays);
      }
    }
    if (!e || !fn2(rings[0][0], rings[0][1])) {
      continue;
    }
    const ring = [];
    for (let i = 0; i < rings[0].length; i += 2) {
      ring.push([rings[0][i], rings[0][i + 1]]);
    }
    if (ring.length < 3) {
      continue;
    }
    const square2 = square(ring[0][0], ring[0][1]);
    square2.block(2, 3);
    square2.stand = stand;
    doCrowns4(square2, ring, y2, 1, cover);
  }
}
export function dryLandOf5(roads, t) {
  const { x, z, w, h, stepX, stepZ } = numbersTable3;
  const context = new OffscreenCanvas(w, h).getContext('2d', {
    willReadFrequently: true,
  });
  context.scale(1 / stepX, 1 / stepZ);
  context.translate(-x, -z);
  context.lineCap = context.lineJoin = 'round';
  for (const [t, strokeStyle] of [
    [dryLandNumber4, '#808080'],
    [0, '#fff'],
  ]) {
    context.strokeStyle = strokeStyle;
    for (let n = 0; n < roads.length;) {
      const road = roads[n];
      const road2 = roads[n + 1];
      context.lineWidth = road + t;
      context.beginPath();
      for (let t = 0, r = n + 2; t < road2; t++, r += 2) {
        context.lineTo(roads[r], roads[r + 1]);
      }
      context.stroke();
      n += 2 + road2 * 2;
    }
  }
  context.fillStyle = '#fff';
  for (const { kind, rings } of t) {
    if (kind === Shore.Road) {
      context.beginPath();
      for (const ring of rings) {
        for (let i = 0; i < ring.length; i += 2) {
          if (i) {
            context.lineTo(ring[i], ring[i + 1]);
          } else {
            context.moveTo(ring[0], ring[1]);
          }
        }
        context.closePath();
      }
      context.fill();
    }
  }
  const { data } = context.getImageData(0, 0, w, h);
  const list = new Uint8Array(w * h);
  for (let i = 0; i < list.length; i++) {
    list[i] = (data[i * 4] * data[i * 4 + 3]) / 255;
  }
  return list;
}
export function makeDryLand3(e) {
  const t = {
    x: sight.tx * 128,
    z: sight.tz * 128,
    step: 32,
    w: sight.w * 4,
    h: sight.h * 4,
  };
  const list = dryLandOf3(e, t, true);
  const list2 = dryLandOf3(e, t, false);
  return (e, i, a) => {
    const o = Math.floor((e - t.x) / 32);
    const s = Math.floor((i - t.z) / 32);
    const c = Math.round(a / 32);
    if (o < 0 || s < 0 || o + c > t.w || s + c > t.h) {
      return 0;
    }
    let l = false;
    let u = false;
    for (let e = s; e < s + c; e++) {
      for (let i = o; i < o + c; i++) {
        l ||= list[e * t.w + i] > 0;
        u ||= list2[e * t.w + i] > 0;
      }
    }
    return l ? (u ? 2 : 1) : 0;
  };
}
