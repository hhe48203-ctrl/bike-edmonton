// @ts-nocheck
/**
 * The trees of the whole city, kept in squares so that only the ones in view are drawn. Each kind is one list in
 * which squares that are close on the ground stay together, so the ones in view are drawn in a few runs.
 */
const SHIFT = 3;
/** Words in a row of draws: corners, copies, first corner, and the first copy last. */
const ROW = 5;
/** Drawing this many trees too many costs less than starting another run. */
const GAP = 96;

const squareOf = (tx, tz) => (tx >> SHIFT) + ',' + (tz >> SHIFT);

/** Distance along a Hilbert curve: squares that are close on it are close on the ground. */
function along(x, z) {
  let d = 0;
  for (let s = 32; s > 0; s >>= 1) {
    const rx = x & s ? 1 : 0;
    const rz = z & s ? 1 : 0;
    d += s * s * ((3 * rx) ^ rz);
    if (!rz) {
      if (rx) {
        x = 63 - x;
        z = 63 - z;
      }
      [x, z] = [z, x];
    }
  }
  return d;
}

/** Numbers the squares that hold the given tiles of 128 m. */
export function squaresOf(lists) {
  const byKey = new Map();
  for (const { tiles } of lists) {
    for (let i = 0; i < tiles.length; i += 3) {
      byKey.set(squareOf(tiles[i], tiles[i + 1]), along((tiles[i] >> SHIFT) + 32, (tiles[i + 1] >> SHIFT) + 32));
    }
  }
  const order = [...byKey].sort((a, b) => a[1] - b[1]);
  const rank = new Map(order.map(([key], index) => [key, index]));
  return { count: order.length, of: (tx, tz) => rank.get(squareOf(tx, tz)) };
}

/**
 * The runs of one kind. The first row is left empty: WebGL uses it for a tree of no size. `starts` holds where each
 * square begins, and where the last one ends.
 */
export class Runs {
  /** Rows of draws, `at` the first of them that is ours. */
  draws;
  at;
  /** Where each run to draw lies among the rows, in bytes. */
  now = [];
  starts;
  /** What every row shares: corners, first corner, and what is added to the corners. */
  shape;
  constructor(starts, shape, draws = new Uint32Array(starts.length * ROW), at = 0) {
    this.starts = starts;
    this.shape = shape;
    this.draws = draws;
    this.at = at;
  }
  show(seen) {
    const { starts, draws, now } = this;
    const { corners, first, base } = this.shape;
    now.length = 0;
    let row = this.at;
    let end = -Infinity;
    for (let i = 0; i + 1 < starts.length; i++) {
      if (!seen[i] || starts[i + 1] === starts[i]) {
        continue;
      }
      if (starts[i] - end > GAP) {
        row += ROW;
        draws[row] = corners;
        draws[row + 2] = first;
        draws[row + 3] = base;
        draws[row + 4] = starts[i];
        now.push(row * 4);
      }
      end = starts[i + 1];
      draws[row + 1] = end - draws[row + 4];
    }
  }
}
