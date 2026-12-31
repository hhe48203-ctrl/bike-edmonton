import assert from 'node:assert/strict';
import test from 'node:test';
import { makeBus } from '../src/core/loading.ts';
import { doWork, doWorkInTurns, inSlices, inTurns } from '../src/core/work.ts';
import { mayDraw, passesHeld, sparePasses } from '../src/post/pass.ts';

const busyFor = (ms) => {
  const end = performance.now() + ms;
  while (performance.now() < end);
};
/** Runs `work` and returns the longest time nothing else could run, and what the work gave. */
async function longestWait(work) {
  let longest = 0;
  let last = performance.now();
  let isOver = false;
  const tick = () => {
    const now = performance.now();
    longest = Math.max(longest, now - last);
    last = now;
    if (!isOver) {
      setImmediate(tick);
    }
  };
  setImmediate(tick);
  const value = await work();
  isOver = true;
  return { longest, value };
}
function* tenPieces(ms) {
  for (let i = 0; i < 10; i++) {
    busyFor(ms);
    yield;
  }
  return 'done';
}

test('inTurns lets others run between its turns and gives the result', async () => {
  const { longest, value } = await longestWait(() => inTurns(tenPieces(20)));
  assert.equal(value, 'done');
  assert.ok(longest < 100, `nothing else ran for ${longest} ms`);
});

test('inTurns passes a failure on', async () => {
  await assert.rejects(
    inTurns(
      (function* () {
        yield;
        throw Error('no');
      })(),
    ),
    /no/,
  );
});

test('a long budget of queued work is split between frames', async () => {
  doWork(0);
  const work = inSlices(tenPieces(20));
  const { longest, value } = await longestWait(async () => {
    await doWorkInTurns(800);
    return work;
  });
  assert.equal(value, 'done');
  assert.ok(longest < 120, `nothing else ran for ${longest} ms`);
});

test('late listeners hear what they missed, and never after something newer', async () => {
  const bus = makeBus();
  bus.send('jump', 1);
  const heard = [];
  for (const name of ['a', 'b', 'c']) {
    bus.on('jump', (e) => heard.push(name + e));
  }
  const caughtUp = bus.catchUp();
  bus.send('jump', 2);
  await caughtUp;
  for (const name of ['a', 'b', 'c']) {
    assert.deepEqual(
      heard.filter((e) => e.startsWith(name)),
      [name + 1, name + 2],
    );
  }
  bus.send('jump', 3);
  assert.equal(heard.length, 9);
});

test('a listener may send while it catches up', async () => {
  const bus = makeBus();
  bus.send('jump', 1);
  const heard = [];
  bus.on('hour', (e) => heard.push(e));
  bus.on('jump', () => bus.send('hour', 5));
  await bus.catchUp();
  assert.deepEqual(heard, [5]);
});

test('under the cover new passes wait for time, but not for ever', () => {
  const [first, second] = [{}, {}];
  sparePasses(true);
  assert.equal(mayDraw(first), true);
  busyFor(45);
  assert.equal(mayDraw(first), true);
  assert.equal(mayDraw(second), false);
  assert.equal(passesHeld(), true);
  let frames = 1;
  for (; !mayDraw(second) && frames < 50; frames++) {
    sparePasses(true);
    busyFor(45);
  }
  assert.ok(frames < 20, `${frames} frames`);
  sparePasses(true);
  assert.equal(mayDraw(second), true);
  assert.equal(passesHeld(), false);
  sparePasses(false);
  assert.equal(mayDraw({}), true);
});
