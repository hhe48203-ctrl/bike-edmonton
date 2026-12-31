// @ts-nocheck
import { edmonton } from '../cities/edmonton.ts';
import { BridgeKind, Ground, RoadClass } from '../world/schema.ts';
import { cutsOf, cutsOf2 } from '../world/cuts.ts';
import { makeLanes3, makeYaw } from '../street/lanes.ts';
import { makeSignals } from './signals.ts';
import { bandsOf } from './bands.ts';
import { decksOf2, decksOf3, decksOf4 } from './decks.ts';
import { isPhone } from './quality.ts';
import { breathe, inSlices, inTurns } from './work.ts';
import { makePacks3, makePacks4, makePacks5, packsOf } from '../world/packs.ts';
import { drawWays, waysOf } from './ways.ts';
import {
  drawSolids,
  drawSolids2,
  drawSolids3,
  solidsOf,
  solidsOf4,
  solidsOf5,
  solidsOf6,
  solidsOf7,
} from './solids.ts';
import {
  doGroundHeight,
  groundHeightOf3,
  groundHeightOf5,
  isGroundHeight,
  size,
  surfaceOf,
} from '../street/ground-height.ts';
import '../places/lookup.ts';
import { makeWhereabouts, makeWhereabouts3 } from '../map/whereabouts.ts';
import { crownOf3, crownOf4 } from '../street/crown.ts';
import { facesOf } from '../world/faces.ts';
import { makeWorldFile2 } from '../world/world-file.ts';
import { clearTrees } from '../green/trees/clearance.ts';
import './preload.ts';
import { data } from '../places/all-data.ts';
import { y } from '../street/kerb-height.ts';

