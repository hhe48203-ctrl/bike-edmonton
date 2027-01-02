import assert from 'node:assert/strict';
import test from 'node:test';
import { edmonton } from '../src/cities/edmonton.ts';
import { FlightLens } from '../src/map/flight-lens.ts';

const places = edmonton.starts.map(([, name, lat, lon]) => [name, ...edmonton.project(lat, lon)]);

test('the map can be moved to every starting place', () => {
  for (const [name, x, z] of places) {
    const lens = new FlightLens();
    for (let i = 0; i < 100; i++) {
      lens.shift((x - lens.toX) / 5, (z - lens.toZ) / 5);
    }
    assert.ok(Math.hypot(lens.toX - x, lens.toZ - z) < 1, name);
  }
});

test('the map opens over the rider, wherever the ride is', () => {
  for (const [name, x, z] of places) {
    const lens = new FlightLens();
    lens.over(x, z);
    assert.ok(Math.hypot(lens.x - x, lens.z - z) < 351, name);
  }
});

test('the map stays over the city', () => {
  const { west, east, north, south } = edmonton.flight.reach;
  const lens = new FlightLens();
  lens.shift(1e6, 1e6);
  assert.deepEqual([lens.toX, lens.toZ], [east, south]);
  lens.shift(-1e6, -1e6);
  assert.deepEqual([lens.toX, lens.toZ], [west, north]);
});
