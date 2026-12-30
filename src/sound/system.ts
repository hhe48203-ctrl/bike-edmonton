// @ts-nocheck
import { Beds } from './beds.ts';
import { Maths, makeMaths, mathsOf } from './maths.ts';
import { wordsTable } from '../people/lines/words.ts';
import { Mix, mixList } from './mix.ts';

const systemNumber = 1 / 40;
const ears = makeMaths();
const systemThing = new Maths();
const byKey = new Map();
const systemTable = {
  y: 0,
  surface: '',
  kind: 'road',
  nx: 0,
  ny: 1,
  nz: 0,
};
let rider = null;
let stream = null;
let bank = null;
let systemFlag = false;
let currentTime = 0;
let systemFlag2 = false;
let systemNumber2 = -1;
let element = 0;
let element2 = 0;
let element3 = 0;
let systemFlag3 = true;
let systemNumber3 = 0;
export const system = {
  name: 'sound',
  start(ctx) {
    const options = ctx.options;
    if (
      (options.shot && !['live', 'ride', 'hand'].some((e) => options.get(e) === '1')) ||
      options.get('mute') !== null
    ) {
      return;
    }
    const { bus } = ctx;
    const fn = () => {
      doSystem(ctx).catch((error) => {
        console.warn('The sound did not start, the game goes on without.', error);
      });
      // A call or Siri leaves the sound 'interrupted' on iOS, not 'suspended'.
      if (rider && rider.state !== 'running' && rider.state !== 'closed' && !document.hidden) {
        rider.resume().catch(() => {});
      }
    };
    bus.on('gesture', fn);
    if (navigator.userActivation?.hasBeenActive) {
      fn();
    }
    for (const e of ['pointerup', 'keyup', 'touchend']) {
      addEventListener(e, fn, {
        passive: true,
      });
    }
    document.addEventListener('visibilitychange', () => {
      if (rider) {
        if (document.hidden) {
          rider.suspend();
        } else {
          rider.resume();
        }
      }
    });
    bus.on('mute', (e) => {
      systemFlag2 = e;
    });
    bus.on('jump', () => {
      systemFlag3 = true;
    });
    const fn2 = () => (stream && systemNumber2 > 0 ? stream : null);
    bus.on('sound', (e) => fn2()?.sound(e));
    bus.on('horn', (side) => fn2()?.horn(side.mover, side.long));
    bus.on('bell', () => fn2()?.bell());
    bus.on('bump', (e) => fn2()?.bump(e.strength));
    bus.on('shift', () => fn2()?.shift());
    bus.on('dock.take', () => fn2()?.dock(true));
    bus.on('dock.return', () => fn2()?.dock(false));
    bus.on('trick', (e) => fn2()?.trick(e));
  },
  tile(tile, t) {
    const n = tile.tx + ',' + tile.tz;
    if (t === 'out') {
      byKey.delete(n);
    } else {
      byKey.set(n, tile);
    }
    stream?.tile(tile, t !== 'out');
  },
  frame(e, out) {
    if (!rider || !stream || !bank) {
      return;
    }
    const n = systemOf(out);
    if (n !== systemNumber2) {
      systemNumber2 = n;
      stream.volume(n, n === 0 ? 0.08 : 0.4);
    }
    if (rider.state !== 'running') {
      systemFlag3 = true;
      return;
    }
    const currentTime2 = Math.min(rider.currentTime - currentTime, 0.25);
    if (!(currentTime2 < systemNumber)) {
      currentTime = rider.currentTime;
      doSystem2(currentTime2, out);
      stream.update(currentTime2, out);
      bank.sweep();
    }
  },
};
export const stats = () => stream?.stats();
async function doSystem(ctx) {
  if (!systemFlag) {
    systemFlag = true;
    rider = new AudioContext({
      latencyHint: 'interactive',
    });
    rider.resume();
    bank = new Beds(rider);
    await bank.load(ctx.files, mixList);
    stream = new Mix(rider, bank, ears, ctx, ctx.random('sound'), ctx.quality.detail > 0);
    for (const value of byKey.values()) {
      stream.tile(value, true);
    }
    bank.add(ctx.files, Object.keys(wordsTable));
  }
}
function doSystem2(currentTime, ctx) {
  const elements = ctx.camera.matrixWorld.elements;
  const element4 = elements[12];
  const element5 = elements[13];
  const element6 = elements[14];
  const ears2 = ears;
  const s = Math.hypot(element4 - element, element5 - element2, element6 - element3) > 6 + 90 * currentTime;
  if (systemFlag3 || s) {
    systemFlag3 = false;
    ears2.vx = ears2.vy = ears2.vz = 0;
    if (s) {
      stream.jumped();
    }
  } else {
    const currentTime2 = Math.min(1, currentTime * 9);
    ears2.vx += ((element4 - element) / currentTime - ears2.vx) * currentTime2;
    ears2.vy += ((element5 - element2) / currentTime - ears2.vy) * currentTime2;
    ears2.vz += ((element6 - element3) / currentTime - ears2.vz) * currentTime2;
  }
  element = element4;
  element2 = element5;
  element3 = element6;
  ears2.x = element4;
  ears2.y = element5;
  ears2.z = element6;
  ears2.yaw = Math.atan2(-elements[8], elements[10]);
  ears2.speed = Math.hypot(ears2.vx, ears2.vy, ears2.vz);
  ears2.night = ctx.sky.night;
  ears2.wet = ctx.sky.wet;
  systemNumber3 += currentTime;
  if (systemNumber3 > 0.05) {
    systemNumber3 = 0;
    const y = ctx.world.footing(element4, element6, element5, systemTable).y;
    ears2.height = Math.max(0, element5 - Math.min(y, element5));
    const n = +(
      ears2.height < 12 && ctx.world.footing(element4, element6, element5 + 22, systemTable).y - element5 > 2.2
    );
    ears2.under += (n - ears2.under) * 0.12;
    if (ears2.height < 60) {
      systemThing.look(ctx.world, ears2);
    } else {
      ears2.walls += -ears2.walls * 0.1;
    }
  }
}
function systemOf(ctx) {
  return systemFlag2 || document.hidden
    ? 0
    : (ctx.clock.paused ? 0.22 : 1) * (1 - 0.25 * mathsOf(ears.height, 200, 1500));
}