const cityNumber = 0.5;
const cityNumber2 = 1.75;
const cityNumber3 = 0.12;
const cityNumber4 = (Math.PI * 2) / 65536;
const cityNumber5 = 420;
const cityValue = isPhone() ? 520 : 2600;
const cityOf = (tx, tz) => (tx + 4096) * 8192 + (tz + 4096);
const cityTable = {
  [Ground.Roadway]: 'road',
  [Ground.BusLane]: 'road',
  [Ground.Parking]: 'road',
  [Ground.Rail]: 'road',
  [Ground.BikeLane]: 'bike',
  [Ground.Pavement]: 'walk',
  [Ground.Median]: 'walk',
  [Ground.Refuge]: 'walk',
  [Ground.Yard]: 'walk',
  [Ground.Plaza]: 'plaza',
  [Ground.Pier]: 'plaza',
  [Ground.Playground]: 'plaza',
  [Ground.Park]: 'park',
  [Ground.Path]: 'path',
  [Ground.Lawn]: 'grass',
  [Ground.Bed]: 'grass',
  [Ground.Pitch]: 'grass',
  [Ground.Water]: 'water',
};
const roadGrounds = new Set([Ground.Roadway, Ground.BusLane, Ground.BikeLane, Ground.Parking, Ground.Rail]);
export async function cityOf2(files, movers) {
  const json = await files.json('world/manifest.json').catch(() => null);
  if (!json) {
    throw Error(`the map of ${edmonton.name} did not load`);
  }
  if (isPhone()) {
    json.shore = json.shore.filter((e) => !e.small);
  }
  const fn = (e) => `world/${e}`;
  const fn2 = (list) => () => Promise.all(list.map(async (t) => makePacks4(await files.bytes(fn(t.file)))));
  const city = await makePacks3(await files.bytes(fn(json.city.file)));
  await breathe();
  return inTurns(
    makeCity(
      json,
      city,
      movers,
      makePacks5((t) => files.bytes(fn(t))),
      {
        far: fn2(json.far),
        shore: fn2(json.shore),
        walked: async () => {
          if (!json.walk) {
            return city;
          }
          const { walkNodes, walkEdges } = (await makePacks3(await files.bytes(fn(json.walk.file)))).t;
          return {
            ...city,
            t: {
              ...city.t,
              walkNodes,
              walkEdges,
            },
          };
        },
      },
    ),
  );
}
function* makeCity(manifest, city, movers, fn, walker = {}) {
  const fn2 = (fn) => {
    let t = null;
    return () => (t ??= fn());
  };
  const data2 = {
    manifest,
    city,
    far: fn2(walker.far ?? (async () => [])),
    shore: fn2(walker.shore ?? (async () => [])),
    walked: walker.walked ?? (async () => city),
  };
  const graph = undefined;
  const graph2 = yield* makeLanes3(city);
  yield;
  const fn3 = makeWhereabouts(city);
  let stream = null;
  const signals = makeSignals(city, graph2, () => stream?.clock?.now ?? 0);
  const byKey = new Map();
  const byKey2 = new Map();
  const byKey3 = new Map();
  const byKey4 = new Map();
  const byKey5 = new Map();
  const byKey6 = new Map();
  const byKey7 = new Map();
  const seen = new Set();
  const fn4 = (t, n) => `${t},${n}` in manifest.packs;
  function fn5(tx, tz) {
    let n = byKey6.get(cityOf(tx, tz));
    if (!n) {
      byKey6.set(
        cityOf(tx, tz),
        (n = {
          solids: [],
          decks: [],
          passages: null,
          pits: null,
        }),
      );
    }
    return n;
  }
  function fn6(grid, fn) {
    if (!grid.items.length) {
      return;
    }
    const x0 = grid.x0 + grid.cols * grid.cell;
    const z0 = grid.z0 + grid.rows * grid.cell;
    for (let i = Math.floor((grid.x0 - 4) / 128); i <= Math.floor((x0 + 4) / 128); i++) {
      for (let n = Math.floor((grid.z0 - 4) / 128); n <= Math.floor((z0 + 4) / 128); n++) {
        fn(fn5(i, n));
      }
    }
  }
  const fn7 = (list, t) => {
    const index = list.indexOf(t);
    if (index >= 0) {
      list.splice(index, 1);
    }
  };
  const fn8 = (out) => fn6(out.grid, (t) => t.solids.push(out));
  const fn9 = (out) => fn6(out.grid, (t) => fn7(t.solids, out));
  const fn10 = (out) => fn6(out.grid, (t) => t.decks.push(out));
  const fn11 = (out) => fn6(out.grid, (t) => fn7(t.decks, out));
  function fn12(tx, tz) {
    const i = cityOf(tx, tz);
    const a = byKey.get(i);
    if (a) {
      return Promise.resolve(a);
    }
    if (!fn4(tx, tz)) {
      return Promise.resolve(null);
    }
    let promise = byKey4.get(i);
    if (!promise) {
      promise = fn(manifest.packs[`${tx},${tz}`], tx, tz).then((e) => inSlices(fn13(i, e)));
      promise.then(
        () => byKey4.delete(i),
        () => byKey4.delete(i),
      );
      byKey4.set(i, promise);
    }
    return promise;
  }
  function* fn13(e, t) {
    const list = [t.solids];
    yield* fn20(t, list);
    const r = yield* decksOf4(t.solids, graph2);
    if (r) {
      list.push(r);
    }
    yield;
    yield* fn14(t.solids);
    byKey.set(e, t);
    byKey2.set(t, list);
    list.forEach(fn8);
    walker2 = null;
    return t;
  }
  function* fn14(out) {
    const t = [];
    const list = [];
    const { x0, z0, cols, rows, cell } = out.grid;
    const cols2 = cols * cell;
    const rows2 = rows * cell;
    for (
      let i = 0, within = graph2.within(x0 + cols2 / 2, z0 + rows2 / 2, Math.hypot(cols2, rows2) / 2, list);
      i < within;
      i++
    ) {
      drawWays(graph2.edges[list[i]], out, t);
      if (i % 4 == 3) {
        yield;
      }
    }
    for (const ledge of t) {
      const half = ledge.half + 1;
      for (
        let n = Math.floor((Math.min(ledge.x0, ledge.x1) - half) / 128);
        n <= Math.floor((Math.max(ledge.x0, ledge.x1) + half) / 128);
        n++
      ) {
        for (
          let r = Math.floor((Math.min(ledge.z0, ledge.z1) - half) / 128);
          r <= Math.floor((Math.max(ledge.z0, ledge.z1) + half) / 128);
          r++
        ) {
          const t = fn5(n, r);
          if (
            !t.passages?.some(
              (passage) => passage.x0 === ledge.x0 && passage.z0 === ledge.z0 && passage.x1 === ledge.x1,
            )
          ) {
            (t.passages ??= []).push(ledge);
          }
        }
      }
    }
  }
  let walker2 = null;
  function fn15(e, t) {
    const tx = Math.floor(e / size);
    const tz = Math.floor(t / size);
    if (walker2 !== null && walker2.px === tx && walker2.pz === tz) {
      return walker2;
    }
    const i = byKey.get(cityOf(tx, tz));
    return i === undefined ? null : (walker2 = i);
  }
  function tileData(tx, tz) {
    const n = cityOf(tx, tz);
    let r = byKey5.get(n);
    if (r) {
      return r;
    }
    const i = byKey.get(cityOf(Math.floor(tx / 8), Math.floor(tz / 8)));
    if (i) {
      r = makeWorldFile2(i.file, tx, tz);
      r.crown = crownOf4(i.areas.crown, tx, tz);
      r.faces = facesOf(i.faces, r.x0, r.z0, 128);
      clearTrees(r, graph2, i);
      byKey5.set(n, r);
      return r;
    }
  }
  const relief = city.t.relief;
  function fn16(e, n) {
    const y = city.t.reliefY.y;
    if (!y.length) {
      return 0;
    }
    const i = relief.step[0] / 100;
    const col = relief.cols[0];
    const count = y.length / col;
    const col2 = Math.min(col - 1.001, Math.max(0, (e - relief.origin[0] / 100) / i));
    const count2 = Math.min(count - 1.001, Math.max(0, (n - relief.origin[1] / 100) / i));
    const col3 = Math.floor(col2);
    const count3 = Math.floor(count2);
    const col4 = col2 - col3;
    const count4 = count2 - count3;
    const p = count3 * col + col3;
    return (
      ((y[p] * (1 - col4) + y[p + 1] * col4) * (1 - count4) +
        (y[p + col] * (1 - col4) + y[p + col + 1] * col4) * count4) /
      100
    );
  }
  for (const e of data) {
    for (const { outline, depth } of e.pits ?? []) {
      const ring = Float64Array.from(outline.flat());
      const r = outline.map((e) => e[0]);
      const i = outline.map((point) => point[1]);
      const ledge = {
        ring,
        depth,
        x0: Math.min(...r),
        z0: Math.min(...i),
        x1: Math.max(...r),
        z1: Math.max(...i),
      };
      for (let x0 = Math.floor(ledge.x0 / 128); x0 <= Math.floor(ledge.x1 / 128); x0++) {
        for (let z0 = Math.floor(ledge.z0 / 128); z0 <= Math.floor(ledge.z1 / 128); z0++) {
          (fn5(x0, z0).pits ??= []).push(ledge);
        }
      }
    }
  }
  function fn17(e, t) {
    const pits = byKey6.get(cityOf(Math.floor(e / 128), Math.floor(t / 128)))?.pits;
    if (!pits) {
      return 0;
    }
    for (const { ring, x0, z0, x1, z1, depth } of pits) {
      if (e < x0 || t < z0 || e > x1 || t > z1) {
        continue;
      }
      let n = false;
      for (let i = 0, count = ring.length - 2; i < ring.length; count = i, i += 2) {
        if (
          ring[i + 1] > t != ring[count + 1] > t &&
          e < ((ring[count] - ring[i]) * (t - ring[i + 1])) / (ring[count + 1] - ring[i + 1]) + ring[i]
        ) {
          n = !n;
        }
      }
      if (n) {
        return depth;
      }
    }
    return 0;
  }
  function groundY(e, t) {
    return fn18(fn15(e, t), e, t) - fn17(e, t);
  }
  function fn18(walker, x, z) {
    if (walker === null) {
      return fn16(x, z);
    }
    const r =
      walker.cuts === null
        ? NaN
        : cutsOf(
            walker.cuts,
            x,
            z,
            Math.floor((z - walker.pz * size) / 128) * 8 + Math.floor((x - walker.px * size) / 128),
          );
    return r === r ? r : packsOf(walker.file.t.terrain.y, walker.px * size, walker.pz * size, x, z);
  }
  yield;
  const flats = solidsOf5(city.t, graph);
  yield;
  if (flats) {
    const solids = solidsOf6(flats.decks, flats.bands, fn16);
    yield;
    const t = decksOf3(solids, graph2, decksOf2, fn16);
    fn10(flats.decks);
    fn8(solids);
    if (t) {
      fn8(t);
    }
  }
  const fn19 = (walker) => (x, z) => packsOf(walker.file.t.terrain.y, walker.px * size, walker.pz * size, x, z);
  function* fn20(walker, list) {
    const { cuts } = walker;
    if (!cuts) {
      return;
    }
    const footing = {
      y: 0,
      nx: 0,
      ny: 1,
      nz: 0,
      row: 0,
    };
    const list2 = [];
    const size2 = size / 2;
    list2.length = graph2.within((walker.px + 0.5) * size, (walker.pz + 0.5) * size, size2 * Math.SQRT2, list2);
    const flats2 = bandsOf(
      cuts,
      graph2,
      list2,
      fn19(walker),
      (x, z, n) => flats !== null && solidsOf7(flats.decks, x, z, n + 1.5, footing) && footing.y > n - 1.5,
      city.t.decks.rows,
    );
    if (flats2) {
      byKey3.set(walker, flats2.decks);
      fn10(flats2.decks);
      yield;
      list.push(solidsOf6(flats2.decks, flats2.bands, (x, z) => cutsOf(cuts, x, z), 1));
    }
    yield;
    list.push(
      cutsOf2(cuts, fn19(walker), (x, z, n) => {
        let y = Infinity;
        for (const decks of [flats?.decks, flats2?.decks]) {
          if (decks && solidsOf7(decks, x, z, Infinity, footing) && footing.y > n + 1.8) {
            y = Math.min(y, footing.y);
          }
        }
        return y;
      }),
    );
    yield;
    if (flats) {
      list.push(
        solidsOf6(
          flats.decks,
          flats.bands.filter(({ band }) => band.some((t, index) => index % 3 == 0 && fn21(cuts, t, band[index + 2]))),
          (x, z) => cutsOf(cuts, x, z),
          1,
        ),
      );
    }
  }
  const fn21 = (out, t, n) =>
    t > out.grid.x0 - 60 &&
    n > out.grid.z0 - 60 &&
    t < out.grid.x0 + out.grid.cols * out.grid.cell + 60 &&
    n < out.grid.z0 + out.grid.rows * out.grid.cell + 60;
  const footing = {
    y: 0,
    nx: 0,
    ny: 1,
    nz: 0,
    row: 0,
  };
  const footing2 = {
    ...footing,
  };
  function fn22(x, z, n) {
    const r = byKey6.get(cityOf(Math.floor(x / 128), Math.floor(z / 128)));
    if (r === undefined) {
      return false;
    }
    let i = false;
    for (let i2 = 0; i2 < r.decks.length; i2++) {
      if (!(!solidsOf7(r.decks[i2], x, z, n, footing) || (i && footing.y <= footing2.y))) {
        i = true;
        footing2.y = footing.y;
        footing2.nx = footing.nx;
        footing2.ny = footing.ny;
        footing2.nz = footing.nz;
        footing2.row = footing.row;
      }
    }
    return i;
  }
  function fn23(x0, z0) {
    const n = fn15(x0, z0);
    if (!n) {
      return !fn4(Math.floor(x0 / size), Math.floor(z0 / size));
    }
    const r = groundHeightOf3(n.file.t, n.areas, x0, z0);
    return (
      !(r >= 0 ? n.file.t.areas.kind[r] !== Ground.Water : fn3(x0, z0)) &&
      !(graph2.nearest(x0, z0, 12, yaw, ue) && yaw.distance < graph2.edges[yaw.edge].width / 2 + 0.8)
    );
  }
  const yaw = makeYaw();
  const ue = (edge) => !edge.bridge && !edge.tunnel;
  const spot = {
    x: 0,
    z: 0,
    by: 0,
    inside: false,
  };
  const side = {
    nx: 0,
    nz: 0,
    depth: 0,
    mover: null,
  };
  const list = [];
  function fn24(e, t, n, r) {
    let i = false;
    for (let i2 = 0; i2 < r; i2++) {
      const r = byKey6.get(cityOf(Math.floor(e.x / 128), Math.floor(e.z / 128)));
      if (r === undefined || (r.passages !== null && waysOf(r.passages, e, t, false))) {
        return i;
      }
      spot.by = 0;
      spot.inside = false;
      const building = 0;
      for (let i = 0; i < r.solids.length; i++) {
        drawSolids(r.solids[i], e.x, e.z, t, n, n + cityNumber2, seen.size ? seen : null, building, spot);
      }
      if (spot.by < 0.0001) {
        return i;
      }
      if (r.passages !== null && waysOf(r.passages, e, t, true)) {
        return true;
      }
      const by = spot.inside ? Math.min(spot.by, cityNumber3) : spot.by;
      e.x += spot.x * by;
      e.z += spot.z * by;
      if (spot.inside) {
        return true;
      }
      i = true;
    }
    return i;
  }
  function fn25(e, mover, n) {
    const halfWidth = Math.min(0.25, mover.halfWidth, mover.halfLength);
    const i = n + halfWidth;
    const sin = Math.sin(mover.yaw);
    const cos = -Math.cos(mover.yaw);
    const x = e.x - mover.x;
    const z = e.z - mover.z;
    const l = x * sin + z * cos;
    const u = z * sin - x * cos;
    const d = l < 0 ? -1 : 1;
    const f = u < 0 ? -1 : 1;
    const p = l * d - (mover.halfLength - halfWidth);
    const m = u * f - (mover.halfWidth - halfWidth);
    if (p >= i || m >= i) {
      return 0;
    }
    let h = 0;
    let g = 0;
    if (p > 0 && m > 0) {
      const distance = Math.hypot(p, m);
      if (distance >= i) {
        return 0;
      }
      h = (p / distance) * (i - distance) * d;
      g = (m / distance) * (i - distance) * f;
    } else if (p > m) {
      h = (i - p) * d;
    } else {
      g = (i - m) * f;
    }
    e.x += sin * h - cos * g;
    e.z += cos * h + sin * g;
    return Math.hypot(h, g);
  }
  function fn26(e) {
    const { x, z } = e;
    if ((x - he.x) ** 2 + (z - he.z) ** 2 < 25) {
      return false;
    }
    for (let i = 0.1; i < 40; i *= 1.5) {
      let i2 = 0;
      let a = 0;
      let cos = 0;
      let sin = 0;
      let c = false;
      for (let i3 = 0; i3 < 16; i3++) {
        const cos2 = Math.cos((i3 * Math.PI) / 8);
        const sin2 = Math.sin((i3 * Math.PI) / 8);
        const x2 = x + cos2 * i;
        const z2 = z + sin2 * i;
        if (!fn23(x2, z2) || fn22(x2, z2, e.y + 0.5)) {
          i2 += cos2;
          a += sin2;
          cos = cos2;
          sin = sin2;
          c = true;
        }
      }
      if (!c) {
        continue;
      }
      const distance = Math.hypot(i2, a);
      if (distance > 0.1 && !fn23(x + (i2 / distance) * i, z + (a / distance) * i)) {
        cos = i2 / distance;
        sin = a / distance;
      }
      let u = 0;
      let i3 = i;
      for (let i = 0; i < 6; i++) {
        const r = (u + i3) / 2;
        const x2 = x + cos * r;
        const z2 = z + sin * r;
        if (fn23(x2, z2) && !fn22(x2, z2, e.y + 0.5)) {
          u = r;
        } else {
          i3 = r;
        }
      }
      e.x += cos * i3;
      e.z += sin * i3;
      return true;
    }
    he.x = x;
    he.z = z;
    return false;
  }
  const he = {
    x: Infinity,
    z: Infinity,
  };
  function fn27(x, t, z, x2, i, z2, o) {
    let s = 1;
    const c = _e;
    const building = 0;
    c.length = 0;
    const u = Math.floor(Math.min(x, x2) / 128);
    const d = Math.floor(Math.max(x, x2) / 128);
    const f = Math.floor(Math.min(z, z2) / 128);
    const p = Math.floor(Math.max(z, z2) / 128);
    for (let tx = u; tx <= d; tx++) {
      for (let tz = f; tz <= p; tz++) {
        const d = byKey6.get(cityOf(tx, tz));
        if (d !== undefined) {
          for (let i2 = 0; i2 < d.solids.length; i2++) {
            const solid = d.solids[i2];
            if (!c.includes(solid)) {
              c.push(solid);
              s = drawSolids3(solid, x, t, z, x2, i, z2, o, seen.size ? seen : null, building, s);
            }
          }
        }
      }
    }
    c.length = 0;
    return s;
  }
  const _e = [];
  const stations = city.t.stations;
  const yaw2 = makeYaw();
  const stations2 = [];
  for (let i = 0; i < stations.rows; i++) {
    const x = stations.xz[2 * i] / 100;
    const z = stations.xz[2 * i + 1] / 100;
    const yaw = stations.yaw[i] * cityNumber4;
    const nearest = graph2.nearest(x, z, 120, yaw2);
    const o = (yaw2.x - x) * Math.cos(yaw) + (yaw2.z - z) * Math.sin(yaw);
    stations2.push({
      index: i,
      name: city.strings[stations.name[i]],
      x,
      y: stations.y[i] / 100,
      z,
      yaw,
      side: nearest && o < 0 ? -1 : 1,
      length: stations.length[i] / 100,
      docks: stations.docks[i],
      edge: stations.edge[i],
    });
  }
  const side2 = {
    a: 0,
    b: 0,
  };
  return {
    data: data2,
    graph: graph2,
    signals,
    stations: stations2,
    groundY,
    // 1 where the ground is drawn as road or the map ends, 0 where it is not, and -1 where the map has
    // not loaded.
    isRoad(x, z) {
      const walker = fn15(x, z);
      if (!walker) {
        return fn4(Math.floor(x / size), Math.floor(z / size)) ? -1 : 1;
      }
      const u = groundHeightOf3(walker.file.t, walker.areas, x, z);
      return u >= 0 && roadGrounds.has(walker.file.t.areas.kind[u]) ? 1 : 0;
    },
    tileData,
    async loadTile(tx, tz) {
      return (await fn12(Math.floor(tx / 8), Math.floor(tz / 8))) ? tileData(tx, tz) : null;
    },
    has: (e, t) => fn4(Math.floor(e / 8), Math.floor(t / 8)),
    keepNear(x, z) {
      for (let tx = Math.floor((x - cityNumber5) / size); tx <= Math.floor((x + cityNumber5) / size); tx++) {
        for (let tz = Math.floor((z - cityNumber5) / size); tz <= Math.floor((z + cityNumber5) / size); tz++) {
          if (!byKey.has(cityOf(tx, tz))) {
            fn12(tx, tz).catch(() => {});
          }
        }
      }
      for (const [n, walker] of byKey) {
        const i = Math.max(walker.px * size - x, 0, x - (walker.px + 1) * size);
        const a = Math.max(walker.pz * size - z, 0, z - (walker.pz + 1) * size);
        if (i * i + a * a < cityValue * cityValue) {
          continue;
        }
        byKey.delete(n);
        byKey2.get(walker)?.forEach(fn9);
        byKey2.delete(walker);
        const o = byKey3.get(walker);
        if (o) {
          fn11(o);
          byKey3.delete(walker);
        }
        walker2 = null;
        for (let i = 0; i < 8; i++) {
          for (let i2 = 0; i2 < 8; i2++) {
            byKey5.delete(cityOf(walker.px * 8 + i, walker.pz * 8 + i2));
          }
        }
      }
    },
    addSolids(tx, tz, walls, decks, gone) {
      const a = cityOf(tx, tz);
      const o = byKey7.get(a);
      if (o?.solids) {
        fn9(o.solids);
      }
      if (o?.decks) {
        fn11(o.decks);
      }
      const s = {
        solids: walls?.length ? solidsOf4(walls) : null,
        decks: decks?.length ? solidsOf(decks) : null,
      };
      if (s.solids) {
        fn8(s.solids);
      }
      if (s.decks) {
        fn10(s.decks);
      }
      if (s.solids || s.decks) {
        byKey7.set(a, s);
      } else {
        byKey7.delete(a);
      }
      if (gone) {
        for (let i = 0; i < gone.length; i++) {
          seen.add(gone[i]);
        }
      }
    },
    attach(e) {
      stream = e;
    },
    liveTile: (e, t) => stream?.liveTile(Math.floor(e / 128), Math.floor(t / 128)),
    settled: (e) => (e !== undefined || byKey4.size === 0) && (stream?.settled(e) ?? true),
    footing(x0, z0, r, footing) {
      const walker = fn15(x0, z0);
      const o = fn22(x0, z0, r + cityNumber);
      let y2;
      let u = -1;
      if (walker) {
        u = groundHeightOf3(walker.file.t, walker.areas, x0, z0);
        y2 = fn18(walker, x0, z0) + groundHeightOf5(walker.file.t, walker.areas, u, x0, z0);
      } else {
        y2 = fn16(x0, z0);
      }
      y2 -= fn17(x0, z0);
      const d = false;
      if (o && (footing2.y >= y2 - 0.02 || y2 > r + 0.5 || d || walker === null)) {
        footing.y = footing2.y;
        footing.nx = footing2.nx;
        footing.ny = footing2.ny;
        footing.nz = footing2.nz;
        const decks = city.t.decks;
        const row = footing2.row - 1;
        const row2 = row >= decks.rows ? row - decks.rows : row >= 0 ? decks.edge[row] - 1 : -1;
        footing.kind = d
          ? 'floor'
          : row < 0
            ? footing2.ny < 0.93
              ? 'stairs'
              : 'deck'
            : row2 >= 0 && graph2.edges[row2].cls <= RoadClass.Service
              ? 'road'
              : 'deck';
        footing.surface =
          row2 >= 0
            ? graph2.edges[row2].surface
            : row >= 0 && decks.kind[row] !== BridgeKind.Road
              ? 'ground.timber'
              : 'ground.concrete';
        return footing;
      }
      let a;
      let b;
      if (walker && walker.cuts === null) {
        const ax = x0 - walker.px * size;
        const az = z0 - walker.pz * size;
        const i = Math.min(7, Math.floor(ax / 128));
        const o = Math.min(7, Math.floor(az / 128));
        doGroundHeight(walker.file.t.terrain.y, o * 8 + i, ax - i * 128, az - o * 128, side2);
        a = side2.a;
        b = side2.b;
      } else {
        a = fn18(walker, x0 + 0.5, z0) - fn18(walker, x0 - 0.5, z0);
        b = fn18(walker, x0, z0 + 0.5) - fn18(walker, x0, z0 - 0.5);
      }
      if (u >= 0 && !isGroundHeight(walker.file.t.areas.kind[u])) {
        const crown = walker.areas.crown;
        const ax = x0 - walker.areas.x0;
        const az = z0 - walker.areas.z0;
        a += crownOf3(crown, ax + 0.5, az) - crownOf3(crown, ax - 0.5, az);
        b += crownOf3(crown, ax, az + 0.5) - crownOf3(crown, ax, az - 0.5);
      }
      const ny = 1 / Math.sqrt(a * a + b * b + 1);
      footing.nx = -a * ny;
      footing.ny = ny;
      footing.nz = -b * ny;
      if (u >= 0) {
        const roadway = walker.file.t.areas.kind[u];
        footing.kind = cityTable[roadway];
        footing.surface = surfaceOf(roadway, walker.file.t.areas.surface[u]);
      } else if (!walker || fn3(x0, z0)) {
        footing.kind = 'walk';
        footing.surface = 'ground.concrete';
        if (walker) {
          y2 += y;
        }
      } else {
        footing.kind = 'water';
        footing.surface = 'ground.sand';
      }
      footing.y = y2;
      return footing;
    },
    push(e, t, make) {
      const x = e.x;
      const z = e.z;
      const y = e.y + (make?.reach ?? 0);
      fn24(e, t, y, 5);
      let s = 0;
      side.mover = null;
      for (let i = 0, a = make?.still ? 0 : movers.near(e.x, e.z, t + 9, list); i < a; i++) {
        const mover = list[i];
        if (!mover.solid || mover === make?.except || y > mover.y + mover.height - 0.15 || y + cityNumber2 < mover.y) {
          continue;
        }
        const a = fn25(e, mover, t);
        if (a > s) {
          s = a;
          side.mover = mover;
        }
      }
      if (s > 0) {
        fn24(e, t, y, 3);
      }
      if (e.y < groundY(e.x, e.z) + 12 && fn23(e.x, e.z) && !fn22(e.x, e.z, e.y + 0.5)) {
        fn26(e);
      }
      const x2 = e.x - x;
      const z2 = e.z - z;
      const depth = Math.hypot(x2, z2);
      if (depth < 0.00001) {
        return null;
      }
      side.nx = x2 / depth;
      side.nz = z2 / depth;
      side.depth = depth;
      return side;
    },
    ledge(x, z, y, sees, ledge) {
      const a = byKey6.get(cityOf(Math.floor(x / 128), Math.floor(z / 128)));
      if (a === undefined) {
        return false;
      }
      let sees2 = sees;
      for (let i = 0; i < a.solids.length; i++) {
        sees2 = drawSolids2(a.solids[i], x, z, sees2, y - 0.7, y + 0.5, ledge);
      }
      return sees2 < sees;
    },
    sweep: (e, t, n, r, i) => fn27(e, i, t, n, i, r, false),
    sees: (e, t) => fn27(e.x, e.y, e.z, t.x, t.y, t.z, true),
    whereabouts: makeWhereabouts3(city, graph2, []),
  };
}
