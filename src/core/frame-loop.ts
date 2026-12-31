// @ts-nocheck
import { stopWith } from '../ui/cover-screen.ts';
import { loading } from './loading.ts';
import { isPhone } from './quality.ts';
import { pace } from './pace.ts';
import { phoneCalm } from './phone-picture.ts';
import { RideSlices } from './ride-slices.ts';
import { makeStillness } from './stillness.ts';
import { noteTrouble } from './troubles.ts';
import { longFramesOf2 } from './long-frames.ts';
import { breathe, doWork, doWorkInTurns } from './work.ts';
import { makeProgress } from './progress.ts';
import { getCtx } from './gpu-blocks.ts';
import { isStreetsTurn, startStreetsTurn, streetsTurnAt } from './turns.ts';

const shadowNode = {
  covered: 40,
  open: 8,
  whole: 1.5,
};
const frameLoopNumber = 100;
const frameLoopNumber2 = 500;
const frameLoopNumber3 = 16000;
const frameLoopNumber4 = 6;
const frameLoopNumber5 = 100000;
const frameLoopNumber6 = 45000;
const frameLoopNumber7 = 8;
const frameLoopNumber8 = 60;
const frameLoopValue = isPhone() ? 300 : 1500;
const frameLoopNumber9 = 3;
const frameLoopNumber10 = 45000;
const frameLoopNumber11 = 0.72;
const frameLoopNumber12 = 48;
const frameLoopNumber13 = 3;
const frameLoopNumber14 = 15;
const SETTLED_FRAMES = 90;
const frameLoopOf = (open, t) => Math.max(open, t > 80 ? Math.min(t / 2, 800) : 0);
export async function runLoop(out) {
  const { renderer, ctx, hooks, cover, files, stream, shaders, readiness, advance, glance, draw } = out;
  let text = 'covered';
  let p = -1;
  let m = 0;
  let h = 0;
  let g = 0;
  let _ = 0;
  let v = 0;
  let y = 0;
  const device = renderer.backend.device;
  const device2 = device && 'userAgentData' in navigator;
  const S = device2 ? 2 : 3;
  let C = !!device;
  let w = 0;
  let now = 0;
  const E = longFramesOf2(ctx.options.get('pace') === '1', out.meter, device, renderer);
  const D = {
    gap: 0,
    page: 0,
    card: 0,
  };
  let jumped = false;
  const fn = () => {
    jumped = pace.jumped() || jumped;
  };
  ctx.bus.on('jump', fn);
  pace.cool = ctx.quality.tier === 'phone';
  if (pace.cool) {
    pace.rests(phoneCalm());
  }
  const A = pace.cool ? makeStillness(ctx) : null;
  pace.pairs = !!ctx.picture.between && ctx.options.get('between') !== '0';
  const j = Number(ctx.options.get('scale') ?? 0);
  if (j) {
    pace.keep(j);
  }
  let M = 0;
  let now2 = 0;
  let P = 0;
  let state = ctx.rider.state;
  let F = false;
  let gap = 0;
  function fn2(e = false) {
    draw(e);
    _++;
    if (!device || !C) {
      return;
    }
    h++;
    const now3 = performance.now();
    const now4 = now3 - now;
    now = now3;
    device.queue.onSubmittedWorkDone().then(
      () => {
        h = Math.max(0, h - 1);
        const now = performance.now();
        if (device2) {
          D.card = now - Math.max(now3, now2);
        } else if (text === 'whole' && now - now2 < 1 && now4 > 6 && now4 < 30 && ++w > 8) {
          C = false;
          h = 0;
        }
        now2 = now;
        E.done(now3);
      },
      () => {
        h = Math.max(0, h - 1);
      },
    );
  }
  const usePair = () => F || (pace.pairs && pace.beats * pace.beat > 20 && (ctx.picture.canInterpolate?.() ?? true));
  const slices = new RideSlices();
  const canPreview = device && !isPhone() && ctx.options.get('slices') === '1';
  function fn4(t, r) {
    E.begin(t);
    gap += r;
    if (!ctx.clock.paused && ctx.rider.state === 'riding') {
      noteTrouble(r);
    }
    if (F) {
      glance(slices.finish(r));
      ctx.picture.show();
      F = false;
      out.meter.from();
      doWork(shadowNode[text] * 2);
      out.meter.charge('slices');
      E.end(h, false);
      return;
    }
    const i = usePair();
    if (i) {
      ctx.picture.between();
    }
    D.gap = gap;
    gap = 0;
    P = ctx.rider.state === 'riding' ? P + 1 : 0;
    if (ctx.rider.state !== state) {
      const state2 = state;
      state = ctx.rider.state;
      if (state === 'mounting' || (state === 'riding' && state2 === 'above')) {
        fn();
      }
    }
    const { shown } = pace;
    pace.judge(D, P < SETTLED_FRAMES, ue && !(ctx.quality.m3 && hooks.ready));
    if (jumped || pace.shown !== shown) {
      jumped = false;
      out.fit();
    }
    const now = performance.now();
    advance(slices.finish(r, isPhone() && state === 'mounting' ? 250 : 100));
    F = i;
    if (ue) {
      fn9(i);
    } else if (!A?.()) {
      fn2(i);
    }
    out.meter.from();
    if (text === 'open') {
      doWorkInTurns(frameLoopOf(shadowNode.open, r));
    } else {
      doWork(shadowNode[text]);
    }
    out.meter.charge('slices');
    D.page = performance.now() - now;
    E.end(h);
  }
  const fn5 = () => getCtx()?.press;
  let left = 0;
  const fn6 = () => {
    const left2 = stream.left(350);
    left = Math.max(left, left2);
    return left2;
  };
  const clip = makeProgress(
    () => ({
      pictures: fn5()?.left() ?? 0,
      tiles: fn6(),
      shaders: shaders.left(),
    }),
    () => ({
      pictures: fn5()?.done.pictures ?? 0,
      tiles: left - fn6(),
      shaders: shaders.made(),
    }),
    streetsTurnAt,
  );
  ctx.soon = () => (text === 'whole' ? 0 : clip.seconds(performance.now()));
  let se = false;
  let isPassesTurn = false;
  const ce = isPhone() && !ctx.webgpu;
  function fn7(t, r) {
    advance(0);
    if (
      !isStreetsTurn() &&
      ((readiness.aboveMade() && (isPhone() || shaders.openingLeft() <= frameLoopNumber13)) || t > 60000)
    ) {
      startStreetsTurn();
    }
    doWorkInTurns(frameLoopOf(shadowNode.covered, r));
    const share = stream.share();
    if (out.aloft && ce) {
      const made = shaders.made();
      cover.show(
        'Building the streets',
        frameLoopNumber11 *
          Math.min(1, 0.17 * files.share() + (0.98 * made) / Math.max(frameLoopNumber12, made + shaders.left())),
      );
    } else if (out.aloft) {
      cover.show(
        se ? 'Building the streets' : 'Opening the city',
        0.08 + 0.35 * files.share() + 0.27 * shaders.share() + 0.3 * (isStreetsTurn() ? clip.share() : 0),
      );
    } else {
      cover.show(
        share < 1 ? 'Building the streets' : 'Getting the light right',
        0.1 + 0.25 * files.share() + 0.25 * share + 0.4 * shaders.share(),
      );
    }
    if (!y && ((device2 && h > 0) || t - g < (se && !ce ? frameLoopNumber2 : frameLoopNumber))) {
      return false;
    }
    g = t;
    if (y) {
      fn2();
      v = r < frameLoopNumber8 ? v + 1 : 0;
      return cover.whole && (v >= frameLoopNumber7 || t - y > frameLoopValue);
    }
    // The passes and the scene take turns at building shaders: both in one frame hold up a tap for too long.
    isPassesTurn = !isPassesTurn && !!ctx.picture.held?.();
    const reveal = shaders.reveal(out.setOut() ? 'covered' : 'opening', isPassesTurn);
    try {
      ctx.picture.sparing?.(true);
      fn2();
    } finally {
      ctx.picture.sparing?.(false);
      reveal();
    }
    if (ctx.picture.held?.()) {
      return false;
    }
    if (!(
      _ < frameLoopNumber9 ||
      (out.aloft &&
        (ce
          ? se && out.complete() && stream.arrived(350) && shaders.left() <= 1
          : out.setOut() && readiness.nearly(frameLoopNumber13)) &&
        cover.ready(),
      !se &&
        (out.aloft ? out.setOut() && readiness.opening() : out.complete() && readiness.whole()) &&
        ((se = true), shaders.opened(ce)),
      se && out.aloft && ce && !(out.complete() && readiness.made()) && t < frameLoopNumber6)
    )) {
      if (
        se &&
        (!out.aloft ||
          isPhone() ||
          streetsTurnAt() < frameLoopNumber3 ||
          t > frameLoopNumber5 ||
          clip.seconds(t) < frameLoopNumber4)
      ) {
        y = t;
        cover.ready();
        ctx.picture.cut?.();
      }
    }
    return false;
  }
  let ue = true;
  let de = false;
  let fe = 0;
  let now3 = Infinity;
  ctx.bus.on('map.fly', ({ phase }) => {
    de = phase === 'down';
  });
  function fn8() {
    const { state, speed } = ctx.rider;
    const now = performance.now();
    const i =
      state === 'above' ? !de : (state !== 'riding' || Math.abs(speed) < 0.15) && now - now3 > frameLoopNumber10;
    if (state === 'riding') {
      now3 = Math.min(now3, now);
    }
    fe = i ? fe + 1 : 0;
    return fe > frameLoopNumber14;
  }
  function fn9(t) {
    if (text === 'whole') {
      const e = fn8();
      const { state } = ctx.rider;
      if (ce || state === 'riding') {
        shaders.putOff(e && ce ? 'freely' : state === 'above' ? 'not now' : 'singly');
      }
    }
    if (text === 'whole' && fe <= frameLoopNumber14) {
      loading.warming = false;
      fn2(t);
      return;
    }
    const reveal = shaders.reveal('insight');
    try {
      fn2(t);
    } finally {
      reveal();
    }
    if (text === 'whole') {
      if (!shaders.later()) {
        ue = false;
        shaders.done();
        shaders.putOff('singly');
      }
    } else if (out.complete() && readiness.whole()) {
      text = 'whole';
      if (ce) {
        shaders.putOff('not now');
      }
      shaders.whole();
      files.tidy();
      hooks.ready = true;
      ctx.bus.send('whole', undefined);
    }
  }
  let isDrawingLater = false;
  await renderer.setAnimationLoop((e) => {
    pace.asked(e - M);
    M = e;
    if (text !== 'covered') {
      drawAt(e);
    } else if (!isDrawingLater) {
      // Nobody sees the scene yet. The browser paints the cover first, so that a tap shows without waiting for it.
      isDrawingLater = true;
      breathe().then(() => {
        isDrawingLater = false;
        drawAt(e);
      });
    }
  });
  function drawAt(e) {
    const a = p < 0 ? 0 : e - p;
    try {
      if (text !== 'covered') {
        const due = pace.due(a, usePair());
        if (!due || (h >= S && a < 250)) {
          if (due) E.skip();
          if (canPreview && hooks.ready && ctx.rider.state === 'riding' && !ctx.clock.paused) {
            const delta = slices.preview(a);
            if (delta) out.preview(delta);
          }
          return;
        }
      }
      p = e;
      if (text === 'covered') {
        if (!fn7(e, a)) {
          return;
        }
        text = 'open';
        cover.lift();
        shaders.opened(true);
        if (ce) {
          shaders.putOff('not now');
        }
        readiness.seen();
        hooks.shown = true;
        ctx.bus.send('shown', undefined);
      } else {
        fn4(e, a);
      }
      m = 0;
    } catch (error) {
      console.error(error);
      if (++m < 20) {
        return;
      }
      renderer.setAnimationLoop(null);
      stopWith('Something went wrong. Start again to ride on.');
    }
  }
}
