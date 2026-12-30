// @ts-nocheck
import { makePieces } from './pieces.ts';

// The street graph knows where lanes run and how wide their shoulders are said to be, but not where
// the drawn kerb is. Going by it alone puts wheels on the pavement: when a truck pulls over onto a
// shoulder that is really lawn, and when back wheels cut inside a turn. So for each lane and turn
// this measures the drawn road and works out how far to either side a vehicle may stand, `lo` to
// `hi` metres from the path, for every metre along it.
const MARGIN = 0.12;
const FINE = 0.25;
// With a lane alongside there is less room to move over than on a road with one lane each way.
const LANE = { reach: 1.6, most: 1.75, slope: 0.08 };
const BESIDE = { ...LANE, reach: 0.9 };
const limitOf = (lane) => (lane.of > 1 ? BESIDE : LANE);
const TURN = { reach: 2.5, most: 3, slope: 0.22 };
// How far a vehicle may swing out of its lane before or after a turn.
const SWING = 1;
const TRIES = 8;
// Long lanes run on past the part of the map that is loaded, so they are measured a stretch at a time.
const STRETCH = 48;
// Steps to wait before trying again where the map had not loaded.
const WAIT = 60;
// Vehicles of about one size share their answers: width, and front axle to back axle.
const SHAPES = [
  [1.92, 3],
  [2.45, 3.95],
  [2.75, 5],
  [2.45, 7.35],
];
export const shapeOf = (width, axles) => (width < 2.2 ? 0 : axles > 6 ? 3 : axles > 4.6 ? 2 : 1);

function gentle(lo, hi, slope) {
  const n = lo.length;
  for (let i = 1; i < n; i++) {
    lo[i] = Math.max(lo[i], lo[i - 1] - slope);
    hi[i] = Math.min(hi[i], hi[i - 1] + slope);
  }
  for (let i = n - 2; i >= 0; i--) {
    lo[i] = Math.max(lo[i], lo[i + 1] - slope);
    hi[i] = Math.min(hi[i], hi[i + 1] + slope);
  }
  for (let i = 0; i < n; i++) {
    if (lo[i] > hi[i]) {
      lo[i] = hi[i] = (lo[i] + hi[i]) / 2;
    }
  }
}
const within = (value, lo, hi) => (value < lo ? lo : value > hi ? hi : value);

