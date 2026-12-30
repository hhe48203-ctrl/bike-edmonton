// @ts-nocheck
import { turnsValue } from './turns.ts';
import { doStreetSigns2 } from '../signs/street-signs.ts';
import { drawStationNames } from './station-names.ts';
import { benchesTable } from './models/benches.ts';
import { sheltersTable3 } from './models/shelters.ts';
import { survey } from './subway-shapes.ts';
import { subwayEntrancesOf } from './subway-entrances.ts';
import '../places/lookup.ts';
import { outOf } from '../core/make/make.ts';
import { Rows, SignalPhase } from './rows.ts';
import { edmonton } from '../cities/edmonton.ts';
import { shot, signalShapesTable } from './signal-shapes.ts';
import { drawKerbSigns } from './kerb-signs.ts';
import { Spot, spotOf5, spotOf7 } from './spot.ts';
import { EntranceKind, LampKind, Side, Thing } from '../world/schema.ts';
import { inGap } from '../places/gaps.ts';
const builderTable = {
  [LampKind.Cobra]: 'lamp.cobra',
  [LampKind.DoubleCobra]: 'lamp.double',
  [LampKind.Bishop]: 'lamp.bishop',
  [LampKind.Park]: 'lamp.park',
  [LampKind.Shielded]: 'lamp.shielded',
  [LampKind.Lantern]: 'lamp.lantern',
};
const builderTable2 = {
  [LampKind.Cobra]: [2.8, 8.85],
  [LampKind.DoubleCobra]: [2.8, 8.85],
  [LampKind.Bishop]: [1.2, 6.1],
  [LampKind.Park]: [0, 3.4],
  [LampKind.Shielded]: [0.95, 6.1],
  [LampKind.Lantern]: [0.55, 4.75],
};
const rowOf = (e, spot, n) => e.poles.find((pole) => Math.hypot(pole.x - spot.x, pole.z - spot.z) < n);
const builderNumber = 2.4;
const builderOf = (text) => text.replace(/\s*\(.*?\)\s*/g, ' ').trim();
const builderTable3 = {
  [Thing.Lamp](spot, points, n) {
    const sub = builderTable[points.sub] ? points.sub : 0;
    const [i, a] = builderTable2[sub];
    if (!rowOf(n, spot, 0.7)) {
      spot.stand(builderTable[sub]);
      spot.post(sub === LampKind.Bishop ? 0.2 : 0.15);
      for (const t of sub === LampKind.DoubleCobra || sub === LampKind.Lantern ? [1, -1] : [1]) {
        const [o, s] = spot.at(0, i * t);
        n.lamps.push(o, spot.y + a, s, sub);
      }
    }
  },
  [Thing.Signal]: doBuilder,
  [Thing.PedSignal]: doBuilder2,
  [Thing.StopSign](spot) {
    spot.stand('sign.stop');
    spot.post(0.05);
  },
  [Thing.StreetSign]: doBuilder3,
  [Thing.SignPost](spot, points, n) {
    const list = ['', 'oneway', 'oneway.left', 'noentry'][points.sub];
    if (points.sub === 4) {
      spot.stand('sign.bikelane');
      spot.post(0.05);
      return;
    }
    if (!list) {
      return;
    }
    const row = rowOf(n, spot, builderNumber);
    if (row) {
      new Spot(spot.tile, spot.out, row.x, row.z, spot.yaw).stand(
        'plate.' + list,
        0,
        0.1,
        row.tall < 4 ? 2.88 : points.sub === 3 ? 2.15 : 4.3,
      );
    } else {
      spot.stand('sign.' + list);
      spot.post(0.05);
    }
  },
  [Thing.Hydrant](spot) {
    spot.stand(spot.r(1) < 0.8 ? 'hydrant' : 'hydrant.old', 0, 0, 0, (spot.r(2) - 0.5) * 0.3);
    spot.post(0.2, 0.8);
  },
  [Thing.Bin](spot) {
    const t = !spot.roadway(0, 3) && !spot.roadway(0, -3);
    spot.stand(
      spotOf5(
        t
          ? [
              ['bin.park', 3],
              ['bin.bars', 2],
              ['bin.wire', 1],
            ]
          : [
              ['bin.wire', 4],
              ['bin.wire.full', 4],
              ['bin.bars', 3],
              ['bin.slat', 1],
              ['bin.slat.grey', 1],
            ],
        spot.r(1),
      ),
      0,
      0,
      0,
      t ? 0 : spot.r(2) * 6.28,
    );
    spot.post(0.3, 0.9);
  },
  [Thing.Bench]: doBuilder7,
  [Thing.Bollard](spot) {
    spot.stand(
      spotOf5(
        [
          ['bollard', 3],
          ['bollard.steel', 2],
        ],
        ((spot.tile.tx * 31 + spot.tile.tz * 17) % 5) / 5,
      ),
    );
    spot.post(0.11, 0.9);
  },
  [Thing.PostBox](heights) {
    heights.stand(heights.r(1) < 0.72 ? 'postbox' : 'postbox.relay', 0, 0, 0, Math.PI);
    heights.bar(0.3, 0.25, 1.2);
  },
  [Thing.BusStop](sheet, side) {
    if (!side.a) {
      sheet.stand('bus.pole', 0, 0, 0, Math.PI / 2);
      sheet.post(0.05);
      return;
    }
    const z = sheet.roadway(0, 1.5) ? -0.35 : 0;
    sheet.stand(
      spotOf5(
        [
          ['bus.shelter', 1],
          ['bus.shelter.b', 1],
          ['bus.shelter.c', 1],
        ],
        sheet.r(6),
      ),
      0,
      z,
      0,
      0,
      16777215,
    );
    if (sheet.out.lod === 0) {
      const half = sheltersTable3.length / 2;
      const end = z - sheltersTable3.depth / 2;
      doBuilder4(sheet, -half, end, half, end);
      doBuilder4(sheet, half - 0.1, z - 0.6, half - 0.1, z + 0.7);
      doBuilder4(sheet, -half, end, -half, z + 0.5);
    }
    const x = sheltersTable3.length / 2 + 1.6;
    if (!sheet.roadway(x, 0)) {
      sheet.stand('bus.pole', x, 0.25, 0, Math.PI / 2);
      sheet.post(0.05, undefined, x, 0.25);
    }
  },
  [Thing.SubwayEntrance](sheet, t) {
    if (t.sub === EntranceKind.Lift && (sheet.stand('subway.lift', 0, 0, 0, 0, 16777215), sheet.out.lod === 0)) {
      for (const t of [-1, 1]) {
        doBuilder4(sheet, t * 1.15, -1.25, t * 1.15, 1.25);
      }
    }
    if (t.sub === EntranceKind.InBuilding) {
      doBuilder5(sheet, t.name);
    }
  },
  [Thing.BikeRack](spot, side) {
    const n = Math.max(1, Math.round(side.a / 100 / 0.9));
    const thing = spot.r(1) < 0.75 ? 'rack.ring' : 'rack.hoop';
    const i = !spot.roadway(0, 4) && !spot.roadway(0, -4);
    for (let i2 = 0; i2 < n; i2++) {
      const x = (i2 - (n - 1) / 2) * 0.9;
      spot.stand(thing, x, 0, 0, i ? 0 : Math.PI / 2);
      spot.post(0.1, 0.8, x);
    }
  },
  [Thing.Planter](spot) {
    const t = spot.r(1) < 0.4;
    spot.stand(t ? 'planter.round' : 'planter.trough', 0, 0, 0, 0);
    const fn = (thing, x, y, i) => {
      spot.stand(thing, x, 0, y, spot.r(40 + x * 10) * 6.28, 16777215, i);
    };
    if (t) {
      fn(spot.r(4) < 0.6 ? 'shrub.box' : 'shrub.yew', 0, 0.53, 1.15);
      spot.post(0.55, 0.6);
    } else {
      const t = spotOf5(
        [
          ['shrub.grass', 2],
          ['shrub.box', 3],
          ['shrub.yew', 2],
        ],
        spot.r(4),
      );
      for (const r of [-0.5, 0, 0.5]) {
        fn(t, r, 0.47, 0.62 + 0.16 * spot.r(50 + r * 4));
      }
      spot.bar(1, 0.3, 0.6);
    }
  },
  [Thing.Flagpole](spot) {
    spot.stand('flagpole');
    spot.post(0.12);
  },
};
const promise2 = new Set([
  Thing.Planter,
  Thing.BikeRack,
  Thing.Bench,
  Thing.Bin,
  Thing.Bollard,
  Thing.PostBox,
  Thing.BusStop,
  Thing.Flagpole,
]);
const builderOf2 = (tile, x, z) =>
  subwayEntrancesOf(tile).some((e) => {
    const x2 = x - e.x;
    const z2 = z - e.z;
    const a = x2 * Math.sin(e.yaw) - z2 * Math.cos(e.yaw);
    const o = x2 * Math.cos(e.yaw) + z2 * Math.sin(e.yaw);
    return Math.abs(o) < survey.half + 0.6 && a > -survey.top - 1.2 && a < survey.end + 0.6;
  });
