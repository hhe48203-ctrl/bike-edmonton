// @ts-nocheck
export class Pieces {
  n;
  x;
  y;
  z;
  s;
  rx;
  rz;
  length;
  curved;
  constructor(points, curved = false, yaw, yaw2) {
    this.curved = curved;
    const n = points.length / 3;
    this.n = n;
    this.x = new Float64Array(n);
    this.y = new Float64Array(n);
    this.z = new Float64Array(n);
    this.s = new Float64Array(n);
    this.rx = new Float64Array(n);
    this.rz = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      this.x[i] = points[3 * i];
      this.y[i] = points[3 * i + 1];
      this.z[i] = points[3 * i + 2];
      if (i) {
        this.s[i] = this.s[i - 1] + Math.hypot(this.x[i] - this.x[i - 1], this.z[i] - this.z[i - 1]);
      }
    }
    this.length = this.s[n - 1];
    for (let i = 0; i < n; i++) {
      const t = Math.max(0, i - 1);
      const n2 = Math.min(n - 1, i + 1);
      const i2 = i;
      let a = this.x[i2] - this.x[t];
      let o = this.z[i2] - this.z[t];
      let s = this.x[n2] - this.x[i2];
      let c = this.z[n2] - this.z[i2];
      const distance = Math.hypot(a, o);
      const distance2 = Math.hypot(s, c);
      if (distance > 0) {
        a /= distance;
        o /= distance;
      }
      if (distance2 > 0) {
        s /= distance2;
        c /= distance2;
      }
      let d = a + s;
      let f = o + c;
      const distance3 = Math.hypot(d, f) || 1;
      d /= distance3;
      f /= distance3;
      const m = distance > 0 ? a * d + o * f : s * d + c * f;
      const h = 1 / Math.max(0.6, m);
      this.rx[i] = -f * h;
      this.rz[i] = d * h;
    }
    if (yaw !== undefined) {
      this.rx[0] = Math.cos(yaw);
      this.rz[0] = Math.sin(yaw);
    }
    if (yaw2 !== undefined) {
      this.rx[n - 1] = Math.cos(yaw2);
      this.rz[n - 1] = Math.sin(yaw2);
    }
  }
  piece(e, t = 0) {
    let n = t < this.n - 1 ? t : this.n - 2;
    while (n > 0 && e < this.s[n]) {
      n--;
    }
    while (n < this.n - 2 && e >= this.s[n + 1]) {
      n++;
    }
    return n;
  }
  at(x, y, z) {
    const piece = (z.piece = this.piece(x, z.piece));
    const piece2 = piece + 1;
    const a = this.s[piece2] - this.s[piece];
    const o = a > 0 ? (x - this.s[piece]) / a : 0;
    const s = o < 0 ? 0 : o > 1 ? 1 : o;
    const c = this.rx[piece] + (this.rx[piece2] - this.rx[piece]) * s;
    const l = this.rz[piece] + (this.rz[piece2] - this.rz[piece]) * s;
    z.x = this.x[piece] + (this.x[piece2] - this.x[piece]) * o + c * y;
    z.z = this.z[piece] + (this.z[piece2] - this.z[piece]) * o + l * y;
    if (this.curved && o > 0 && o < 1) {
      const distance = Math.hypot(this.rx[piece], this.rz[piece]);
      const distance2 = Math.hypot(this.rx[piece2], this.rz[piece2]);
      const s = 1 - o;
      const c = this.x[piece2] - this.x[piece];
      const l = this.z[piece2] - this.z[piece];
      const u = o * s;
      z.x += u * (s * ((this.rz[piece] / distance) * a - c) - o * ((this.rz[piece2] / distance2) * a - c));
      z.z += u * (s * ((-this.rx[piece] / distance) * a - l) - o * ((-this.rx[piece2] / distance2) * a - l));
    }
    z.y = this.y[piece] + (this.y[piece2] - this.y[piece]) * s;
    z.yaw = Math.atan2(l, c);
    return z;
  }
}
export const makePieces = () => ({
  x: 0,
  y: 0,
  z: 0,
  yaw: 0,
  piece: 0,
});
export const piecesOf = (yaw) => yaw - Math.PI * 2 * Math.round(yaw / (Math.PI * 2));
export const clamp = (value, low, high) => (value < low ? low : value > high ? high : value);
export function makePieces2(z, z2) {
  const x = z2.x - z.x;
  const z3 = z2.z - z.z;
  const distance = Math.hypot(x, z3);
  const a = Math.abs(piecesOf(z2.yaw - z.yaw));
  const distance2 =
    a < 0.05 ? distance / 3 : Math.min(distance * 0.62, ((4 / 3) * distance * Math.tan(a / 4)) / (2 * Math.sin(a / 2)));
  const x2 = z.x + Math.sin(z.yaw) * distance2;
  const z4 = z.z - Math.cos(z.yaw) * distance2;
  const x3 = z2.x - Math.sin(z2.yaw) * distance2;
  const z5 = z2.z + Math.cos(z2.yaw) * distance2;
  const d = Math.min(40, Math.max(8, Math.ceil(distance / 0.7)));
  const points = [];
  for (let i = 0; i < d; i++) {
    const r = i / (d - 1);
    const i2 = 1 - r;
    const a = i2 * i2 * i2;
    const o = 3 * i2 * i2 * r;
    const p = 3 * i2 * r * r;
    const m = r * r * r;
    points.push(
      z.x * a + x2 * o + x3 * p + z2.x * m,
      z.y + (z2.y - z.y) * r * r * (3 - 2 * r),
      z.z * a + z4 * o + z5 * p + z2.z * m,
    );
  }
  return new Pieces(points, true, z.yaw, z2.yaw);
}
// A turn between two lane ends. Where a side road meets the junction at a slight angle, lanes stop
// tens of metres short of it, and one curve between their ends would cut across the corner lots. So
// this keeps to both lanes' lines until they are near enough to turn from one to the other.
export function turnPieces(z, z2, radius) {
  const turn = piecesOf(z2.yaw - z.yaw);
  const angle = Math.abs(turn);
  if (angle > 0.35 && angle < 2.5) {
    const sin = Math.sin(z.yaw);
    const cos = -Math.cos(z.yaw);
    const sin2 = Math.sin(z2.yaw);
    const cos2 = -Math.cos(z2.yaw);
    const x = z2.x - z.x;
    const z3 = z2.z - z.z;
    const cross = sin * cos2 - cos * sin2;
    const arm = (x * cos2 - z3 * sin2) / cross;
    const arm2 = (z3 * sin - x * cos) / cross;
    const near = radius * Math.tan(angle / 2);
    if (arm > 0 && arm2 > 0 && arm + arm2 < 120 && Math.max(arm, arm2) > near + 1) {
      const a = Math.max(0, arm - near);
      const b = Math.max(0, arm2 - near);
      const curve = makePieces2(
        { x: z.x + sin * a, y: z.y, z: z.z + cos * a, yaw: z.yaw },
        { x: z2.x - sin2 * b, y: z2.y, z: z2.z - cos2 * b, yaw: z2.yaw },
      );
      const total = a + curve.length + b;
      const points = [];
      const add = (px, pz, s) => {
        const r = s / total;
        points.push(px, z.y + (z2.y - z.y) * r * r * (3 - 2 * r), pz);
      };
      const count = Math.ceil(a);
      for (let i = 0; i < count; i++) {
        add(z.x + (sin * a * i) / count, z.z + (cos * a * i) / count, (a * i) / count);
      }
      for (let i = 0; i < curve.n; i++) {
        add(curve.x[i], curve.z[i], a + curve.s[i]);
      }
      const count2 = Math.ceil(b);
      for (let i = 1; i <= count2; i++) {
        const back = b - (b * i) / count2;
        add(z2.x - sin2 * back, z2.z - cos2 * back, total - back);
      }
      return new Pieces(points, true, z.yaw, z2.yaw);
    }
  }
  return makePieces2(z, z2);
}
export function makePieces3(path) {
  let radius = 1000000;
  let s = 0;
  for (let i = 1; i < path.n - 1; i++) {
    const angle = Math.atan2(path.x[i] - path.x[i - 1], -(path.z[i] - path.z[i - 1]));
    const angle2 = Math.atan2(path.x[i + 1] - path.x[i], -(path.z[i + 1] - path.z[i]));
    const o = Math.abs(piecesOf(angle2 - angle));
    const s2 = o > 0.001 ? Math.max((path.s[i + 1] - path.s[i - 1]) / 2, 1) / o : 1000000;
    if (s2 < radius) {
      radius = s2;
      s = path.s[i];
    }
  }
  return {
    radius,
    s,
  };
}
