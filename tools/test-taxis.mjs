import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';

const { COOP_WHITE, YELLOW_CAB, taxiBodies, tintOf } = await import('../src/cars/colours.ts');
const { modelOf } = await import('../src/cars/model.ts');
const { PART_ROOF_SIGN, makeTaxis, taxiParts } = await import('../src/cars/taxi.ts');
const { sizesTable } = await import('../src/cars/sizes.ts');

const folder = new URL('../public/files/', import.meta.url);
const name = readdirSync(folder).find((file) => file.startsWith('cars__bodies-'));
const file = readFileSync(new URL(name, folder));
const models = await modelOf(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));
const plain = new Map(models);
makeTaxis(models);

test('cabs come in the colours of both Edmonton firms', () => {
  for (const cab of Object.keys(taxiBodies)) {
    const seen = new Set(Array.from({ length: 100 }, (_, i) => tintOf(cab, i / 100)));
    assert.deepEqual([...seen].sort(), [COOP_WHITE, YELLOW_CAB].sort());
  }
});

test('every cab is an everyday car with lettering and a roof sign, at every distance', () => {
  for (const [cab, body] of Object.entries(taxiBodies)) {
    const levels = models.get(cab);
    assert.equal(levels.length, plain.get(body).length);
    levels.forEach((geometry, level) => {
      const kind = geometry.getAttribute('kind').array;
      const at = geometry.getAttribute('position').array;
      const parts = Array.from({ length: kind.length / 4 }, (_, i) => kind[i * 4 + 1]);
      assert.ok(parts.some((part) => taxiParts.some((taxi) => taxi.part === part)), `${cab} ${level} has no lettering`);
      const sign = parts.flatMap((part, i) => (part === PART_ROOF_SIGN ? [at[i * 3 + 1]] : []));
      assert.ok(sign.length, `${cab} ${level} has no roof sign`);
      const roof = plain.get(body)[level].boundingBox.max.y;
      assert.ok(Math.max(...sign) > roof + 0.08, `${cab} ${level} has its sign inside the roof`);
      assert.ok(Math.max(...sign) < sizesTable[cab][2] + 0.06, `${cab} ${level} is taller than its size`);
      assert.ok(Math.max(...geometry.getIndex().array) < parts.length);
    });
  }
});

test('making cabs leaves the everyday cars as they were', () => {
  for (const body of Object.values(taxiBodies)) {
    for (const geometry of plain.get(body)) {
      const kind = geometry.getAttribute('kind').array;
      for (let i = 1; i < kind.length; i += 4) assert.ok(kind[i] < 8);
    }
  }
});
