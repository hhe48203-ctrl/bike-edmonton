// @ts-nocheck
// The ground along one side of a building, measured from its floor.
export function makeLooks(tile, a, n, r, distance, nx, nz, base) {
  const c = Math.max(1, Math.min(24, Math.ceil(distance / 4)));
  const list = new Float32Array(c + 1);
  let low = Infinity;
  let high = -1 / 0;
  for (let i = 0; i <= c; i++) {
    const distance2 = Math.min(distance - 0.1, Math.max(0.1, (distance * i) / c));
    list[i] = tile.street(a[0] + n * distance2 + nx * 0.5, a[1] + r * distance2 + nz * 0.5) - base;
    low = Math.min(low, list[i]);
    high = Math.max(high, list[i]);
  }
  return {
    pave: (e) => {
      const t = Math.min(c - 0.000001, Math.max(0, (e / distance) * c));
      const n = Math.floor(t);
      return list[n] + (list[n + 1] - list[n]) * (t - n);
    },
    low,
    high,
  };
}
