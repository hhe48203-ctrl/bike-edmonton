// @ts-nocheck
/** What a camera sees of the ground, by direction alone. Angles run from x towards z. */

/** The ground directions that a camera sees, as angles from x towards z; every direction if it looks too far down. */
export function sightOf(camera, out) {
  const e = camera.matrixWorld.elements;
  out.x = e[12];
  out.z = e[14];
  out.all = true;
  const length = Math.hypot(e[8], e[10]);
  if (!camera.isPerspectiveCamera || length < 0.3) {
    return out;
  }
  const up = Math.tan((camera.fov * Math.PI) / 360) / camera.zoom;
  const side = up * camera.aspect;
  const fx = -e[8] / length;
  const fz = -e[10] / length;
  let from = Infinity;
  let to = -Infinity;
  for (let i = 0; i < 4; i++) {
    const s = i & 1 ? side : -side;
    const u = i & 2 ? up : -up;
    const x = -e[8] + s * e[0] + u * e[4];
    const z = -e[10] + s * e[2] + u * e[6];
    const along = x * fx + z * fz;
    if (along < 0.05) {
      return out;
    }
    const angle = Math.atan2(fx * z - fz * x, along);
    from = Math.min(from, angle);
    to = Math.max(to, angle);
  }
  if (to - from + 0.3 > 3) {
    return out;
  }
  const ahead = Math.atan2(fz, fx);
  out.all = false;
  out.from = ahead + from;
  out.to = ahead + to;
  return out;
}

/** The angle from b to a, the short way round. */
export const past = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

const SECTORS = 64;
const WIDE = (2 * Math.PI) / SECTORS;
/** Triangles nearer than this are drawn whichever way the camera looks: it moves on before the next list is made. */
const CLOSE = 400;
/** How far the camera may be from where the list was made, in metres. */
const MOVED = 45;
/** What that, and the size of a triangle, can turn a direction by. */
const LEAN = Math.asin(MOVED / CLOSE) + WIDE;

/**
 * Puts triangles in order of direction as seen from x, z, from behind round to behind, with those that are always
 * drawn in the middle. What a camera that looks anywhere near ahead sees is then one run of the list.
 * `at(corner, out)` gives the place of a corner.
 */
export function byBearing(index, at, x, z, ahead) {
  const count = index.length / 3;
  const half = SECTORS / 2;
  const slots = new Uint8Array(count);
  const starts = new Uint32Array(SECTORS + 2);
  const p = [0, 0];
  const q = [0, 0];
  const r = [0, 0];
  for (let i = 0; i < count; i++) {
    at(index[i * 3], p);
    at(index[i * 3 + 1], q);
    at(index[i * 3 + 2], r);
    const cx = (p[0] + q[0] + r[0]) / 3 - x;
    const cz = (p[1] + q[1] + r[1]) / 3 - z;
    const away = Math.hypot(cx, cz);
    const size = Math.max(
      Math.hypot(p[0] - x - cx, p[1] - z - cz),
      Math.hypot(q[0] - x - cx, q[1] - z - cz),
      Math.hypot(r[0] - x - cx, r[1] - z - cz),
    );
    let slot = half;
    if (away - size > CLOSE && size < away * Math.sin(WIDE)) {
      const sector = Math.min(SECTORS - 1, Math.floor((past(Math.atan2(cz, cx), ahead) + Math.PI) / WIDE));
      slot = sector < half ? sector : sector + 1;
    }
    slots[i] = slot;
    starts[slot + 1]++;
  }
  for (let i = 0; i <= SECTORS; i++) {
    starts[i + 1] += starts[i];
  }
  const next = starts.slice();
  const sorted = new index.constructor(index.length);
  for (let i = 0; i < count; i++) {
    const to = next[slots[i]]++ * 3;
    sorted[to] = index[i * 3];
    sorted[to + 1] = index[i * 3 + 1];
    sorted[to + 2] = index[i * 3 + 2];
  }
  return { index: sorted, starts, ahead, x, z };
}

/** The run of a list made by `byBearing` that a camera sees: the first index and how many. */
export function runOf({ starts, ahead, x, z }, sight, out) {
  const half = SECTORS / 2;
  out.start = 0;
  out.count = starts[SECTORS + 1] * 3;
  if (sight.all || Math.hypot(sight.x - x, sight.z - z) > MOVED) {
    return out;
  }
  const from = past(sight.from, ahead) - LEAN;
  const to = from + (sight.to - sight.from) + 2 * LEAN;
  if (from < -Math.PI || to > Math.PI) {
    return out;
  }
  const first = Math.min(half, Math.floor((from + Math.PI) / WIDE));
  const last = Math.max(half, Math.min(SECTORS, Math.floor((to + Math.PI) / WIDE) + 1));
  out.start = starts[first] * 3;
  out.count = starts[last + 1] * 3 - out.start;
  return out;
}
