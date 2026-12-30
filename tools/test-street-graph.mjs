import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import { makeLanes2, makeYaw } from '../src/street/lanes.ts';
import { schema2 } from '../src/world/schema.ts';
import { makeFile } from '../src/world/world-file.ts';

const files = new URL('../public/files/', import.meta.url);
const name = fs.readdirSync(files).find((file) => file.startsWith('world__city-'));
const city = makeFile(new Uint8Array(zlib.gunzipSync(fs.readFileSync(new URL(name, files)))), schema2);
const { edges, edgePoints, nodes, strips } = city.t;
const graph = makeLanes2(city);

test('the street graph reads every edge and node out of the map', () => {
  assert.equal(graph.edges.length, edges.rows);
  assert.equal(graph.nodes.length, nodes.rows);
  for (let i = 0; i < edges.rows; i += 37) {
    const edge = graph.edges[i];
    assert.equal(edge.index, i);
    assert.equal(edge.from, edges.from[i]);
    assert.equal(edge.to, edges.to[i]);
    assert.ok(graph.nodes[edge.from].edges.includes(i) && graph.nodes[edge.to].edges.includes(i));
    assert.deepEqual(
      edge.strips.map((strip) => [strip.index, strip.kind]),
      Array.from({ length: edges.strip[i + 1] - edges.strip[i] }, (_, n) => [n, strips.kind[edges.strip[i] + n]]),
    );
    assert.equal(edge.points.length, (edges.point[i + 1] - edges.point[i]) * 3);
    assert.ok(Math.abs(edge.points[0] - edgePoints.xyz[edges.point[i] * 3] / 100) < 0.01);
  }
});

test('the nearest street is the one a search through all of them finds', () => {
  const distanceTo = (x, z) => {
    let best = Infinity;
    for (let i = 0; i < edges.rows; i++) {
      for (let p = edges.point[i]; p < edges.point[i + 1] - 1; p++) {
        const [ax, az, bx, bz] = [p * 3, p * 3 + 2, p * 3 + 3, p * 3 + 5].map((at) => edgePoints.xyz[at] / 100);
        const [dx, dz] = [bx - ax, bz - az];
        const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
        best = Math.min(best, Math.hypot(ax + dx * t - x, az + dz * t - z));
      }
    }
    return best;
  };
  for (let i = 1; i <= 8; i++) {
    const node = graph.nodes[Math.floor((i * nodes.rows) / 9)];
    const [x, z] = [node.x + i * 3, node.z - i * 5];
    const yaw = makeYaw();
    assert.ok(graph.nearest(x, z, 200, yaw));
    assert.ok(Math.abs(yaw.distance - distanceTo(x, z)) < 0.02, `${yaw.distance} at ${x}, ${z}`);
  }
});
