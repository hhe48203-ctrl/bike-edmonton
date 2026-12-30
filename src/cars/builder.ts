// @ts-nocheck
import { edmonton } from '../cities/edmonton.ts';
import { Ground, ParkedKind, Thing } from '../world/schema.ts';
import { groundHeight } from '../street/ground-height.ts';
import { KerbUse, kerbUseOf } from '../street/kerb-use.ts';
import '../places/lookup.ts';
import { turnsList, turnsValue } from '../props/turns.ts';
import { kindsList, kindsList2, kindsList3 } from './kinds.ts';
import { shadeOf, taxiBodies, tintOf } from './colours.ts';
import { yawOf } from './packing.ts';
import { sizesTable } from './sizes.ts';
import { inGap } from '../places/gaps.ts';

const taxis = edmonton.taxis;

const builderNumber = (Math.PI * 2) / 65536;
const builderOf = (body) => taxiBodies[body] ?? body;
export const builder = {
  owner: 'cars',
  lods: [0, 1],
  build(e, sheet) {
    const points = e.data.t.points;
    const list = [];
    const list2 = [];
    const list3 = [];
    const fn = (x, z, n, long, wide) =>
      list3.push({
        body: 'sedan',
        x,
        z,
        fx: Math.sin(n),
        fz: -Math.cos(n),
        long,
        wide,
        shade: -1,
      });
    for (let i = 0; i < points.rows; i++) {
      if (points.kind[i] === Thing.Dock) {
        fn(points.xz[i * 2] / 100, points.xz[i * 2 + 1] / 100, points.yaw[i] * builderNumber, points.b[i] * 0.8 + 3, 9);
      }
    }
    const fn2 = (t, n, r) => t > e.x0 - r && n > e.z0 - r && t < e.x0 + 128 + r && n < e.z0 + 128 + r;
    for (let i = 0; i < turnsValue.length; i += 4) {
      if (fn2(turnsValue[i], turnsValue[i + 1], 60)) {
        fn(turnsValue[i], turnsValue[i + 1], (turnsValue[i + 2] * Math.PI) / 180, turnsValue[i + 3] * 0.8 + 3, 9);
      }
    }
    for (let i = 0; i < turnsList.length; i += 2) {
      if (fn2(turnsList[i], turnsList[i + 1], 2)) {
        fn(turnsList[i], turnsList[i + 1], 0, 1.6, 1.6);
      }
    }
    for (let i = 0; i < points.rows; i++) {
      if (
        points.kind[i] !== Thing.ParkedCar ||
        points.sub[i] === ParkedKind.Corral ||
        kerbUseOf(e.data, i) !== KerbUse.Car
      ) {
        continue;
      }
      const x = points.xz[i * 2] / 100;
      const z = points.xz[i * 2 + 1] / 100;
      const random = e.random(points.xz[i * 2] * 7919 + points.xz[i * 2 + 1]);
      if (inGap(x, z, 'ParkedCar')) {
        continue;
      }
      const d = points.sub[i] === ParkedKind.Loading;
      const p = (points.a[i] || 560) / 100;
      if (!random.chance(d ? 0.6 : 0.8)) {
        continue;
      }
      const chance = random.chance((d ? 0.02 : 0.03) * taxis);
      const h = chance ? kindsList3 : d ? kindsList2 : kindsList;
      const g = points.yaw[i] * builderNumber + random.between(-0.025, 0.025);
      const fx = Math.sin(g);
      const fz = -Math.cos(g);
      let body = null;
      for (let i = 0; i < 12 && !body; i++) {
        const body2 = builderOf2(h, random());
        const n = builderOf(body2);
        if (!(
          sizesTable[body2][0] > p + 0.2 ||
          (i < 9 &&
            list.some((walker) => builderOf(walker.body) === n && (walker.x - x) ** 2 + (walker.z - z) ** 2 < 289))
        )) {
          body = body2;
        }
      }
      if (!body) {
        continue;
      }
      const [long, wide, S] = sizesTable[body];
      const C = Math.max(0, p - long) * 0.4;
      const w = random.between(-C, C);
      const T = random.between(-0.12, 0.1);
      const x2 = x + fx * w - fz * T;
      const z2 = z + fz * w + fx * T;
      if (isBuilder(e.data, x2, z2, fx, fz, long, wide)) {
        continue;
      }
      let tint = tintOf(body, random());
      for (let i = 0; i < 5 && !chance; i++) {
        const shade = shadeOf(tint);
        if (
          list.filter((t) => t.shade === shade && (t.x - x2) ** 2 + (t.z - z2) ** 2 < 196).length <
          (shade === 0 ? 3 : 2)
        ) {
          break;
        }
        tint = tintOf(body, random());
      }
      const view = {
        body,
        x: x2,
        z: z2,
        fx,
        fz,
        long,
        wide,
        shade: shadeOf(tint),
      };
      if (list.some((view2) => builderOf3(view, view2)) || list3.some((view2) => builderOf3(view, view2))) {
        continue;
      }
      list.push(view);
      const long2 = long * 0.3;
      const street = e.street(x2 + fx * long2, z2 + fz * long2);
      const street2 = e.street(x2 - fx * long2, z2 - fz * long2);
      const random2 = random() ** 2 * 0.8;
      sheet.stand(
        'car.' + body,
        x2,
        (street + street2) / 2,
        z2,
        yawOf(g, Math.atan2(street - street2, 2 * long2), random2),
        1,
        tint,
      );
      if (sheet.lod > 0) {
        continue;
      }
      list2.push(x2, z2, fx, fz, wide / 2, long / 2, S);
      const te = (long - wide) / 2;
      sheet.wall(x2 - fx * te, z2 - fz * te, x2 + fx * te, z2 + fz * te, wide / 2, S);
    }
    if (list2.length) {
      sheet.keep(Float32Array.from(list2));
    }
  },
};
function builderOf2(list, random) {
  let random2 = random * list.reduce((sum, point) => sum + point[1], 0);
  for (const [t, r] of list) {
    if ((random2 -= r) < 0) {
      return t;
    }
  }
  return list[0][0];
}
function builderOf3(view, view2) {
  const x = view2.x - view.x;
  const z = view2.z - view.z;
  const i = Math.abs(view.fx * view2.fx + view.fz * view2.fz);
  const a = Math.abs(view.fx * view2.fz - view.fz * view2.fx);
  const fn = (view, side) =>
    Math.abs(x * view.fx + z * view.fz) > (view.long + i * side.long + a * side.wide) / 2 ||
    Math.abs(z * view.fx - x * view.fz) > (view.wide + i * side.wide + a * side.long) / 2;
  return !fn(view, view2) && !fn(view2, view);
}
function isBuilder(data, x, z, fx, fz, long, wide) {
  for (let s = -1; s <= 1; s++) {
    for (let c = -1; c <= 1; c++) {
      const ax = x + (fx * s * long - fz * c * wide) * 0.46;
      const az = z + (fz * s * long + fx * c * wide) * 0.46;
      if (ax < data.x0 || az < data.z0 || ax > data.x0 + 128 || az > data.z0 + 128) {
        continue;
      }
      const d = groundHeight(data, ax, az);
      if (d < 0) {
        return true;
      }
      const f = data.t.areas.kind[d];
      if (
        f === Ground.BikeLane ||
        f === Ground.Path ||
        (c === 0 && f !== Ground.Roadway && f !== Ground.Parking && f !== Ground.BusLane)
      ) {
        return true;
      }
    }
  }
  return false;
}
