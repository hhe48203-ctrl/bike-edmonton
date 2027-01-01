// @ts-nocheck
import { edmonton } from '../cities/edmonton.ts';
import { Vector3 } from 'three/webgpu';
import { inSlices, runToEnd } from '../core/work.ts';
import { STEP } from '../core/lift.ts';
import { lookupOf8 } from '../places/lookup.ts';
import { roadUsersOf } from './road-users.ts';
import { from as from2, from2 as from2_2 } from '../cars/mover.ts';
import { makeLanes2 } from './lanes.ts';
import { undrawn } from './undrawn-lanes.ts';
import { spacingOf } from './spacing.ts';
import { clamp, makePieces, piecesOf } from './pieces.ts';
import { Movers } from './movers.ts';
import { makeDrivers } from './drivers.ts';
import { from } from '../cars/kinds.ts';
import { keepIn, makeRooms, shapeOf } from './keep-to-road.ts';

const taxis = edmonton.taxis;
const buses = edmonton.buses;

const trafficNumber = 265;
const trafficNumber2 = 320;
const trafficNumber3 = 55;
const trafficNumber4 = 46;
const trafficNumber5 = 190;
const trafficNumber6 = 60;
const trafficNumber7 = 430;
const trafficNumber8 = 5;
const trafficNumber9 = 9;
const trafficNumber10 = 7;
// Lanes and turns measured in one step, at most. Vehicles look far enough ahead to wait their turn.
const MEASURES = 4;
// The least a vehicle must be able to move over to pull up. Without that much road it drives on.
const ASIDE = 0.5;
export const lanesOfCity = ({ world }) =>
  makeLanes2(world.graph, world.data.city.t.nodes.flags, world.groundY, undrawn);
