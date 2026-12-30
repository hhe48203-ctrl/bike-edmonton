// @ts-nocheck
const FILE = 'spans/bridges.json';
const TRACKS = 'spans/rail.json';
const REACH = 16;
export const Bed = { Ballast: 0, Slab: 1, Siding: 2 };
const key = (tx, tz) => tx + ',' + tz;

export async function loadBridges(files) {
  if (!files.has(FILE)) {
    return () => undefined;
  }
  const { decks, bars, faces, materials, walls = [] } = await files.json(FILE);
  const tiles = new Map();
  const at = (tx, tz) => {
    let tile = tiles.get(key(tx, tz));
    if (!tile) {
      tiles.set(key(tx, tz), (tile = { decks: [], bars: [], faces: [], walls: [], rails: [], materials }));
    }
    return tile;
  };
  decks.forEach((deck, index) => {
    const seen = new Set();
    for (let i = 0; i + 1 < deck.k.length; i++) {
      const [a, b] = [deck.k[i], deck.k[i + 1]];
      const near = deck.w / 200 + REACH;
      for (
        let tx = Math.floor((Math.min(a[0], b[0]) / 100 - near) / 128);
        tx <= Math.floor((Math.max(a[0], b[0]) / 100 + near) / 128);
        tx++
      ) {
        for (
          let tz = Math.floor((Math.min(a[2], b[2]) / 100 - near) / 128);
          tz <= Math.floor((Math.max(a[2], b[2]) / 100 + near) / 128);
          tz++
        ) {
          if (!seen.has(key(tx, tz))) {
            seen.add(key(tx, tz));
            at(tx, tz).decks.push({ index, deck });
          }
        }
      }
    }
  });
  bars.sort((a, b) => a[8] - b[8]);
  for (const bar of bars) {
    at(Math.floor((bar[0] + bar[3]) / 25600), Math.floor((bar[2] + bar[5]) / 25600)).bars.push(bar);
  }
  for (const [ax, ay, az, bx, by, bz, wide, high] of walls) {
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 1600));
    for (let i = 0; i < n; i++) {
      const [s, t] = [i / n, (i + 1) / n];
      const piece = [ax + (bx - ax) * s, az + (bz - az) * s, ax + (bx - ax) * t, az + (bz - az) * t].map(
        (v) => v / 100,
      );
      at(Math.floor((piece[0] + piece[2]) / 256), Math.floor((piece[1] + piece[3]) / 256)).walls.push([
        ...piece,
        wide / 200,
        ay / 100,
        high / 100,
      ]);
    }
  }
  faces.sort((a, b) => a[0] - b[0]);
  for (const face of faces) {
    at(Math.floor(face[1] / 12800), Math.floor(face[3] / 12800)).faces.push(face);
  }
  if (files.has(TRACKS)) {
    addTracks(await files.json(TRACKS), at);
  }
  // Only the few tiles around the rider are ever built, but the pieces of all of them are hundreds of
  // thousands of small arrays. They wait as text, which is a fraction of the size and one thing each.
  for (const [at, tile] of tiles) {
    const { materials: _, ...pieces } = tile;
    tiles.set(at, JSON.stringify(pieces));
  }
  return (tx, tz) => {
    const pieces = tiles.get(key(tx, tz));
    return pieces && { ...JSON.parse(pieces), materials };
  };
}

function addTracks({ runs = [], crossings = [], tracks = [] }, at) {
  const put = (piece) => {
    const [ax, , az, bx, , bz] = piece;
    at(Math.floor((ax + bx) / 256), Math.floor((az + bz) / 256)).rails.push(piece);
  };
  const roads = new Map();
  for (const { t } of crossings) {
    for (const [run, , x, z] of t) {
      roads.set(run, [...(roads.get(run) ?? []), [x, z]]);
    }
  }
  runs.forEach(({ line, p }, run) => {
    for (let i = 1; i < p.length; i++) {
      const [a, b] = [p[i - 1], p[i]];
      if (a[3] || b[3]) {
        continue;
      }
      const [ax, ay, az, bx, by, bz] = [...a.slice(0, 3), ...b.slice(0, 3)].map((v) => v / 100);
      const slab =
        line === 'Valley Line' ||
        roads.get(run)?.some(([x, z]) => Math.hypot((ax + bx) / 2 - x, (az + bz) / 2 - z) < 9);
      put([ax, ay, az, bx, by, bz, slab ? Bed.Slab : Bed.Ballast]);
    }
  });
  for (const line of tracks) {
    for (let i = 3; i < line.length; i += 2) {
      const [ax, az, bx, bz] = [line[i - 3], line[i - 2], line[i - 1], line[i]].map((v) => v / 10);
      const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 16));
      for (let k = 0; k < n; k++) {
        const [s, t] = [k / n, (k + 1) / n];
        put([ax + (bx - ax) * s, null, az + (bz - az) * s, ax + (bx - ax) * t, null, az + (bz - az) * t, Bed.Siding]);
      }
    }
  }
}
