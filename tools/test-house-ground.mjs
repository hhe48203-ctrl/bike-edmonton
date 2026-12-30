import assert from 'node:assert/strict';
import test from 'node:test';
import { liftOf, settleHouses } from '../src/buildings/settle.ts';
import { Style } from '../src/world/schema.ts';

// Square buildings, ten metres a side, one at each `x`.
function townOf(list) {
  const xz = list.flatMap(({ x }) => [x, 0, x + 10, 0, x + 10, 10, x, 10].map((e) => e * 100));
  return {
    buildings: {
      rows: list.length,
      id: Uint32Array.from(list, (_, i) => i + 1),
      parent: Uint32Array.from(list, ({ parent }) => parent ?? 0),
      flags: new Uint16Array(list.length),
      baseY: Int32Array.from(list, ({ base }) => base * 100),
      bottom: new Uint32Array(list.length),
      top: Uint32Array.from(list, ({ top }) => top * 100),
      style: Uint8Array.from(list, ({ style }) => style ?? Style.House),
      ring: Uint32Array.from({ length: list.length + 1 }, (_, i) => i),
    },
    rings: { point: Uint32Array.from({ length: list.length + 1 }, (_, i) => i * 4) },
    ringPoints: { xz: Int32Array.from(xz) },
  };
}
const slope = (x) => x / 10;

test('a house on a gentle slope is raised to its highest ground', () => {
  const town = townOf([{ x: 0, base: 0, top: 3 }]);
  settleHouses(town, slope);
  assert.equal(town.buildings.baseY[0], 100);
});

test('a house on level ground, or already above it, stays where it is', () => {
  const town = townOf([
    { x: 0, base: 0, top: 3 },
    { x: 20, base: 2, top: 3 },
  ]);
  settleHouses(town, () => 0);
  assert.deepEqual([...town.buildings.baseY], [0, 200]);
});

test('a full storey always shows above the ground', () => {
  for (let top = 1.5; top < 9; top += 0.5) {
    for (let rise = 0; rise < 9; rise += 0.25) {
      const lift = liftOf(rise, top);
      assert.ok(lift >= 0 && lift <= rise);
      assert.ok(top + lift - rise >= Math.min(top, 2.7) - 1e-9, `rise ${rise}, top ${top}`);
    }
  }
});

test('the parts of one house move together, and other buildings do not move', () => {
  const town = townOf([
    { x: 0, base: 0, top: 3 },
    { x: 10, base: 0, top: 3, parent: 1 },
    { x: 0, base: 0, top: 3, style: Style.Civic },
  ]);
  settleHouses(town, slope);
  const [a, b, c] = town.buildings.baseY;
  assert.equal(a, b);
  assert.ok(a > 100);
  assert.equal(c, 0);
});
