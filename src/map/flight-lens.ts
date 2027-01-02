// @ts-nocheck
import { edmonton } from '../cities/edmonton.ts';
import { makeFlightView } from './flight-view.ts';

const flightLensNumber = Math.PI / 180;
const flightLensNumber2 = 17 * flightLensNumber;
const flightLensTable = edmonton.flight.above;
const flightLensNumber3 = 1900;
const flightLensNumber4 = 6300;
const flightLensList = [17, 36];
const reach = edmonton.flight.reach;
export class FlightLens {
  x = flightLensTable.x;
  z = flightLensTable.z;
  far = flightLensTable.far;
  toX = flightLensTable.x;
  toZ = flightLensTable.z;
  toFar = flightLensTable.far;
  leanX = 0;
  leanY = 0;
  first = true;
  upright;
  lens = 1;
  leantX = 0;
  leantY = 0;
  since = 0;
  get close() {
    return Math.min(1, Math.max(0, (flightLensTable.far - this.far) / (flightLensTable.far - flightLensNumber3)));
  }
  over(e, t) {
    this.far = this.toFar = flightLensTable.far;
    this.first = false;
    this.toX = flightLensTable.x;
    this.toZ = flightLensTable.z;

    this.toX = e + Math.sin(flightLensNumber2) * 350;
    this.toZ = t - Math.cos(flightLensNumber2) * 350;
    this.keep();
    this.x = this.toX;
    this.z = this.toZ;
    this.leanX = this.leanY = this.leantX = this.leantY = this.since = 0;
  }
  shift(e, t) {
    this.toX += e;
    this.toZ += t;
    this.keep();
  }
  zoom(e, t) {
    const toFar = this.toFar;
    this.toFar = Math.min(flightLensNumber4, Math.max(flightLensNumber3, toFar * e));
    if (t) {
      const e = 1 - this.toFar / toFar;
      this.toX += (t.x - this.toX) * e;
      this.toZ += (t.z - this.toZ) * e;
      this.keep();
    }
  }
  keep() {
    this.toX = Math.min(reach.east, Math.max(reach.west, this.toX));
    this.toZ = Math.min(reach.south, Math.max(reach.north, this.toZ));
  }
  move(e) {
    const t = 1 - Math.exp(-e * 5);
    const n = 1 - Math.exp(-e * 1.1);
    this.x += (this.toX - this.x) * t;
    this.z += (this.toZ - this.z) * t;
    this.far += (this.toFar - this.far) * t;
    this.leantX += (this.leanX - this.leantX) * n;
    this.leantY += (this.leanY - this.leantY) * n;
    this.since += e;
  }
  view(e, t) {
    if (this.first) {
      Object.assign(t, makeFlightView(e, this.upright));
      // Keep the high opening view while allowing the same pan and zoom as the ride map.
      t.x += this.x - flightLensTable.x;
      t.z += this.z - flightLensTable.z;
      const zoom = this.lens * flightLensTable.far / this.far;
      if (zoom !== 1) {
        t.fov = (2 * Math.atan(Math.tan((t.fov * flightLensNumber) / 2) / zoom)) / flightLensNumber;
      }
      return t;
    }
    const far = this.far * (1 - 0.06 * (1 - Math.exp(-this.since / 80)));
    const r = (flightLensList[0] + (flightLensList[1] - flightLensList[0]) * this.close ** 0.8) * flightLensNumber;
    t.yaw = flightLensNumber2 + this.leantX * 0.02;
    t.pitch = -r - this.leantY * 0.012;
    const cos = Math.cos(r) * far;
    t.x = this.x - Math.sin(flightLensNumber2) * cos;
    t.z = this.z + Math.cos(flightLensNumber2) * cos;
    t.y = Math.sin(r) * far + edmonton.level;
    t.fov = e >= 1.2 ? 45 : Math.min(62, 45 + (1.2 - e) * 24);
    return t;
  }
}