export function makeTraffic(ctx, fn, lanes) {
  const { world, movers, rider, clock, bus, camera } = ctx;
  const { graph, signals } = world;
  const random = ctx.random('traffic');
  const flags = world.data.city.t.nodes.flags;
  const rooms = makeRooms(world.isRoad);
  const fn2 = (e) => graph.nodes[e].signal;
  const driver = roadUsersOf(lanes, signals, movers, rider, random, () => clock.now, fn2);
  const runners = Array.from(
    {
      length: 200,
    },
    () => new Movers(),
  );
  const cars = Math.min(158, ctx.quality.cars);
  const _ = Math.min(40, Math.round(ctx.quality.cars * 0.16));
  const v = {
    y: 0,
    surface: '',
    kind: 'road',
    nx: 0,
    ny: 1,
    nz: 0,
  };
  const on = {
    edge: 0,
    s: 0,
    offset: 0,
    x: 0,
    y: 0,
    z: 0,
    yaw: 0,
    distance: 0,
  };
  const z = makePieces();
  const vector3 = new Vector3();
  const vector3_2 = new Vector3();
  const list = [];
  const list2 = [];
  driver.honk = (e, long) => {
    if (e.mover) {
      bus.send('horn', {
        mover: e.mover,
        long,
      });
    }
  };
  const T = {
    x: 0,
    z: 0,
  };
  const list3 = [];
  const list4 = [];
  let O = 0;
  const list5 = [];
  const list6 = [];
  let j = 0;
  const M = {
    x: 1000000000,
    z: 1000000000,
  };
  function fn3() {
    const t = rider.state !== 'above';
    const at = t ? rider.at : (ctx.eye ?? camera.position);
    const yaw = t ? rider.yaw : 0;
    const a = t ? trafficNumber3 : 0;
    T.x = at.x + Math.sin(yaw) * a;
    T.z = at.z - Math.cos(yaw) * a;
  }
  const byKey = new Map();
  function fn4(e) {
    let clamp2 = byKey.get(e.id);
    if (clamp2 === undefined) {
      e.path.at(e.length / 2, 0, z);
      byKey.set(e.id, (clamp2 = clamp(lookupOf8(z.x, z.z)?.mood?.traffic ?? 1, 0.2, 1.6)));
    }
    return clamp2;
  }
  const fn5 = (e) =>
    e.inner || e.length < 12
      ? 0
      : e.use === 'bus'
        ? e.length / 330
        : (fn4(e) * e.length * (0.3 + e.edge.cars * 1.4)) / trafficNumber4;
  function fn6() {
    if (!(Math.hypot(T.x - M.x, T.z - M.z) < 40)) {
      M.x = T.x;
      M.z = T.z;
      list3.length = list4.length = list5.length = list6.length = 0;
      O = j = 0;
      for (let i = 0, within = graph.within(T.x, T.z, trafficNumber, list2); i < within; i++) {
        for (const t of lanes.of(list2[i])) {
          const e = fn5(t);
          if (e > 0) {
            list3.push(t);
            list4.push(e);
            O += e;
          }
        }
        for (const t of lanes.of(list2[i], true)) {
          if (t.length < 12) {
            continue;
          }
          const e = (t.length * (t.edge.bike === 'none' ? 0.25 : 1.2)) / trafficNumber5;
          list5.push(t);
          list6.push(e);
          j += e;
        }
      }
    }
  }
  function seen(e, t, r) {
    const position = camera.position;
    const elements = camera.matrixWorld.elements;
    const o = e - position.x;
    const c = r - position.z;
    const distance = Math.hypot(o, c);
    return distance < 30
      ? true
      : (-o * elements[8] - c * elements[10]) / (distance * Math.max(0.2, Math.hypot(elements[8], elements[10]))) <
            0.35 && distance > 55
        ? false
        : (vector3.copy(position), vector3_2.set(e, t + 1.2, r), world.sees(vector3, vector3_2) >= 0.995);
  }
  const edge = {
    cars: 0,
    bikes: 0,
  };
  function put(e, s, model, siren = false) {
    const a = e.use === 'bike';
    const o = a ? 160 : 0;
    const s2 = a ? 160 + _ : 160;
    let c = -1;
    for (let e = o; e < s2; e++) {
      if (!runners[e].live) {
        c = e;
        break;
      }
    }
    if (c < 0) {
      return null;
    }
    const runner = runners[c];
    const runner2 = a ? _e : from[model];
    const f = runner2.length / 2 - runner2.front;
    const g = runner2.length / 2 + runner2.front;
    let v = (fn2(e.to) ? e.stop : e.length) - s - f;
    let speed = e.speed * 0.7;
    for (const who of e.on) {
      if (who.s >= s) {
        if ((v = Math.min(v, who.s - who.tail - s - f)) < 2.5) {
          return null;
        }
      } else if (s - g - who.s - who.nose < 2.5 + who.speed * 2) {
        return null;
      }
    }
    speed = Math.min(speed, Math.sqrt(2.2 * Math.max(0, v - 2)));
    e.path.at(s - runner2.front, 0, z);
    for (let i = 0, t = movers.near(z.x, z.z, runner2.length / 2 + 8, list); i < t; i++) {
      const mover = list[i];
      const x = mover.x - z.x;
      const z2 = mover.z - z.z;
      const i2 = Math.abs(x * Math.sin(z.yaw) - z2 * Math.cos(z.yaw));
      const cos = Math.abs(Math.cos(mover.yaw - z.yaw));
      const o = Math.abs(x * Math.cos(z.yaw) + z2 * Math.sin(z.yaw));
      if (
        i2 < runner2.length / 2 + mover.halfLength * cos + mover.halfWidth * (1 - cos) + 1.5 &&
        o < runner2.width / 2 + mover.halfWidth * cos + mover.halfLength * (1 - cos) + 0.2
      ) {
        return null;
      }
    }
    runner.live = true;
    runner.use = e.use;
    runner.siren = siren;
    runner.model = model;
    runner.seed = random();
    runner.turn++;
    runner.length = runner2.length;
    runner.width = runner2.width;
    runner.height = runner2.height;
    runner.front = runner2.front;
    runner.rear = runner2.rear;
    runner.shape = shapeOf(runner2.width, runner2.front - runner2.rear);
    runner.last = null;
    runner.route.length = 0;
    runner.route.push(e);
    e.on.push(runner);
    runner.s = s;
    runner.off = runner.offTo = a
      ? clamp(runner.seed - 0.5, -0.3, 0.3) * e.width * 0.5
      : clamp(
          (runner.seed - 0.5) * (runner.width < 2.1 ? 0.5 : 0),
          -driver.berth(runner, e, -1),
          driver.berth(runner, e, 1),
        );
    if (!a) {
      rooms.prepare(e, runner.shape, s - 12, s + 12);
      runner.off = runner.offTo = keepIn(runner, runner.off);
    }
    runner.haste = 0.84 + random() * 0.26;
    runner.speed = speed;
    runner.accel = runner.accelTo = 0;
    runner.offSpeed = 0;
    runner.waited = runner.parked = runner.age = runner.side = runner.changed = 0;
    runner.held = 'none';
    runner.zip = null;
    runner.signal = 0;
    runner.braking = false;
    runner.horned = 4 + random() * 20;
    runner.passed = false;
    runner.roll = runner.tip = runner.pitch = runner.steer = runner.lean = runner.foot = 0;
    runner.rolled = random() * 10;
    runner.crank = random() * 6;
    runner.settle();
    fn14(runner);
    runner.keep();
    const x = a ? 'cyclist' : runner2.kind === 'taxi' ? 'taxi' : runner2.kind;
    const mover = (runner.mover = movers.add(x));
    driver.drives.set(mover, runner);
    mover.halfLength = runner2.length / 2;
    mover.halfWidth = runner2.width / 2;
    mover.height = runner2.height;
    mover.solid = true;
    mover.engine = !a;
    mover.siren = siren;
    fn16(runner);
    if (a) {
      edge.bikes++;
    } else {
      edge.cars++;
    }
    return runner;
  }
  function remove(e) {
    if (e.siren) {
      bus.send('siren', {
        mover: e.mover,
        on: false,
      });
      if (driver.siren === e) {
        driver.siren = null;
      }
    }
    driver.forget(e);
    movers.remove(e.mover);
    e.mover = null;
    e.live = false;
    if (e.use === 'bike') {
      edge.bikes--;
    } else {
      edge.cars--;
    }
  }
  function fn7(e) {
    const cars = e.edge.cars;
    const random2 = random();
    if (e.use === 'bus') {
      return spacingOf('bus', random());
    }
    if (e.edge.cls > 0) {
      if (random2 < taxis * (0.1 + 0.24 * cars)) {
        return spacingOf('taxi', random());
      }
      if (buses ? random2 > 1 - buses && e.edge.width > 9 : random2 > 0.985 && e.rank === 0 && e.edge.width > 12) {
        return spacingOf('bus', random());
      }
      if (random2 > 0.945 && e.width > 2.85) {
        return spacingOf('truck', random());
      }
      if (random2 > 0.86) {
        return spacingOf('van', random());
      }
    }
    return spacingOf('car', random());
  }
  function fn8(list, list2, n) {
    let random2 = random() * n;
    for (let i = 0; i < list.length; i++) {
      if ((random2 -= list2[i]) <= 0) {
        return list[i];
      }
    }
    return null;
  }
  const fn9 = (e, t) => runToEnd(fn10(e, t));
  function* fn10(e, n) {
    fn6();
    const cars2 = Math.min(cars, Math.round(O));
    const o = fn() ? Math.min(_, Math.round(j)) : 0;
    for (let i = 0; i < e && (edge.cars < cars2 || edge.bikes < o); i++) {
      if ((i & 15) == 15) {
        yield;
      }
      const e = edge.cars >= cars2 || (edge.bikes < o && random() < 0.2);
      const s = e ? fn8(list5, list6, j) : fn8(list3, list4, O);
      if (!s || s.calm > clock.now || (s.on.length > 1 + 1.5 * fn5(s) && !e)) {
        continue;
      }
      const x = 5 + random() * (s.stop - 6);
      s.path.at(x, 0, z);
      if (
        Math.hypot(z.x - T.x, z.z - T.z) > trafficNumber ||
        x < 4 ||
        (n ? seen(z.x, z.y, z.z) : Math.hypot(z.x - rider.at.x, z.z - rider.at.z) < 9)
      ) {
        continue;
      }
      const l = e ? 0 : fn7(s);
      if (!e && from[l].length > 7 && s.length < 40) {
        continue;
      }
      const put2 = put(s, e ? x : Math.max(x, from[l].length), l);
      if (!put2 || e || n) {
        continue;
      }
      const kind = from[l].kind;
      if (
        s.of > 1 &&
        s.rank === 0 &&
        s.edge.cls > 0 &&
        s.right > 0 &&
        x < s.stop - 22 &&
        x > 14 &&
        (kind === 'truck' || kind === 'van' || kind === 'taxi') &&
        random() < 0.22
      ) {
        const aside = keepIn(put2, Math.max(0, (s.width - put2.width) / 2 + s.right * 0.6));
        if (aside < ASIDE) {
          continue;
        }
        put2.parked = kind === 'taxi' ? 12 + random() * 20 : 60 + random() * 120;
        put2.off = put2.offTo = aside;
        put2.speed = 0;
        put2.settle();
        put2.keep();
        fn16(put2);
      }
    }
  }
  const list7 = [];
  let le = 0;
  function fn11(x, z, n, r) {
    for (const e of list7) {
      e.calm = 0;
    }
    list7.length = 0;
    le = r;
    if (!graph.nearest(x, z, 40, on, (e) => lanes.of(e.index).length > 0)) {
      return;
    }
    const i = Math.cos(on.yaw - n) >= 0 ? 1 : -1;
    const list = lanes.of(on.edge);
    const s = list.find((strip) => strip.dir === i) ?? list[0];
    let l = trafficNumber7;
    let after = s;
    let d = 0;
    while (after && l > 0 && d++ < 12) {
      for (const strip of lanes.of(after.edge.index)) {
        if (strip.dir === after.dir) {
          strip.calm = clock.now + 1000000;
          list7.push(strip);
        }
      }
      l -= after.length + 15;
      let out = null;
      for (const out2 of lanes.onward(after)) {
        if (!out || Math.abs(out2.turn) < Math.abs(out.turn)) {
          out = out2;
        }
      }
      after = out ? out.after : null;
    }
  }
  function fn12() {
    for (const e of list7) {
      e.calm = 0;
    }
    list7.length = 0;
  }
  let fy = 0;
  let by = 0;
  const z2 = makePieces();
  function fn13(e) {
    const x = e.x - rider.at.x;
    const z = e.z - rider.at.z;
    const y = e.at.y;
    const piece = e.piece;
    const bridge = piece.bend ? piece.before.edge.bridge || piece.after.edge.bridge : piece.edge.bridge;
    let y2 = y;
    if (bridge) {
      z2.piece = e.at.piece;
      y2 = piece.path.at(e.s - e.front + e.rear, 0, z2).y;
    }
    if (x * x + z * z < 16900) {
      fy = world.footing(e.fx, e.fz, y, v).y;
      by = world.footing(e.bx, e.bz, y2, v).y;
      if (bridge) {
        if (fy < y - 1) {
          fy = y;
        }
        if (by < y2 - 1) {
          by = y2;
        }
      }
    } else if (bridge) {
      fy = y;
      by = y2;
    } else {
      fy = world.groundY(e.fx, e.fz) + 0.05;
      by = world.groundY(e.bx, e.bz) + 0.05;
    }
  }
  function fn14(egg) {
    fn13(egg);
    egg.fy = fy;
    egg.by = by;
    fn15(egg);
  }
  function fn15(runner) {
    const front = runner.front - runner.rear;
    const n = (runner.fy - runner.by) / front;
    runner.y = runner.by + n * -runner.rear;
    runner.pitch = Math.atan(n) + (runner.use === 'bike' ? 0 : clamp(runner.accel, -5, 3) * 0.0055);
  }
  const _e = {
    length: 1.75,
    width: 0.55,
    height: 1.75,
    front: 0.62,
    rear: -0.43,
  };
  function fn16(e) {
    const mover = e.mover;
    mover.x = e.x;
    mover.y = e.y;
    mover.z = e.z;
    mover.yaw = e.yaw;
    mover.speed = e.speed;
    mover.braking = e.braking;
  }
  let B = 0;
  let ye = false;
  let be = false;
  const list8 = new Float64Array(runners.length * 2);
  const list9 = new Float64Array(runners.length);
  function fn17(runner, t, r, i, a) {
    if (runner.use !== 'bike') {
      rooms.look(runner);
    }
    if ((B + t) % i === 0 && (driver.think(runner, i * r), runner.speed > 0)) {
      fn13(runner);
      const o = i * r;
      const s = clamp((fy - by) / (runner.front - runner.rear), -0.2, 0.2) * runner.speed * o;
      const high = 0.06 + runner.speed * 0.06;
      list8[2 * t] = clamp((fy - runner.fy) / o, -high, high) + s / o;
      list8[2 * t + 1] = clamp((by - runner.by) / o, -high, high) + s / o;
      if (a < 4900 && runner.use !== 'bike') {
        const r = (Math.cos(runner.yaw) * runner.width) / 2;
        const i = (Math.sin(runner.yaw) * runner.width) / 2;
        const y = world.footing(runner.x - r, runner.z - i, runner.y, v).y;
        const y2 = world.footing(runner.x + r, runner.z + i, runner.y, v).y;
        list9[t] = clamp((y - y2) / runner.width, -0.06, 0.06);
      }
    }
    runner.tip += (list9[t] - runner.tip) * Math.min(1, r * 4);
    runner.advance(r);
    if (runner.speed > 0) {
      runner.fy += list8[2 * t] * r;
      runner.by += list8[2 * t + 1] * r;
    }
    fn15(runner);
    if (runner.use === 'bike' && runner.speed > 0.5 && runner.accelTo > -0.4) {
      runner.crank += (runner.speed * r) / 0.9;
    }
    runner.age += r;
  }
  let prev = null;
  function restart(e, t, n, r = false) {
    const prev2 = (prev = fn19(e, t, n));
    if (r) {
      inSlices(
        (function* () {
          while (prev === prev2) {
            if (prev2.next().done) {
              prev = null;
              return;
            }
            yield;
          }
        })(),
      );
    } else {
      fn18();
    }
  }
  function fn18() {
    if (prev) {
      runToEnd(prev);
    }
    prev = null;
  }
  function* fn19(t, n, i) {
    for (const runner of runners) {
      if (runner.live) {
        remove(runner);
      }
    }
    driver.siren = null;
    be = false;
    ye = true;
    M.x = 1000000000;
    const a = ctx.options.shot !== null && ctx.options.get('ride') !== '1';
    T.x = t + Math.sin(i) * trafficNumber3;
    T.z = n - Math.cos(i) * trafficNumber3;
    if (a) {
      fn12();
      le = 0;
    } else {
      fn11(t, n, i, trafficNumber6);
    }
    driver.riding = false;
    movers.index?.();
    yield* fn10(3000, false);
    const o = 1 / 24;
    for (let i = 0; i < trafficNumber10 / o; i++) {
      B++;
      rooms.begin(Infinity);
      for (let i = 0; i < runners.length; i++) {
        if (runners[i].live) {
          fn17(runners[i], i, o, 2, 1000000000);
          fn20(runners[i]);
          if ((i & 63) == 63) {
            yield;
          }
        }
      }
      yield;
    }
    for (let i = 0; i < runners.length; i++) {
      const runner = runners[i];
      if (runner.live) {
        fn14(runner);
        runner.turn++;
        runner.keep();
        fn16(runner);
      }
    }
  }
  function fn20(who) {
    const route = who.route[who.route.length - 1];
    if (who.route.length > 1 || !route || who.s < route.length) {
      return false;
    }
    remove(who);
    return true;
  }
  const ke = makeDrivers({
    ctx,
    lanes,
    driver,
    put,
    seen,
    remove,
  });
  return {
    runners,
    restart,
    land(t, n, r) {
      fn18();
      const distance = Math.hypot(t - T.x, n - T.z);
      const a = ctx.options.get('keep') === '1';
      if (!(ye && a && distance < 400)) {
        if (!ye || distance > 90 || ctx.options.shot !== null) {
          restart(t, n, r, rider.state === 'above' && ctx.options.shot === null);
        } else {
          be = false;
          fn11(t, n, r, trafficNumber6);
          for (const runner of runners) {
            if (
              runner.live &&
              ((runner.x - t) ** 2 + (runner.z - n) ** 2 < 144 ||
                (runner.lane.calm > 0 && (runner.x - t) ** 2 + (runner.z - n) ** 2 < 4900))
            ) {
              remove(runner);
            }
          }
        }
      }
    },
    callSiren: () => ke.call(),
    ground(e, t, n) {
      for (const runner of runners) {
        if (runner.live && runner.x > e - 8 && runner.x < e + n + 8 && runner.z > t - 8 && runner.z < t + n + 8) {
          fn14(runner);
          runner.keep();
        }
      }
    },
    stats: () => ({
      cars: edge.cars,
      cyclists: edge.bikes,
    }),
    step() {
      if (!ye || prev) {
        return;
      }
      B++;
      rooms.begin(MEASURES);
      const riding =
        rider.state === 'riding' ||
        rider.state === 'mounting' ||
        rider.state === 'docking' ||
        rider.state === 'walking';
      driver.riding = riding;
      if (rider.state === 'riding') {
        if (!be) {
          be = true;
          if (le > 0) {
            fn11(rider.at.x, rider.at.z, rider.yaw, trafficNumber6);
          }
        }
        if (le > 0) {
          le -= STEP;
          if (B % 60 == 0 && rider.speed > 2) {
            fn21();
          }
          if (le <= 0) {
            fn12();
          }
        }
        ke.step(STEP);
      }
      if (B % 30 == 0) {
        fn3();
        fn9(6, true);
      }
      for (let i = 0; i < runners.length; i++) {
        const runner = runners[i];
        if (!runner.live) {
          continue;
        }
        runner.keep();
        const x = runner.x - rider.at.x;
        const z = runner.z - rider.at.z;
        const a = x * x + z * z;
        fn17(runner, i, STEP, a < 3600 ? trafficNumber8 : trafficNumber9, a);
        fn16(runner);
        if (!fn20(runner) && (B + i * 7) % 90 == 0) {
          const distance = Math.hypot(runner.x - T.x, runner.z - T.z);
          const n = runner.waited > 50 && runner.held !== 'light' && runner.parked <= 0;
          if (
            (distance > (runner.siren ? 480 : trafficNumber2) || n || (edge.cars > cars && distance > 150)) &&
            (distance > 700 || !seen(runner.x, runner.y, runner.z))
          ) {
            remove(runner);
          }
        }
      }
    },
    frame() {
      const blend = clock.blend;
      for (let i = 0; i < 160; i++) {
        const runner = runners[i];
        const from = from2[i];
        from.mover = runner.mover;
        if (!runner.live) {
          continue;
        }
        const was = runner.was;
        from.turn = runner.turn;
        from.model = runner.model;
        from.seed = runner.seed;
        from.x = was.x + (runner.x - was.x) * blend;
        from.y = was.y + (runner.y - was.y) * blend;
        from.z = was.z + (runner.z - was.z) * blend;
        from.yaw = was.yaw + piecesOf(runner.yaw - was.yaw) * blend;
        from.pitch = was.pitch + (runner.pitch - was.pitch) * blend;
        from.roll = was.roll + (runner.roll - was.roll) * blend;
        from.steer = was.steer + (runner.steer - was.steer) * blend;
        from.rolled = was.rolled + (runner.rolled - was.rolled) * blend;
        from.braking = runner.braking;
        from.siren = runner.siren;
        from.signal = runner.signal;
      }
      for (let i = 0; i < 40; i++) {
        const runner = runners[160 + i];
        const from = from2_2[i];
        from.mover = runner.mover;
        if (!runner.live) {
          continue;
        }
        const was = runner.was;
        from.turn = runner.turn;
        from.seed = runner.seed;
        from.sort = runner.seed < 0.45 ? 'courier' : runner.seed < 0.72 ? 'shared' : 'own';
        from.x = was.x + (runner.x - was.x) * blend;
        from.y = was.y + (runner.y - was.y) * blend;
        from.z = was.z + (runner.z - was.z) * blend;
        from.yaw = was.yaw + piecesOf(runner.yaw - was.yaw) * blend;
        from.pitch = was.pitch + (runner.pitch - was.pitch) * blend;
        from.lean = was.lean + (runner.lean - was.lean) * blend;
        from.steer = was.steer + (runner.steer - was.steer) * blend;
        from.rolled = was.rolled + (runner.rolled - was.rolled) * blend;
        from.crank = was.crank + (runner.crank - was.crank) * blend;
        from.foot = was.foot + (runner.foot - was.foot) * blend;
        from.speed = runner.speed;
      }
    },
  };
  function fn21() {
    if (!graph.nearest(rider.at.x, rider.at.z, 14, on, (edge) => edge.cls <= 5)) {
      return;
    }
    const edge = graph.edges[on.edge];
    const t = Math.cos(on.yaw - rider.yaw) >= 0;
    if (Math.abs(Math.cos(on.yaw - rider.yaw)) < 0.7) {
      return;
    }
    const n = t ? edge.length - on.s : on.s;
    const to = t ? edge.to : edge.from;
    if (n < 75 && n > 4) {
      signals.hold(to, edge.index, clock.now + n / Math.max(4, rider.speed) + 2);
    }
  }
}
