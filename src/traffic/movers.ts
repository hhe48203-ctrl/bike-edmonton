// @ts-nocheck
import { clamp, makePieces, piecesOf } from './pieces.ts';
import { keepIn } from './keep-to-road.ts';

// How fast a vehicle moves over to stay on the road, for each metre it goes forward.
const OVER = 0.3;

export class Movers {
  live = false;
  mover = null;
  use = 'car';
  siren = false;
  model = 0;
  shape = 0;
  last = null;
  wide = 1;
  seed = 0;
  turn = 0;
  length = 4.6;
  width = 1.85;
  height = 1.5;
  front = 1.4;
  rear = -1.4;
  route = [];
  s = 0;
  off = 0;
  offTo = 0;
  offSpeed = 0;
  speed = 0;
  accel = 0;
  accelTo = 0;
  harsh = false;
  haste = 1;
  claims = [];
  zip = null;
  zipAt = null;
  zipOther = null;
  x = 0;
  y = 0;
  z = 0;
  yaw = 0;
  pitch = 0;
  roll = 0;
  steer = 0;
  rolled = 0;
  lean = 0;
  crank = 0;
  foot = 0;
  was = {
    x: 0,
    y: 0,
    z: 0,
    yaw: 0,
    pitch: 0,
    roll: 0,
    steer: 0,
    rolled: 0,
    lean: 0,
    crank: 0,
    foot: 0,
  };
  fx = 0;
  fz = 0;
  bx = 0;
  bz = 0;
  fy = 0;
  by = 0;
  tip = 0;
  waited = 0;
  held = 'none';
  parked = 0;
  signal = 0;
  braking = false;
  side = 0;
  horned = 0;
  age = 0;
  followed = 0;
  passed = false;
  changed = 0;
  at = makePieces();
  get nose() {
    return this.length / 2 - this.front;
  }
  get tail() {
    return this.length / 2 + this.front;
  }
  get piece() {
    return this.route[0];
  }
  get lane() {
    const route = this.route[0];
    return route.bend ? route.after : route;
  }
  slope() {
    return this.use === 'bike' ? 0.25 : this.changed > 0 ? clamp(0.5 - this.speed * 0.06, 0.13, 0.5) : 0.16;
  }
  settle() {
    const path = this.route[0].path;
    const front = this.front - this.rear;
    this.at.piece = 0;
    this.wide = 1;
    path.at(this.s, this.off, this.at);
    this.fx = this.at.x;
    this.fz = this.at.z;
    path.at(this.s - front, this.off, this.at);
    this.bx = this.at.x;
    this.bz = this.at.z;
    this.yaw = Math.atan2(this.fx - this.bx, -(this.fz - this.bz));
    this.fy = this.by = this.at.y;
    this.centre();
  }
  centre() {
    this.x = this.fx - Math.sin(this.yaw) * this.front;
    this.z = this.fz + Math.cos(this.yaw) * this.front;
  }
  keep() {
    const was = this.was;
    was.x = this.x;
    was.y = this.y;
    was.z = this.z;
    was.yaw = this.yaw;
    was.pitch = this.pitch;
    was.roll = this.roll;
    was.steer = this.steer;
    was.rolled = this.rolled;
    was.lean = this.lean;
    was.crank = this.crank;
    was.foot = this.foot;
  }
  advance(e) {
    const high = (this.harsh ? 45 : this.accelTo < this.accel ? 9 : 5) * e;
    this.accel += clamp(this.accelTo - this.accel, -high, high);
    let speed = this.speed + this.accel * e;
    if (speed <= 0) {
      speed = 0;
      if (this.accel < 0) {
        this.accel = Math.min(0, this.accel + 12 * e);
      }
    }
    if (speed < 0.05 && this.accelTo <= 0.05) {
      speed = 0;
    }
    this.speed = speed;
    const r = this.use === 'bike';
    const high2 = Math.min(r ? 0.9 : this.changed > 0 ? 1.5 : 1.1, speed * this.slope());
    const clamp2 = clamp((this.offTo - this.off) * 1.1, -high2, high2);
    const high3 = (r || this.changed > 0 ? 2.2 : 1.1) * e;
    this.offSpeed = clamp(this.offSpeed + clamp(clamp2 - this.offSpeed, -high3, high3), -high2, high2);
    this.off += this.offSpeed * e;
    const speed2 = speed * e;
    if (speed2 <= 0) {
      this.steer += (0 - this.steer) * Math.min(1, e * 0.3);
      this.tilt(e, 0);
      return;
    }
    // Out to the side of a sharp turn a metre of path is several metres of road.
    this.s += speed2 / this.wide;
    while (this.s >= this.route[0].length && this.route.length > 1) {
      this.onto();
    }
    const route = this.route[0];
    if (!r) {
      const over = keepIn(this, this.off) - this.off;
      if (over) {
        this.off += clamp(over, -OVER * speed2, OVER * speed2);
        this.offSpeed = 0;
      }
    }
    const yaw = this.yaw;
    const front = this.front - this.rear;
    const x = this.fx;
    const z = this.fz;
    route.path.at(this.s, this.off, this.at);
    this.fx = this.at.x;
    this.fz = this.at.z;
    if (!r) {
      this.wide = clamp((this.wide * Math.hypot(this.fx - x, this.fz - z)) / speed2, 1, 4);
    }
    let fx = this.fx - this.bx;
    let fz = this.fz - this.bz;
    const distance = Math.hypot(fx, fz) || 1;
    fx /= distance;
    fz /= distance;
    this.bx = this.fx - fx * front;
    this.bz = this.fz - fz * front;
    this.yaw = yaw + piecesOf(Math.atan2(fx, -fz) - yaw);
    this.rolled += speed2;
    const clamp3 = clamp(
      piecesOf(this.at.yaw + Math.atan2(this.offSpeed, Math.max(speed, 0.5)) - this.yaw),
      -0.62,
      0.62,
    );
    this.steer += (clamp3 - this.steer) * Math.min(1, e * 9);
    this.tilt(e, (piecesOf(this.yaw - yaw) / e) * speed);
    this.centre();
  }
  tilt(e, t) {
    if (this.use === 'bike') {
      this.lean += (clamp(t / 9.8, -0.35, 0.35) - this.lean) * Math.min(1, e * 5);
      this.foot = clamp(this.foot + (this.speed < 0.6 ? e : -e) * 2.2, 0, 1);
    } else {
      this.roll += (clamp(-t * 0.011, -0.045, 0.045) + this.tip - this.roll) * Math.min(1, e * 5);
    }
  }
  onto() {
    const route = this.route[0];
    const route2 = this.route[1];
    this.s -= route.length;
    this.last = route;
    doMovers(route.on, this);
    route2.on.push(this);
    for (let i = 1; i < this.route.length; i++) {
      this.route[i - 1] = this.route[i];
    }
    this.route.length--;
    this.at.piece = 0;
  }
}
export function doMovers(on, who) {
  const index = on.indexOf(who);
  if (!(index < 0)) {
    on[index] = on[on.length - 1];
    on.length--;
  }
}
