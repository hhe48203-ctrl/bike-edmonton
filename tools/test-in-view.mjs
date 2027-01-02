import assert from 'node:assert/strict';
import test from 'node:test';
import { PerspectiveCamera, Vector3 } from 'three';
import { byBearing, runOf, sightOf } from '../src/core/cull/bearings.ts';
import { MIDDLE, Patch } from '../src/green/patch.ts';
import { Runs, squaresOf } from '../src/green/trees/groves.ts';

const noSight = () => ({ x: 0, z: 0, all: true, from: 0, to: 0 });
/** A phone held sideways, 1.5 m above the ground. */
function cameraAt(x, z, yaw, pitch = 0, y = 1.5) {
  const camera = new PerspectiveCamera(68, 844 / 340, 0.05, 30000);
  camera.rotation.set(pitch, yaw, 0, 'YXZ');
  camera.position.set(x, y, z);
  camera.updateMatrixWorld(true);
  return camera;
}
const isInView = (camera, x, y, z) => {
  const { x: u, y: v, z: w } = new Vector3(x, y, z).project(camera);
  return Math.abs(u) <= 1 && Math.abs(v) <= 1 && w <= 1;
};
const TURNS = Array.from({ length: 24 }, (_, i) => (i / 24) * 2 * Math.PI);

test('the grass keeps every cell in view while the rider turns and moves', () => {
  const patch = new Patch(120, 0.17);
  const sight = noSight();
  let most = 0;
  let x = 4470;
  let z = -11330;
  for (let i = 0; i < 400; i++) {
    const yaw = Math.sin(i / 15) * 4;
    x += 0.2;
    const camera = cameraAt(x, z, yaw, -0.1);
    const mx = x - Math.sin(yaw) * 6.5;
    const mz = z - Math.cos(yaw) * 6.5;
    sightOf(camera, sight);
    if (!patch.covers(mx, mz, sight)) {
      patch.pick(mx, mz, sight, () => true);
    }
    most = Math.max(most, patch.count);
    const has = new Set(patch.cells.subarray(0, patch.count));
    for (let a = -58; a <= 58; a += 3) {
      for (let b = -58; b <= 58; b += 3) {
        const cx = Math.round(mx / 0.17) + a;
        const cz = Math.round(mz / 0.17) + b;
        if (Math.hypot(a, b) < 58 && isInView(camera, cx * 0.17, 0, cz * 0.17)) {
          assert.ok(has.has(cx - patch.atX + MIDDLE + (cz - patch.atZ + MIDDLE) * 256), `step ${i}: ${a}, ${b}`);
        }
      }
    }
  }
  assert.ok(most <= patch.cells.length);
});

test('a camera that looks at its own feet sees every direction', () => {
  assert.equal(sightOf(cameraAt(0, 0, 1, -1.4), noSight()).all, true);
  assert.equal(sightOf(cameraAt(0, 0, 1), noSight()).all, false);
});

test('the far ground in view is one run of the list, wherever the camera looks', () => {
  const corners = [];
  const index = [];
  for (let x = -6000; x < 6000; x += 100) {
    for (let z = -6000; z < 6000; z += 100) {
      index.push(corners.length, corners.length + 1, corners.length + 2);
      corners.push([x, z], [x + 30, z], [x, z + 30]);
    }
  }
  const at = (corner, out) => Object.assign(out, corners[corner]);
  for (const ahead of [0, 2, -3]) {
    const order = byBearing(Uint32Array.from(index), at, 10, 20, ahead);
    assert.deepEqual([...order.index].sort((a, b) => a - b), index);
    let fewest = Infinity;
    for (const yaw of TURNS) {
      const camera = cameraAt(45, 40, yaw);
      const { start, count } = runOf(order, sightOf(camera, noSight()), { start: 0, count: 0 });
      fewest = Math.min(fewest, count);
      const drawn = new Set(order.index.subarray(start, start + count));
      corners.forEach(([x, z], corner) => {
        assert.ok(drawn.has(corner) || !isInView(camera, x, 0, z), `${ahead} ${yaw}: ${x}, ${z}`);
      });
    }
    assert.ok(fewest < index.length * 0.5, `at best ${fewest} of ${index.length}`);
    assert.equal(runOf(order, sightOf(cameraAt(200, 20, 0), noSight()), {}).count, index.length);
  }
});

test('the runs of trees hold every square in view, each once', () => {
  const tiles = [];
  for (let x = -100; x < 100; x += 3) {
    for (let z = -120; z < 120; z += 3) {
      tiles.push(x, z, 1);
    }
  }
  const { count, of } = squaresOf([{ tiles: Int16Array.from(tiles) }]);
  const starts = Uint32Array.from({ length: count + 1 }, (_, i) => i * 50 + 1);
  for (let i = 0; i < tiles.length; i += 3) {
    assert.ok(of(tiles[i], tiles[i + 1]) < count);
  }
  const at = 35;
  const draws = new Uint32Array(at + (count + 1) * 5);
  const runs = new Runs(starts, { corners: 6, first: 12, base: 4 }, draws, at);
  for (const show of [() => 1, () => 0, (i) => +(i % 5 === 0), (i) => +(i > 40 && i < 90)]) {
    const seen = Uint8Array.from({ length: count }, (_, i) => show(i));
    runs.show(seen);
    const times = new Uint8Array(count * 50 + 1);
    for (const offset of runs.now) {
      const [corners, copies, first, base, from] = draws.subarray(offset / 4, offset / 4 + 5);
      assert.deepEqual([corners, first, base], [6, 12, 4]);
      assert.ok(offset / 4 > at);
      for (let i = from; i < from + copies; i++) {
        times[i]++;
      }
    }
    assert.ok(Math.max(...times) <= 1);
    seen.forEach((value, i) => assert.ok(!value || times[i * 50 + 1] === 1));
  }
});
