// @ts-nocheck
import { past } from '../core/cull/bearings.ts';

/**
 * Which cells of the grass round the rider are worth drawing. Most of them are behind the camera or on a road, and a
 * phone spends as long on a blade that turns out to have no size as on one that is seen.
 */

/** How far the eye or the patch may move before the cells are picked again, in metres. */
const SLACK = 0.9;
/** How far the view may turn, in radians. */
const TURN = 0.14;
/** A blade or a leaf, with the jitter of its cell. */
const SIZE = 0.35;
/** Cells are packed as x + 256 z, counted from the anchor. */
export const MIDDLE = 128;

export class Patch {
  /** Cells to draw, and how many of them. */
  cells;
  count = 0;
  /** The cell that the packed ones are counted from. */
  atX = 0;
  atZ = 0;
  stale = true;
  size;
  radius;
  reach;
  x = Infinity;
  z = Infinity;
  sight = { x: 0, z: 0, all: true, from: 0, to: 0 };
  constructor(across, size) {
    this.size = size;
    this.radius = (across / 2) * size;
    this.reach = Math.ceil((this.radius + SLACK) / size) + 1;
    this.cells = new Float32Array((this.reach * 2 + 1) ** 2);
  }
  /** Whether the cells picked last still cover this view. */
  covers(x, z, sight) {
    const old = this.sight;
    return (
      !this.stale &&
      Math.hypot(x - this.x, z - this.z) < SLACK &&
      Math.hypot(sight.x - old.x, sight.z - old.z) < SLACK &&
      (old.all || (!sight.all && past(sight.from, old.from) > -TURN && past(sight.to, old.to) < TURN))
    );
  }
  /** Picks the cells round x, z that are in sight and where grows(x, z) says that there is something. */
  pick(x, z, sight, grows) {
    const { size, reach, cells } = this;
    const old = Object.assign(this.sight, sight);
    this.x = x;
    this.z = z;
    this.stale = false;
    const atX = (this.atX = Math.round(x / size));
    const atZ = (this.atZ = Math.round(z / size));
    const far = (this.radius + SLACK + SIZE) ** 2;
    const pad = SLACK + SIZE;
    const ax = Math.cos(old.from - TURN);
    const az = Math.sin(old.from - TURN);
    const bx = Math.cos(old.to + TURN);
    const bz = Math.sin(old.to + TURN);
    let n = 0;
    for (let j = -reach; j <= reach; j++) {
      const cz = (atZ + j) * size;
      const dz = cz - z;
      const ez = cz - old.z;
      for (let i = -reach; i <= reach; i++) {
        const cx = (atX + i) * size;
        const dx = cx - x;
        if (dx * dx + dz * dz > far) {
          continue;
        }
        const ex = cx - old.x;
        if (!old.all && (ax * ez - az * ex < -pad || ex * bz - ez * bx < -pad)) {
          continue;
        }
        if (grows(cx, cz)) {
          cells[n++] = i + MIDDLE + (j + MIDDLE) * 256;
        }
      }
    }
    return (this.count = n);
  }
}
