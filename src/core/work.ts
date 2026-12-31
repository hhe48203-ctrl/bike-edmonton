// @ts-nocheck
const queue = [];
let isPaced = false;
let turnsTaken = 0;
export const turnsTakenSoFar = () => turnsTaken;
function runUntil(shaders, now) {
  try {
    while (true) {
      const { done, value } = shaders.work.next();
      turnsTaken++;
      if (done) {
        shaders.done(value);
        return true;
      }
      if (performance.now() >= now) {
        return false;
      }
    }
  } catch (error) {
    shaders.failed(error);
    return true;
  }
}
export function inSlices(work) {
  return new Promise((resolve, reject) => {
    const shaders = {
      work,
      done: resolve,
      failed: reject,
    };
    if (isPaced) {
      queue.push(shaders);
    } else {
      runUntil(shaders, Infinity);
    }
  });
}
export function doWork(e) {
  isPaced = true;
  if (!queue.length) {
    return;
  }
  const now = performance.now() + e;
  while (queue.length && performance.now() < now) {
    if (runUntil(queue[0], now)) {
      queue.shift();
    }
  }
}
/** Lets the browser hand out taps and draw before what follows. */
export const breathe = () =>
  new Promise((resolve) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => {
      port1.close();
      resolve();
    };
    port2.postMessage(0);
  });
const TURN_MS = 12;
/** Runs work to its end in short turns. A tap waits for one turn at most, not for the whole of it. */
export async function inTurns(work, most = TURN_MS) {
  while (true) {
    const now = performance.now() + most;
    do {
      const { done, value } = work.next();
      if (done) {
        return value;
      }
    } while (performance.now() < now);
    await breathe();
  }
}
let isWorkingOn = false;
/** As doWork, but what a long budget leaves after the first turn is done between frames, turn by turn. */
export async function doWorkInTurns(e, most = 2 * TURN_MS) {
  doWork(Math.min(e, most));
  if (isWorkingOn) {
    return;
  }
  isWorkingOn = true;
  try {
    for (let left = e - most; left > 0 && queue.length; left -= most) {
      await breathe();
      doWork(Math.min(left, most));
    }
  } finally {
    isWorkingOn = false;
  }
}
export function runToEnd(prev) {
  while (true) {
    const { done, value } = prev.next();
    if (done) {
      return value;
    }
  }
}