const builderTable5 = {
  [Thing.SubwayEntrance]: 1.15,
  [Thing.Planter]: 0.6,
  [Thing.Bin]: 0.35,
  [Thing.BikeRack]: 0.35,
  [Thing.Bench]: 0.4,
  [Thing.BusStop]: 0.3,
};
const builderList = [Thing.Signal, Thing.PedSignal, Thing.StreetSign];
export const builder = {
  owner: 'furniture',
  lods: [0, 1],
  build: buildFurniture,
};
function doBuilder(spot, points, n) {
  const a = points.a;
  const row = rowOf(n, spot, builderNumber);
  const a2 = (points.sub & 1) == 1;
  const spot2 = row ? new Spot(spot.tile, spot.out, row.x, row.z, spot.yaw) : spot;
  const fn = (e, i, a2, phase = SignalPhase.Cars) => {
    const [s, c] = spot2.at(e, i);
    n.rows.add(s, spot2.y + a2, c, spot2.yaw, phase, a, points.b);
  };
  if (a2) {
    const e = spot2.roadway(3.4, 0) || !spot2.roadway(-3.4, 0) ? 1 : -1;
    const roadway = spot2.roadway(e * 11, 0) && spot2.roadway(e * 8, 0);
    const long = roadway ? signalShapesTable.long : signalShapesTable.reach;
    if (!row) {
      spot2.stand('signal.tall');
    }
    spot2.stand(roadway ? 'signal.arm.long' : 'signal.arm', 0, 0, 0, (e * Math.PI) / 2);
    const y = signalShapesTable.y - 0.11;
    const hang = (x, y) => {
      if (edmonton.signals === 'across') {
        spot2.stand('signal.head.across', x, 0, y);
        fn(x, 0, y - shot.hang, SignalPhase.Across);
      } else {
        spot2.stand('signal.head', x, 0, y);
        fn(x, 0, y);
      }
    };
    hang(e * (long - (edmonton.signals === 'across' ? 0.75 : 0.2)), y);
    if (roadway) hang(long * 0.52 * e, y - 0.03);
  } else if (!row) {
    spot2.stand('signal.pole');
  }
  const y = 2.75 + shot.height;
  spot2.stand('signal.head.side', 0, 0.47, y);
  fn(0, 0.47, y);
  if (!row) {
    spot2.post(0.2);
    n.poles.push({
      x: spot2.x,
      z: spot2.z,
      tall: a2 ? signalShapesTable.top : 4.75,
    });
  }
  if (!n.cabinets.has(a) && points.b === 0 && spot2.r(3) < 0.5) {
    n.cabinets.add(a);
    spot2.stand('signal.cabinet', 0, -0.32, 0, Math.PI);
  }
}
function doBuilder2(spot, points, n) {
  const row = rowOf(n, spot, points.sub & 1 ? builderNumber : 0.9);
  const spot2 = row ? new Spot(spot.tile, spot.out, row.x, row.z, spot.yaw) : spot;
  if (!row) {
    spot.stand('signal.short');
    spot.post(0.18);
    n.poles.push({
      x: spot.x,
      z: spot.z,
      tall: 3.1,
    });
  }
  spot2.stand('signal.walk', 0, 0.2, 2.42);
  const [a, o] = spot2.at(0, 0.2);
  n.rows.add(a, spot2.y + 2.42, o, spot.yaw, SignalPhase.Walk, points.a, points.b);
  if (spot2.r(5) < 0.45) {
    spot2.stand('signal.button');
  }
}
function doBuilder3(spot, t, n) {
  const row = rowOf(n, spot, t.sub & 1 ? builderNumber : 0.9);
  let blade = n.blades.find((blade) => Math.hypot(blade.x - spot.x, blade.z - spot.z) < builderNumber);
  if (!blade) {
    n.blades.push(
      (blade = {
        x: spot.x,
        z: spot.z,
        n: 0,
      }),
    );
    if (!row) {
      spot.stand('sign.blades');
      spot.post(0.05);
    }
  }
  drawStationNames(
    row ? new Spot(spot.tile, spot.out, row.x, row.z, spot.yaw) : spot,
    spot.out,
    t.name,
    (row ? (row.tall < 4 ? 2.72 : 4.08) : 2.98) + blade.n++ * 0.262,
  );
}
function doBuilder4(sheet, half, end, half2, end2) {
  const point = sheet.at(half, end);
  const point2 = sheet.at(half2, end2);
  sheet.out.wall(point[0], point[1], point2[0], point2[1], 0.08);
}
function doBuilder5(sheet, text) {
  const n = builderOf(text);
  const r = n && builderOf4(sheet.tile, sheet.x, sheet.z, 8);
  if (!r) {
    return;
  }
  const { x, z, ux, uz } = r;
  const x2 = 0.95;
  const l = 0.12;
  const fn = (e, t) => [x + ux * e - uz * t, z + uz * e + ux * t];
  const street = sheet.tile.street(...fn(0, 0.6));
  const out = outOf(sheet.out, sheet.tile.random('door ' + n), fn(-0.95, l), fn(x2, l), street + 2.75);
  if (sheet.out.lod === 0) {
    out
      .use({
        surface: 'paint.gloss',
        tint: [20, 21, 22],
        wear: 0.25,
      })
      .box(x2, 0, -0.05, x2 * 2, 0.6, 0.098);
  }
  doStreetSigns2(out.at(x2, 0.3, 0), n + '\n', x2 * 2, 0.6);
  for (const t of [-1.18, 1.18]) {
    const [x, y] = fn(t, 0.02);
    sheet.out.stand('subway.globe', x, street + 2.7, y, Math.atan2(-uz, -ux), 1, 16777215);
  }
}
function builderOf4(tile, x, z, r) {
  const { rings, ringPoints } = tile.data.t;
  let o = null;
  let distance = r;
  for (let i = 0; i < rings.rows; i++) {
    for (let point = rings.point[i]; point < rings.point[i + 1]; point++) {
      if (ringPoints.edge[point] !== Side.Street && ringPoints.edge[point] !== Side.Open) {
        continue;
      }
      const point2 = point + 1 < rings.point[i + 1] ? point + 1 : rings.point[i];
      const l = ringPoints.xz[2 * point] / 100;
      const u = ringPoints.xz[2 * point + 1] / 100;
      const d = ringPoints.xz[2 * point2] / 100 - l;
      const f = ringPoints.xz[2 * point2 + 1] / 100 - u;
      const distance2 = Math.hypot(d, f);
      if (distance2 < 3) {
        continue;
      }
      const distance3 = Math.min(distance2 - 1.4, Math.max(1.4, ((x - l) * d + (z - u) * f) / distance2));
      const x2 = l + (d * distance3) / distance2;
      const z2 = u + (f * distance3) / distance2;
      const distance4 = Math.hypot(x2 - x, z2 - z);
      if (distance4 < distance) {
        distance = distance4;
        o = {
          x: x2,
          z: z2,
          ux: d / distance2,
          uz: f / distance2,
        };
      }
    }
  }
  return o;
}
function doBuilder6(sheet, text) {
  const n = builderOf(text);
  if (!n) {
    return;
  }
  const r = survey.half + survey.kerb / 2 + 0.07;
  const random = sheet.tile.random('station ' + n);
  const text2 = n + '\n';
  const fn = (t, n, r, o, height) => {
    const point = sheet.at(t, n);
    const point2 = sheet.at(r, o);
    const distance = Math.hypot(point[0] - point2[0], point[1] - point2[1]);
    const out = outOf(sheet.out, random, point, point2, sheet.y + 1.2 - height);
    if (sheet.out.lod === 0) {
      out
        .use({
          surface: 'paint.gloss',
          tint: [20, 21, 22],
          wear: 0.25,
        })
        .box(distance / 2, 0, -0.014, distance, height, 0.024);
    }
    doStreetSigns2(out.at(distance / 2, height / 2, 0), text2, distance, height);
  };
  fn(-r, 1.3, -r, -0.5, 0.52);
  fn(r, -0.5, r, 1.3, 0.52);
  const s = survey.end + survey.kerb / 2 + 0.07;
  fn(r - 0.1, s, -r + 0.1, s, 0.52);
}
function doBuilder7(e, side) {
  const roadway = e.roadway(0, 3) || e.roadway(0, -3);
  const thing = !roadway
    ? 'bench.park'
    : spotOf5(
        [
          ['bench.city', 3],
          ['bench.plain', 1],
        ],
        e.r(1),
      );
  const i = benchesTable[thing];
  const a = Math.max(1, Math.min(12, Math.round((side.a / 100 || 1.9) / i)));
  for (let i2 = 0; i2 < a; i2++) {
    e.stand(thing, (i2 - (a - 1) / 2) * i);
  }
  if (thing !== 'bench.city') {
    e.stand(thing + '.end', (-a / 2) * i);
  }
  e.bar(a * i - 0.4, 0.28, 0.85);
}
function isBuilder(tile, x, z) {
  const points = tile.data.t.points;
  const fn = (e, r, i, a) => {
    const x2 = x - e;
    const z2 = z - r;
    if (Math.abs(x2) > 45 || Math.abs(z2) > 45) {
      return false;
    }
    const c = x2 * Math.sin(i) - z2 * Math.cos(i);
    const l = x2 * Math.cos(i) + z2 * Math.sin(i);
    return Math.abs(c) < a * 0.4 + 1.2 && l > -3.2 && l < 3.2;
  };
  for (let i = 0; i < points.rows; i++) {
    if (
      points.kind[i] === Thing.Dock &&
      fn(points.xz[2 * i] / 100, points.xz[2 * i + 1] / 100, (points.yaw[i] * Math.PI) / 32768, points.b[i])
    ) {
      return true;
    }
  }
  for (let i = 0; i < turnsValue.length; i += 4) {
    if (fn(turnsValue[i], turnsValue[i + 1], (turnsValue[i + 2] * Math.PI) / 180, turnsValue[i + 3])) {
      return true;
    }
  }
  return false;
}
function doBuilder8(sheet, text) {
  sheet.stand('subway.stair', 0, 0, 0, 0, 16777215);
  doBuilder6(sheet, text);
  if (sheet.out.lod > 0) {
    return;
  }
  const half = survey.half + 0.12;
  doBuilder4(sheet, -half, -survey.top, -half, survey.end);
  doBuilder4(sheet, half, -survey.top, half, survey.end);
  doBuilder4(sheet, -half, survey.end, half, survey.end);
  doBuilder4(sheet, -half, -survey.top + 0.5, half, -survey.top + 0.5);
}
function buildFurniture(tile, out) {
  const points = tile.data.t.points;
  const r = {
    rows: new Rows(),
    poles: [],
    blades: [],
    cabinets: new Set(),
    lamps: [],
  };
  const fn = (a) => {
    const x = points.xz[2 * a] / 100;
    const z = points.xz[2 * a + 1] / 100;
    const c = points.kind[a];
    // The map can hold kinds of things this game has no name for.
    if (!(c in Thing) || inGap(x, z, Thing[c])) {
      return;
    }
    const fn = builderTable3[c];
    const yaw = (points.yaw[a] * Math.PI) / 32768;
    if (!fn || (c !== Thing.Signal && builderOf2(tile, x, z)) || (promise2.has(c) && isBuilder(tile, x, z))) {
      return;
    }
    const point =
      c === Thing.SubwayEntrance && points.sub[a] === EntranceKind.InBuilding
        ? [x, z]
        : spotOf7(tile, x, z, yaw, builderTable5[c] ?? 0.25);
    if (point) {
      fn(
        new Spot(tile, out, point[0], point[1], yaw),
        {
          sub: points.sub[a],
          a: points.a[a],
          b: points.b[a],
          name: tile.data.strings[points.name[a]],
        },
        r,
      );
    }
  };
  for (const e of [1, 0]) {
    for (let i = 0; i < points.rows; i++) {
      if (points.kind[i] === Thing.Signal && (points.sub[i] & 1) === e) {
        fn(i);
      }
    }
  }
  for (const e of builderList.slice(1)) {
    for (let i = 0; i < points.rows; i++) {
      if (points.kind[i] === e) {
        fn(i);
      }
    }
  }
  for (let i = 0; i < points.rows; i++) {
    if (!builderList.includes(points.kind[i])) {
      fn(i);
    }
  }
  for (const { x, z, yaw, name } of subwayEntrancesOf(tile)) {
    doBuilder8(new Spot(tile, out, x, z, yaw), name);
  }
  const done = r.rows.done();
  if (done) {
    out.keep(done);
  }
  if (r.lamps.length) {
    out.keep(new Float32Array(r.lamps));
  }
  drawKerbSigns(tile, out);
}
