// @ts-nocheck
import { DirectionalLight, HemisphereLight, PerspectiveCamera, Scene, Vector3 } from 'three/webgpu';
import { STEP } from './lift.ts';
import { startPlaces } from '../places/start-places.ts';
import { wallNamesList } from '../surfaces/wall-names.ts';
import '../places/lookup.ts';
import { laneGraphOf } from '../ride/lane-graph.ts';
import { cityOf2 } from './city.ts';
import { compiled, makeShaders } from './compile.ts';
import { makeCoverScreen } from '../ui/cover-screen.ts';
import { makeFiles } from './files.ts';
import { letHeldBackGo } from './phone.ts';
import { isPhone } from './quality.ts';
import { lastRide, rememberRide } from './reload.ts';
import { gpuDone, makeRenderer } from './renderer.ts';
import { runLoop } from './frame-loop.ts';
import { makeMaterials } from './materials.ts';
import { pace } from './pace.ts';
import { makeMeter, makeMovers } from './movers.ts';
import { makeOptions } from './options.ts';
import { blocksOf, getCtx, gpuBlocksOf9 } from './gpu-blocks.ts';
import { EYE_HEIGHT, spotOf } from './eye.ts';
import { Kinds2 } from './cull/kinds.ts';
import { makeScene } from './scene.ts';
import { lightenForPhone } from './anisotropy.ts';
import { phoneRatio } from './phone-picture.ts';
import { isPlain, watchForRefusals } from './plain.ts';
import { FILM_M3, FILM_M3_PIXELS, makeQuality } from './tiers.ts';
import { randomOf } from './random.ts';
import { makeWarmUp } from './warm-up.ts';
import { makeDaylight } from '../light/daylight.ts';
import { doWork } from './work.ts';
import { makeStream, readyBridges } from './stream/stream.ts';
import { listSystems, makeSystems } from './systems.ts';
import { doFonts } from '../ui/fonts.ts';
import { makeJump } from '../ride/jump.ts';
import { holdBuilders, startStreetsTurn } from './turns.ts';
import { slowCalls } from './slow-calls.ts';
import { makeBus } from './loading.ts';
import { data } from '../places/all-data.ts';