// `road(x, z)` is 1 on road, 0 off it, and -1 where the map has not loaded.
export function makeRooms(road) {
  const z = makePieces();
  let known = true;
  function isClear(x, zz, cos, sin, half) {
    const a = road(x - cos * half, zz - sin * half);
    const b = road(x + cos * half, zz + sin * half);
    if (a < 0 || b < 0) {
      known = false;
    }
    return a !== 0 && b !== 0;
  }
  // The clear stretch across the road here that is nearest the path, if one is in reach.
  function across(half, { reach, most }, out) {
    const clear = (o) => isClear(z.x + Math.cos(z.yaw) * o, z.z + Math.sin(z.yaw) * o, Math.cos(z.yaw), Math.sin(z.yaw), half);
    let mid = NaN;
    for (let o = 0; o <= reach && mid !== mid; o += FINE) {
      mid = clear(o) ? o : clear(-o) ? -o : NaN;
    }
    if (mid !== mid) {
      return false;
    }
    out.lo = out.hi = mid;
    while (out.lo - FINE >= -most && clear(out.lo - FINE)) {
      out.lo -= FINE;
    }
    while (out.hi + FINE <= most && clear(out.hi + FINE)) {
      out.hi += FINE;
    }
    return true;
  }
  const out = { lo: 0, hi: 0 };

  function laneRoom(lane) {
    const n = Math.max(2, Math.ceil(lane.length) + 1);
    const raw = { lo: new Float32Array(n).fill(-LANE.most), hi: new Float32Array(n).fill(LANE.most) };
    return { from: 0, raw, lo: raw.lo.slice(), hi: raw.hi.slice(), done: new Uint8Array(Math.ceil(n / STRETCH)) };
  }
  // Measures one stretch of a lane. False if the map there has not loaded.
  function measure(lane, room, k, [width]) {
    const { raw, lo, hi } = room;
    const end = Math.min(lo.length, (k + 1) * STRETCH);
    known = true;
    z.piece = 0;
    for (let i = k * STRETCH; i < end && known; i++) {
      lane.path.at(Math.min(i, lane.length), 0, z);
      if (across(width / 2 + MARGIN, limitOf(lane), out)) {
        raw.lo[i] = out.lo;
        raw.hi[i] = out.hi;
      }
    }
    if (!known) {
      return false;
    }
    room.done[k] = 1;
    lo.set(raw.lo);
    hi.set(raw.hi);
    gentle(lo, hi, LANE.slope);
    return true;
  }

  function turnRoom(turn, [width, axles]) {
    const { before, after } = turn;
    const lead = Math.floor(Math.min(12 + axles, before.length));
    const tail = Math.floor(Math.min(8 + axles, after.length));
    const n = lead + Math.ceil(turn.length) + tail + 1;
    const at = (i, o) => {
      const s = i - lead;
      z.piece = 0;
      return s < 0
        ? before.path.at(before.length + s, o, z)
        : s <= turn.length
          ? turn.path.at(s, o, z)
          : after.path.at(s - turn.length, o, z);
    };
    const inTurn = (i) => i >= lead && i - lead <= turn.length;
    const lo = new Float32Array(n);
    const hi = new Float32Array(n);
    const least = new Float32Array(n);
    const most = new Float32Array(n);
    known = true;
    for (let i = 0; i < n; i++) {
      const limit = inTurn(i) ? TURN : limitOf(i < lead ? before : after);
      at(i, 0);
      if (across(width / 2 + MARGIN, limit, out)) {
        lo[i] = out.lo;
        hi[i] = out.hi;
      } else {
        lo[i] = -limit.most;
        hi[i] = limit.most;
      }
      if (!known) {
        return null;
      }
      const swing = inTurn(i) ? TURN.most : SWING;
      least[i] = Math.min(Math.max(lo[i], -swing), hi[i]);
      most[i] = Math.max(Math.min(hi[i], swing), lo[i]);
    }
    // Drive it, and wherever the back wheels leave the road, start wider and drive it again.
    let best = null;
    const back = Math.ceil(axles * 1.2);
    for (let t = 0; t < TRIES; t++) {
      const lo2 = lo.slice();
      const hi2 = hi.slice();
      gentle(lo2, hi2, TURN.slope);
      let count = 0;
      at(0, within(0, lo2[0], hi2[0]));
      let bx = z.x - Math.sin(z.yaw) * axles;
      let bz = z.z + Math.cos(z.yaw) * axles;
      for (let i = 0; i < n; i++) {
        at(i, within(0, lo2[i], hi2[i]));
        const dx = z.x - bx;
        const dz = z.z - bz;
        const long = Math.hypot(dx, dz) || 1;
        const cos = -dz / long;
        const sin = dx / long;
        bx = z.x - (dx / long) * axles;
        bz = z.z - (dz / long) * axles;
        const half = width / 2 + MARGIN / 2;
        if (isClear(bx, bz, cos, sin, half)) {
          continue;
        }
        count++;
        let push = 0;
        for (let o = FINE; o <= TURN.reach && !push; o += FINE) {
          push = isClear(bx + cos * o, bz + sin * o, cos, sin, half)
            ? o
            : isClear(bx - cos * o, bz - sin * o, cos, sin, half)
              ? -o
              : 0;
        }
        for (let j = Math.max(0, i - back); push && j <= i; j++) {
          const to = within(within(0, lo2[j], hi2[j]) + push * 0.7, least[j], most[j]);
          if (push < 0) {
            hi[j] = Math.max(lo[j], Math.min(hi[j], to));
          } else {
            lo[j] = Math.min(hi[j], Math.max(lo[j], to));
          }
        }
      }
      if (!best || count < best.count) {
        best = { from: -lead, lo: lo2, hi: hi2, count };
      }
      if (!count) {
        break;
      }
    }
    return known ? best : null;
  }

  // Measures a piece from `s` to `s2` metres along it. Returns how much measuring that took.
  function prepare(piece, shape, s, s2) {
    const rooms = (piece.rooms ??= []);
    let room = rooms[shape];
    if (room === null || (room === undefined && piece.retry > tick)) {
      return 0;
    }
    if (room === undefined) {
      const spans = piece.bend ? [piece.before.edge, piece.after.edge] : [piece.edge];
      if (spans.some((edge) => edge.bridge || edge.tunnel)) {
        rooms[shape] = null;
        return 0;
      }
      if (piece.bend) {
        room = turnRoom(piece, SHAPES[shape]);
        if (room) {
          rooms[shape] = room;
        } else {
          piece.retry = tick + WAIT;
        }
        return 1;
      }
      room = rooms[shape] = laneRoom(piece);
    }
    let count = 0;
    if (!piece.bend && !(piece.retry > tick)) {
      const last = Math.min(room.done.length - 1, Math.floor(s2 / STRETCH));
      for (let k = Math.max(0, Math.floor(s / STRETCH)); k <= last; k++) {
        if (!room.done[k]) {
          count++;
          if (!measure(piece, room, k, SHAPES[shape])) {
            piece.retry = tick + WAIT;
            break;
          }
        }
      }
    }
    return count;
  }
  let tick = 0;
  let left = 0;
  return {
    prepare,
    // Call once a step, with the most measuring to do in it.
    begin(most) {
      tick++;
      left = most;
    },
    // Measures what is just ahead of a vehicle, unless enough has been measured this step.
    look(runner, ahead = 45) {
      let s = -runner.s;
      for (let i = 0; i < runner.route.length && s < ahead && left > 0; i++) {
        const piece = runner.route[i];
        left -= prepare(piece, runner.shape, Math.max(0, -s - 12), ahead - s);
        s += piece.length;
      }
    },
  };
}

const span = { lo: 0, hi: 0 };
function narrow(room, s) {
  const at = s - room.from;
  const n = room.lo.length - 1;
  if (at < 0 || at > n) {
    return;
  }
  const i = Math.min(n - 1, Math.floor(at));
  const k = at - i;
  span.lo = Math.max(span.lo, room.lo[i] + (room.lo[i + 1] - room.lo[i]) * k);
  span.hi = Math.min(span.hi, room.hi[i] + (room.hi[i + 1] - room.hi[i]) * k);
}
// Where a vehicle's `off` has to be, given the piece it is on and the turns just before and after.
export function keepIn(runner, off) {
  const piece = runner.route[0];
  span.lo = -Infinity;
  span.hi = Infinity;
  const room = piece.rooms?.[runner.shape];
  if (room) {
    narrow(room, runner.s);
  }
  if (!piece.bend) {
    const next = runner.route[1]?.rooms?.[runner.shape];
    if (next) {
      narrow(next, runner.s - piece.length);
    }
    const last = runner.last?.after === piece && runner.last.rooms?.[runner.shape];
    if (last) {
      narrow(last, runner.last.length + runner.s);
    }
  }
  return span.lo > span.hi ? (span.lo + span.hi) / 2 : within(off, span.lo, span.hi);
}
