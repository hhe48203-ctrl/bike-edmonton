import assert from 'node:assert/strict';
import test from 'node:test';
import { keepIn, makeRooms, shapeOf } from '../src/traffic/keep-to-road.ts';
import { Movers } from '../src/traffic/movers.ts';
import { Pieces, turnPieces } from '../src/traffic/pieces.ts';

const edge = { bridge: false, tunnel: false };
function laneOf(...points) {
  const path = new Pieces(points, true);
  return { bend: false, path, length: path.length, edge, of: 1, on: [] };
}
function vehicleOn(route, width, front, rear) {
  return Object.assign(new Movers(), { width, front, rear, shape: shapeOf(width, front - rear), route: [...route] });
}

test('a vehicle that pulls over stops at the kerb', () => {
  const lane = laneOf(0, 0, 0, 0, 0, -100);
  const rooms = makeRooms((x) => +(x > -5 && x < 2));
  rooms.begin(Infinity);
  const van = vehicleOn([lane], 2, 1.8, -1.6);
  van.s = 50;
  rooms.prepare(lane, van.shape, 0, 100);
  const off = keepIn(van, 1.5);
  assert.ok(off > 0.5 && off + van.width / 2 < 2, `off ${off}`);
  assert.equal(keepIn(van, 0), 0);
});

test('nothing is settled where the map has not loaded', () => {
  const lane = laneOf(0, 0, 0, 0, 0, -100);
  let loaded = false;
  const rooms = makeRooms((x) => (loaded ? +(x < 1.5) : -1));
  const car = vehicleOn([lane], 1.8, 1.4, -1.4);
  car.s = 10;
  rooms.begin(4);
  rooms.look(car);
  assert.equal(keepIn(car, 1), 1);
  loaded = true;
  for (let i = 0; i < 100; i++) {
    rooms.begin(4);
    rooms.look(car);
  }
  assert.ok(keepIn(car, 1) < 0.6);
});

test('the back wheels of a truck stay on the road in a right turn', () => {
  // North up one road, then east along another, with a kerb of five metres' radius at the corner.
  const before = laneOf(0, 0, 60, 0, 0, 10);
  const after = laneOf(10, 0, 0, 70, 0, 0);
  const path = turnPieces({ x: 0, y: 0, z: 10, yaw: 0 }, { x: 10, y: 0, z: 0, yaw: Math.PI / 2 }, 10);
  const turn = { bend: true, path, length: path.length, before, after, on: [] };
  const isRoad = (x, z) =>
    (x > -6 && x < 2 && z > -6) || (z > -6 && z < 2 && x > -6) || (x < 7 && z < 7 && Math.hypot(x - 7, z - 7) > 5);
  const drive = (keep) => {
    const truck = vehicleOn([before, turn, after], 2.4, 2.1, -1.8);
    truck.s = 20;
    const rooms = makeRooms((x, z) => +isRoad(x, z));
    before.rooms = turn.rooms = after.rooms = undefined;
    truck.settle();
    let count = 0;
    for (let i = 0; i < 1000 && (truck.route.length > 1 || truck.s < 20); i++) {
      if (keep) {
        rooms.begin(Infinity);
        rooms.look(truck);
      }
      truck.speed = 5;
      truck.accel = truck.accelTo = 0;
      truck.advance(1 / 30);
      const cos = (Math.cos(truck.yaw) * truck.width) / 2;
      const sin = (Math.sin(truck.yaw) * truck.width) / 2;
      for (const [x, z] of [
        [truck.fx, truck.fz],
        [truck.bx, truck.bz],
      ]) {
        count += !isRoad(x + cos, z + sin) + !isRoad(x - cos, z - sin);
      }
    }
    return count;
  };
  assert.ok(drive(false) > 0);
  assert.equal(drive(true), 0);
});

test('a turn between far-off lane ends keeps to the two lanes', () => {
  const path = turnPieces({ x: 0, y: 0, z: 40, yaw: 0 }, { x: 40, y: 2, z: 0, yaw: Math.PI / 2 }, 10);
  for (let i = 0; i < path.n; i++) {
    assert.ok(Math.min(Math.abs(path.x[i]), Math.abs(path.z[i])) < 3.5, `${path.x[i]}, ${path.z[i]}`);
  }
  assert.deepEqual([path.x[0], path.z[0]], [0, 40]);
  assert.ok(Math.hypot(path.x[path.n - 1] - 40, path.z[path.n - 1]) < 1e-6);
  assert.equal(path.y[path.n - 1], 2);
});
