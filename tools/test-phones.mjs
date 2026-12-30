import assert from 'node:assert/strict';
import test from 'node:test';
import { Grower } from '../src/core/grower.ts';
import { phoneRatio } from '../src/core/phone-picture.ts';
import { pace } from '../src/core/pace.ts';
import { isTouch } from '../src/core/touch.ts';
import { Fronts } from '../src/far/crowns.ts';

const setGlobals = (t, values) => {
  for (const [key, value] of Object.entries(values)) {
    const before = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value });
    t.after(() => (before ? Object.defineProperty(globalThis, key, before) : delete globalThis[key]));
  }
};
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15';
const machines = [
  ['iPhone', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', 5, true, false, true],
  ['iPad', MAC, 5, true, false, true],
  ['iPad with a trackpad', MAC, 5, true, true, true],
  ['Mac', MAC, 0, false, true, false],
  ['Android phone', 'Mozilla/5.0 (Linux; Android 15; K) Chrome/140.0 Mobile Safari/537.36', 5, true, false, true],
  ['Android tablet with a pen', 'Mozilla/5.0 (Linux; Android 15; K) Chrome/140.0 Safari/537.36', 10, true, true, true],
  ['Android tablet, desktop site', 'Mozilla/5.0 (X11; Linux x86_64) Chrome/140.0 Safari/537.36', 5, true, true, true],
  ['Windows laptop with a touch screen', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140.0', 10, false, true, false],
  ['Windows tablet with a mouse', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140.0', 10, true, true, false],
  ['Linux desktop', 'Mozilla/5.0 (X11; Linux x86_64) Chrome/140.0', 0, false, true, false],
];
for (const [name, userAgent, maxTouchPoints, coarse, fine, expected] of machines) {
  test(`${name} is ${expected ? '' : 'not '}treated as a phone`, (t) => {
    setGlobals(t, {
      navigator: { userAgent, maxTouchPoints },
      matchMedia: (query) => ({ matches: query === '(pointer: coarse)' ? coarse : fine }),
    });
    assert.equal(isTouch(), expected);
  });
}

for (const [deviceMemory, small] of [
  [2, true],
  [4, true],
  [8, false],
  [undefined, false],
]) {
  test(`a phone with ${deviceMemory ?? 'an unknown amount of'} GB is ${small ? '' : 'not '}a small one`, async (t) => {
    const store = new Map();
    setGlobals(t, {
      navigator: { userAgent: 'iPhone', maxTouchPoints: 5, deviceMemory },
      matchMedia: () => ({ matches: true }),
      location: { search: '' },
      document: { visibilityState: 'visible', addEventListener() {} },
      addEventListener() {},
      sessionStorage: {
        getItem: (key) => store.get(key) ?? null,
        setItem: (key, value) => store.set(key, value),
        removeItem: (key) => store.delete(key),
      },
    });
    const { isPhone, isSmallPhone } = await import(`../src/core/quality.ts?memory=${deviceMemory}`);
    assert.equal(isPhone(), true);
    assert.equal(isSmallPhone(), small);
  });
}

test('phone pictures get sharper by choice, within their number of pixels', () => {
  const ratios = ['light', 'balanced', 'sharp'].map((name) => phoneRatio(390, 664, name));
  assert.deepEqual(ratios, [1.15, 1.5, 2]);
  assert.ok(phoneRatio(1024, 1366, 'sharp') < 1.3);
  assert.equal(phoneRatio(1024, 1366, 'light'), 1);
});

test('saving battery holds a phone near 30 pictures a second and lets go again', () => {
  const steady = () => {
    for (let i = 0; i < 4000; i++) {
      pace.judge({ gap: pace.beats * pace.beat, card: 2, page: 3 }, false);
    }
    return Math.round(1000 / (pace.beats * pace.beat));
  };
  pace.cool = true;
  for (const [rate, full] of [
    [60, 60],
    [120, 60],
  ]) {
    pace.beat = 1000 / rate;
    pace.rests(true);
    assert.equal(steady(), 30);
    pace.rests(false);
    assert.equal(steady(), full);
  }
});

test('Grower returns what a plain list would, across its pieces', () => {
  const grower = new Grower(Float32Array);
  const list = [];
  for (let i = 0; i < 70000; i++) {
    grower.push(i, -i / 2);
    list.push(i, -i / 2);
  }
  assert.equal(grower.at(131073), list[131073]);
  assert.deepEqual(grower.done(), Float32Array.from(list));
  assert.equal(grower.length, 0);
  assert.equal(new Grower(Uint32Array).done().length, 0);
});

test('Fronts gives back the buildings it was given', () => {
  const front = (id) => ({
    id,
    stand: 3,
    ring: Array.from({ length: 3 + (id % 4) }, (_, i) => [id + i / 3, -i]),
    x: 1.1,
    z: 2.2,
    wide: 3.3,
    street: 600.5,
    base: 598,
    top: 620 + id,
    crown: 2,
    roof: 1,
    kind: 4,
    seed: 0.123456789,
    glassy: id % 2 === 0,
    inner: id % 3 === 0,
    wall: [1.5, 2.5, 3.5],
    pane: [52, 58, 64, 0],
    cover: [7, 8, 9],
    bays: [2.3, 3.4, 0.48, 0.52],
  });
  const fronts = new Fronts();
  const list = Array.from({ length: 5000 }, (_, i) => front(i));
  fronts.push(...list);
  assert.deepEqual(
    list.map((_, i) => fronts.get(i)),
    list,
  );
  assert.equal(fronts.height(10), 630 + 2 - 600.5);
});