const MOST_STEPS = isPhone() ? 30 : 12;
const promise = new Set(['crowd']);
const SHOT_FRAMES = 8;
const DEFAULT_HOUR = 13.95;
const SETTLE_LIMIT = 300;
export async function start(search) {
  const options = makeOptions(search);
  const n = options.tier === 'phone' && !options.shot && options.get('hand') !== '1' ? lastRide() : null;
  const options2 = n
    ? {
        ...options,
        get: (e) => (e === 'ride' ? 'back' : options.get(e)),
      }
    : options;
  const cover = makeCoverScreen();
  const files = makeFiles(options2.tier === 'phone');
  const elementById = document.getElementById('view');
  const elementById2 = document.getElementById('ui');
  elementById2.classList.toggle('bare', !options2.hud);
  const parts = listSystems(options2.only, new Set((options2.get('no') ?? '').split(',').filter(Boolean)));
  const awning = makeSystems(parts);
  const u = options2.get('hand') === '1';
  const beside = !u && (!options2.shot || options2.get('live') === '1' || options2.get('ride') === '1');
  const f = options2.get('ride') === '1' || n !== null;
  const aloft = beside && !options2.shot && !f && parts.some((part) => part.system.name === 'map');
  if (aloft) {
    holdBuilders();
  } else {
    startStreetsTurn();
  }
  if (!beside) {
    letHeldBackGo();
  }
  cover.show('Opening the map', 0.02);
  doFonts(files);
  for (const part of parts) {
    if (part.opening) {
      files.ahead(part.system.needs ?? [], 'high');
    }
  }
  if (
    aloft &&
    options2.tier !== 'phone' &&
    !('gpu' in navigator) &&
    parts.some((part) => part.system.name === 'spans')
  ) {
    files.ahead(
      wallNamesList.flatMap((e) => ['c', 'd'].map((t) => `tex/solid/${e}.${t}.avif`)),
      'high',
    );
  }
  for (const part of parts) {
    if (!part.opening) {
      files.ahead(part.system.needs ?? [], 'low');
    }
  }
  const movers = makeMovers();
  const [{ renderer, webgpu }, world] = await Promise.all([
    makeRenderer(
      elementById,
      options2.get('gl') === '1' || (options2.get('gl') === null && isPlain()),
      options2.get('lean') !== '0',
      options2.get('thin') ?? 'yes',
    ),
    cityOf2(files, movers),
  ]);
  files.through(renderer);
  gpuBlocksOf9({
    renderer,
    options: options2,
  });
  const scene = new Scene();
  const camera = new PerspectiveCamera(58, 1, 0.08, 40000);
  scene.add(camera);
  const shaders = makeShaders(renderer, scene, beside, aloft);
  const bus = makeBus();
  const sky = makeDaylight(options2.hour ?? DEFAULT_HOUR);
  const quality = makeQuality(
    options2.tier ?? (webgpu ? 'high' : 'standard'),
    options2.get('hand') === '1' ? options2.get : undefined,
    webgpu,
  );
  if (beside && quality.tier === 'film' && options2.get('m3') === '1') {
    Object.assign(quality, FILM_M3);
  }
  if (quality.tier === 'phone') {
    lightenForPhone(renderer);
  }
  const { device } = renderer.backend;
  if (device && beside) {
    watchForRefusals(device, () => ctx.rider.state !== 'above');
  }
  const city =
    Kinds2.works(renderer) && options2.get('cull') !== '0'
      ? new Kinds2(renderer, scene, camera, (e) => ctx.materials.get(e), {
          houses: options2.get('houses') !== '0',
          faces: options2.get('faces') !== '0',
          read: '__perf' in globalThis,
          aloft,
          corners: Number(options2.get('corners')) * 1000000 || undefined,
        })
      : null;
  const props = makeScene({
    scene,
    camera,
    quality,
    renderer,
    city,
  });
  const clock = {
    now: 0,
    frame: 0,
    blend: 0,
    rate: 1,
    paused: false,
  };
  const rider = {
    at: new Vector3(),
    velocity: new Vector3(),
    yaw: 0,
    pitch: 0,
    lean: 0,
    steer: 0,
    speed: 0,
    crank: 0,
    pedalling: false,
    braking: 0,
    state: 'above',
    view: 'bars',
    footing: {
      y: 0,
      surface: 'ground.asphalt',
      kind: 'road',
      nx: 0,
      ny: 1,
      nz: 0,
    },
    airborne: false,
    wheelie: 0,
    skid: 0,
    grind: 0,
    rush: 0,
    using: 'keys',
  };
  let A = {
    draw: () => {
      renderer.render(scene, camera);
    },
  };
  const ctx = {
    renderer,
    webgpu,
    scene,
    camera,
    ui: elementById2,
    world,
    sky,
    materials: makeMaterials(() => ctx),
    files,
    props,
    movers,
    bus,
    rider,
    clock,
    options: options2,
    quality,
    eye: null,
    whole: () => readiness.stands(),
    stage: () => readiness.stage(),
    random: (seed) => randomOf(seed, options2.seed),
    get picture() {
      return A;
    },
    set picture(e) {
      A = e;
      fit();
    },
  };
  await readyBridges(files);
  const stream = makeStream(
    ctx,
    [awning.crier],
    world,
    props,
    city,
    () =>
      awning.live.some((e) => e.name === 'surfaces' && e.ready?.() !== false) && !(beside && shaders.busyUpTo('walls')),
  );
  world.attach({
    liveTile: stream.liveTile,
    settled: stream.settled,
    clock,
  });
  function fit() {
    const clientWidth = elementById.clientWidth || innerWidth;
    const clientHeight = elementById.clientHeight || innerHeight;
    const ratio = Math.min(
      devicePixelRatio || 1,
      quality.m3 ? Math.sqrt(FILM_M3_PIXELS / (clientWidth * clientHeight)) : Infinity,
      quality.tier === 'phone' ? phoneRatio(clientWidth, clientHeight) : quality.ratio,
    );
    const ratio2 = beside ? Math.max(Math.min(1, ratio), ratio * pace.shown) : ratio;
    renderer.setPixelRatio(ratio2);
    renderer.setSize(clientWidth, clientHeight, false);
    camera.aspect = clientWidth / clientHeight;
    camera.updateProjectionMatrix();
    A.size?.(clientWidth, clientHeight, ratio2);
  }
  addEventListener('resize', fit);
  ctx.bus.on('picture', fit);
  fit();
  const sheet = makeJump(ctx);
  const option = options2.get('patience');
  const readiness = makeWarmUp({
    parts,
    live: awning.live,
    stream,
    props,
    shaders,
    files,
    beside,
    limit: option === null ? null : Number(option),
  });
  const meter = makeMeter(options2.get('prof') === '1' || options2.get('pace') === '1');
  const byKey = new Map(
    parts.map(({ system }) => [
      system,
      {
        start: system.name + '.start',
        step: system.name + '.step',
        frame: system.name + '.frame',
      },
    ]),
  );
  let L = 0;
  function fn() {
    meter.from();
    movers.index();
    meter.charge('movers');
    for (const making of awning.live) {
      if (making.step) {
        try {
          making.step(ctx);
        } catch (error) {
          awning.strike(making, 'step', error);
        }
        meter.charge(byKey.get(making).step);
      }
    }
    clock.now += STEP;
  }
  let re = 0;
  function fn2(e) {
    const t = clock.paused ? 0 : e * Math.min(1, Math.max(0.05, clock.rate));
    L = Math.min(L + t, STEP * MOST_STEPS);
    while (L > STEP - 1e-7) {
      fn();
      L -= STEP;
    }
    L = Math.max(0, L);
    clock.blend = L / STEP;
    meter.from();
    return t;
  }
  function fn3(e, t) {
    sheet.keep();
    try {
      e.frame(t, ctx);
    } catch (error) {
      awning.strike(e, 'frame', error);
    }
    meter.charge(byKey.get(e).frame);
  }
  let simulated = 0;
  function preview(e) {
    simulated += fn2(e);
  }
  function finishSteps(e) {
    const t = simulated + fn2(e);
    simulated = 0;
    return t;
  }
  function glance(e) {
    const t = finishSteps(e);
    re += t;
    for (const e of awning.live) {
      if (e.frame && e.eyes) {
        fn3(e, t);
      }
    }
    sheet.keep();
    camera.updateMatrixWorld();
  }
  function advance(e) {
    const t = finishSteps(e);
    const n = t + re;
    re = 0;
    for (const e of awning.live) {
      if (e.frame) {
        fn3(e, e.eyes ? t : n);
      }
    }
    sheet.keep();
    camera.updateMatrixWorld();
    sky.send(clock.now);
    stream.update(ctx.eye ?? camera.position, rider.velocity);
    meter.charge('stream');
    props.frame(ctx);
    meter.charge('props');
  }
  function draw(e = false) {
    renderer.info.reset();
    meter.from();
    A.draw(e);
    meter.charge('draw');
    clock.frame++;
  }
  const fn4 = () =>
    new Promise((resolve) => {
      requestAnimationFrame(() => resolve());
    });
  async function settle() {
    const e = u ? SETTLE_LIMIT * 5 : SETTLE_LIMIT;
    const now = performance.now() + e * 1000;
    for (let n = 0; n < 3;) {
      advance(0);
      doWork(40);
      n = readiness.whole() ? n + 1 : 0;
      if (performance.now() > now) {
        throw Error(`the view was not whole within ${e} s, still waiting for ${readiness.waiting().join(', ')}`);
      }
      await new Promise((resolve) => setTimeout(resolve, 15));
    }
  }
  async function fn5(e = options2.settle) {
    await settle();
    if (sheet.settle()) {
      await settle();
    }
    for (let t = Math.round(e * 60); t > 0; t--) {
      advance(1 / 60);
    }
    await settle();
    A.cut?.();
    for (let e = Number(options2.get('frames') ?? SHOT_FRAMES); e > 0; e--) {
      await hooks.step();
    }
  }
  let fe = false;
  let pe = false;
  const hooks = {
    ready: false,
    shown: false,
    ctx,
    waiting: readiness.waiting,
    move: sheet.move,
    settle,
    async step(e = 1 / 60) {
      await fn4();
      sheet.pace(e);
      advance(e);
      draw();
      doWork(8);
      await gpuDone(renderer);
    },
    simulate(e) {
      for (let t = Math.round(e * 60); t > 0; t--) {
        advance(1 / 60);
      }
    },
    async pose(e) {
      hooks.ready = false;
      readiness.afresh();
      const uRLSearchParams = new URLSearchParams(e.includes('=') ? e : 'shot=' + e);
      const uRLSearchParam = uRLSearchParams.get('tod');
      if (uRLSearchParam !== null) {
        sky.hour = +uRLSearchParam;
        bus.send('hour', +uRLSearchParam);
      }
      sheet.stand(await spotOf(uRLSearchParams.get('shot') ?? options2.shot ?? ''), true);
      const uRLSearchParam2 = uRLSearchParams.get('egg');
      const uRLSearchParam3 = uRLSearchParams.get('t');
      if (uRLSearchParam2) {
        window.__egg?.(uRLSearchParam2);
      }
      await fn5(uRLSearchParam3 === null ? undefined : +uRLSearchParam3);
      hooks.ready = true;
    },
    work: meter.read,
    stats: () => ({
      webgpu,
      tier: quality.tier,
      blocks: blocksOf(renderer),
      calls: renderer.info.render.drawCalls,
      triangles: renderer.info.render.triangles,
      geometries: renderer.info.memory.geometries,
      textures: renderer.info.memory.textures,
      ...shaders.stats(),
      systems: awning.live.map((e) => e.name),
      ...stream.stats(),
      ...props.stats(),
      ...meter.read(),
      frames: clock.frame,
      ...(options2.get('prof') === '1' && {
        compiled,
        slowCalls,
        press: {
          ...getCtx()?.press.line(),
          ...getCtx()?.press.done,
        },
        warming: shaders.line(),
        above: [...(fe ? [] : ['setting out']), ...readiness.above()],
      }),
    }),
  };
  window.__fw = hooks;
  const me = () => {
    removeEventListener('pointerdown', me);
    removeEventListener('keydown', me);
    bus.send('gesture', undefined);
  };
  addEventListener('pointerdown', me);
  addEventListener('keydown', me);
  const thing = options2.shot
    ? await spotOf(options2.shot)
    : n
      ? {
          ...n,
          pitch: 0,
          eye: EYE_HEIGHT,
          fov: 58,
        }
      : makeStart(ctx);
  if (beside && options2.tier === 'phone') {
    rememberRide(ctx);
  }
  if (f) {
    rider.state = 'riding';
  }
  rider.at.set(thing.x, world.groundY(thing.x, thing.z), thing.z);
  camera.position.copy(rider.at).y += thing.eye;
  stream.begin(thing.x, thing.z, aloft);
  async function fn6(e, t) {
    const byKey2 = new Map();
    const seen = new Set();
    for (const t of e) {
      const e = (t.after ?? []).map((e) => byKey2.get(e));
      byKey2.set(
        t.name,
        (async () => {
          try {
            await Promise.all(e);
            await readiness.start(t, () => {
              meter.from();
              const start = t.start(ctx);
              meter.charge(byKey.get(t).start);
              return start;
            });
            if (beside && promise.has(t.name)) {
              awning.admit(t);
            } else {
              seen.add(t);
            }
          } catch (error) {
            awning.drop(t, 'start', error);
          }
        })(),
      );
      if (beside) {
        await new Promise((resolve) => setTimeout(resolve));
      }
    }
    t?.();
    await Promise.all(byKey2.values());
    for (const t of e) {
      if (seen.has(t)) {
        awning.admit(t);
      }
    }
  }
  async function fn7() {
    if (aloft) {
      sheet.stand(thing, false);
    }
    await fn6(
      parts.filter((part) => !part.opening).map((part) => part.system),
      () => {
        fe = true;
      },
    );
    await bus.catchUp();
    pe = true;
    if (!aloft) {
      sheet.stand(thing, options2.shot !== null && !f && !u);
    }
  }
  cover.show('Setting up', 0.06);
  await fn6(parts.filter((part) => part.opening).map((part) => part.system));
  files.openingAsked();
  if (!awning.live.some((e) => e.name === 'light')) {
    doStart(scene);
  }
  if (beside) {
    fn7();
    return runLoop({
      renderer,
      ctx,
      hooks,
      cover,
      files,
      stream,
      shaders,
      readiness,
      meter,
      aloft,
      setOut: () => fe,
      complete: () => pe,
      advance,
      preview,
      glance,
      draw,
      fit,
    });
  }
  await fn7();
  await (u ? settle() : fn5());
  cover.lift(true);
  hooks.shown = true;
  bus.send('shown', undefined);
  bus.send('whole', undefined);
  hooks.ready = true;
}
function makeStart(ctx) {
  const station = startPlaces(data, ctx.world.stations, ctx.world)[0]?.station;
  const { x, z, yaw } = (station && laneGraphOf(ctx.world, station, ctx.sky.sunDir, () => true)) ??
    station ?? {
      x: 0,
      z: 0,
      yaw: 0,
    };
  return {
    x,
    z,
    yaw,
    pitch: 0,
    eye: EYE_HEIGHT,
    fov: 58,
  };
}
function doStart(scene) {
  const directionalLight = new DirectionalLight(16773596, 3);
  directionalLight.position.set(-60, 90, 70);
  scene.add(directionalLight, directionalLight.target, new HemisphereLight(12374768, 6971992, 1.4));
}
