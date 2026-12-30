// Lists the traffic lanes whose road is not drawn, for src/traffic/undrawn-lanes.ts. In a few places
// the street graph has lanes where the map has only lawn or pavement. Run this again whenever the
// world files change:
//
//   node --experimental-transform-types tools/find-undrawn-lanes.mjs
//
// It reads the whole city, which takes a minute or two.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

globalThis.location ??= { search: '' };
globalThis.localStorage ??= { getItem: () => null };
const { makeFile } = await import('../src/world/world-file.ts');
const { schema, schema2, Ground, Strip } = await import('../src/world/schema.ts');
const { groundHeightOf3, makeAreas, size } = await import('../src/street/ground-height.ts');
const { makeLanes2 } = await import('../src/street/lanes.ts');
const { makeLanes } = await import('../src/traffic/lanes.ts');
const { makePieces } = await import('../src/traffic/pieces.ts');

const HALF = 0.96;
const STEP = 2;
// The longest stretch with no road under it that a lane may have, in metres.
const LEAST = 16;

const folder = new URL('../public/files/', import.meta.url);
const names = readdirSync(folder);
function read(name, form) {
  const bytes = readFileSync(new URL(name, folder));
  return makeFile(new Uint8Array(bytes[0] === 31 && bytes[1] === 139 ? gunzipSync(bytes) : bytes), form);
}
const packNames = new Map();
for (const name of names) {
  const match = /^world__p(-?\d+)[_.,](-?\d+)/.exec(name);
  if (match) {
    packNames.set(`${match[1]},${match[2]}`, name);
  }
}
const city = read(
  names.find((name) => name.startsWith('world__city-')),
  schema2,
);
const graph = makeLanes2(city);
const lanes = makeLanes(graph, city.t.nodes.flags, () => -Infinity);
const roads = new Set([Ground.Roadway, Ground.BusLane, Ground.BikeLane, Ground.Parking, Ground.Rail]);

const packs = new Map();
function packAt(px, pz) {
  const key = `${px},${pz}`;
  if (!packs.has(key)) {
    const name = packNames.get(key);
    const t = name && read(name, schema).t;
    packs.set(key, t ? { t, areas: makeAreas(t, px * size, pz * size, size) } : null);
    if (packs.size > 12) {
      packs.delete(packs.keys().next().value);
    }
  }
  return packs.get(key);
}
function isRoad(x, z) {
  const pack = packAt(Math.floor(x / size), Math.floor(z / size));
  if (!pack) {
    return true;
  }
  const area = groundHeightOf3(pack.t, pack.areas, x, z);
  return area >= 0 && roads.has(pack.t.areas.kind[area]);
}

const at = makePieces();
function isDrawn(lane) {
  const reach = lane.of > 1 ? 0.9 : 1.6;
  let bare = 0;
  at.piece = 0;
  for (let s = 0; s < lane.length; s += STEP) {
    lane.path.at(s, 0, at);
    const cos = Math.cos(at.yaw);
    const sin = Math.sin(at.yaw);
    const isClear = (o) =>
      isRoad(at.x + cos * (o - HALF), at.z + sin * (o - HALF)) &&
      isRoad(at.x + cos * (o + HALF), at.z + sin * (o + HALF));
    let clear = false;
    for (let o = 0; o <= reach && !clear; o += 0.25) {
      clear = isClear(o) || isClear(-o);
    }
    bare = clear ? 0 : bare + STEP;
    if (bare >= LEAST) {
      return false;
    }
  }
  return true;
}

const placeOf = (edge) => Math.floor(edge.points[0] / size) * 1e4 + Math.floor(edge.points[2] / size);
const found = {};
let count = 0;
for (const edge of graph.edges.slice().sort((a, b) => placeOf(a) - placeOf(b))) {
  if (edge.bridge || edge.tunnel) {
    continue;
  }
  for (const dir of [1, -1]) {
    // The same order as makeLanes: from the kerb inwards.
    const strips = edge.strips
      .filter((strip) => strip.dir === dir && (strip.kind === Strip.Travel || strip.kind === Strip.Bus))
      .sort((a, b) => (b.at - a.at) * dir);
    lanes
      .of(edge.index)
      .filter((lane) => lane.dir === dir)
      .forEach((lane, i) => {
        if (!isDrawn(lane)) {
          (found[edge.index] ??= []).push(edge.strips.indexOf(strips[i]));
          count++;
        }
      });
  }
}
const lines = Object.keys(found).map((index) => `  ${index}: [${found[index].join(', ')}],`);
writeFileSync(
  new URL('../src/traffic/undrawn-lanes.ts', import.meta.url),
  `// @ts-nocheck
// Lanes of the street graph with no road drawn under them, which traffic keeps off. For each edge,
// the places of those lanes in its \`strips\`. Made by tools/find-undrawn-lanes.mjs.
export const undrawn = {
${lines.join('\n')}
};
`,
);
console.log(`${count} lanes on ${lines.length} edges`);
