// @ts-nocheck
import { loading } from './loading.ts';
import { makeWarmMeshes } from './warm-meshes.ts';
import { doSolidNames2 } from './solid-names.ts';
import { coreCount, isPhone } from './quality.ts';
import { getCtx } from './gpu-blocks.ts';

const compileNumber = 60;
const compileText = 'ride.shaders';
const pattern = /^((sky|far|water\.far|map|boats|post|phone|ambient\.(contact|occlusion))\b|spans\.wire$)/;
const pattern2 = /^(far (walls|roofs) seen|ambient\.contact)$/;
const pattern3 = /^(water|water\.fade|tricks\..*)$/;
const pattern4 =
  /^(furniture\.(lens|face|pane)|crowd\.dog|trees\.falling|clutter\.steam|clear\.fade|rooms|rooms\.glass|spans\.wire\.trace|green\.(grass|litter)|eggs\.alive)$/;
const pattern5 = /^(solid|glass|glow|sign|water)$/;
const pattern6 = /^(glass|water|leaf)$/;
const pattern7 =
  /^(furniture\.(lens|face|pane)|crowd\.dog|trees\.falling|clutter\.steam|rooms|rooms\.glass|spans\.wire\.trace|green\.(grass|litter)|eggs\.alive|bike\.smear|clear)(\.fade)?$/;
const pattern8 = /^(solid|glass|leaf|decal|trees)(\.fade)?$/;
const pattern9 = /^rider\./;
let beside = false;
let compileFlag = false;
let compileFlag2 = false;
let compileText2 = 'freely';
let now = 0;
let compileNumber2 = 0;
const compileNumber3 = 1;
const compileNumber4 = 1500;
const pattern10 = /^(water|clear)/;
const compileNumber5 = 45000;
const byKey = new WeakMap();
const compileNumber6 = 30;
let frame = 0;
const compileValue = isPhone() ? 30 : 4;
let nothing = () => {};
const compileNumber7 = 2;
const compileNumber8 = 3;
const compileNumber9 = 700;
let compileFlag3 = true;
let compileFlag4 = false;
let text = 'street';
let beside2 = false;
const pattern11 = /^props\.trees$/;
const compileText3 = 'cull.houses';
let whose = '';
export const compiled = [];
const compileNumber10 = 60000;
const compileNumber11 = 3;
const compileNumber12 = 30;
const compileNumber13 = 40;
const compileNumber14 = 1000;
function compileOf(object2, material) {
  const n = material?.name === 'ShadowMaterial';
  const name = (n ? object2?.material?.name : material?.name) ?? '';
  if (n && beside && !compileFlag2) {
    return name === 'solid' || pattern.test(name)
      ? 'walls'
      : !isPhone() && pattern7.test(name)
        ? 'later'
        : pattern9.test(name)
          ? 'rider'
          : 'street';
  }
  if (beside && !compileFlag2 && pattern2.test(object2?.name || name)) {
    return 'walls';
  }
  if (pattern.test(name) && !(n && compileFlag2)) {
    return 'opening';
  }
  if (n && !compileFlag2) {
    return 'street';
  }
  if (compileFlag2 || object2?.name.startsWith('whole.')) {
    return 'later';
  }
  if (beside && !isPhone()) {
    if (pattern7.test(name)) {
      return 'later';
    }
  } else if (beside) {
    const attributes = object2?.geometry?.attributes;
    if (
      pattern4.test(name) ||
      object2?.name === 'solid.whole' ||
      (attributes?.iRow0 && pattern5.test(name)) ||
      (attributes?.iAt && pattern6.test(name))
    ) {
      return 'later';
    }
  }
  return pattern3.test(name) || (object2?.parent?.name === 'props' && /^(clear|decal)/.test(name))
    ? 'later'
    : pattern8.test(name)
      ? 'walls'
      : pattern9.test(name)
        ? 'rider'
        : 'street';
}
function compileOf2(later, count) {
  if (!beside || (compileText2 === 'freely' && count < compileNumber3)) {
    return later.shift();
  }
  const now2 = performance.now();
  if (compileText2 !== 'singly' || count || now2 - now < compileNumber4 || !later.length) {
    return;
  }
  compileNumber2 ||= now2;
  const index = later.findIndex(
    ({ pipeline }) =>
      (byKey.get(pipeline) ?? -1 / 0) > frame - compileNumber6 &&
      (!pattern10.test(pipeline.fragmentProgram.name ?? '') || now2 - compileNumber2 > compileNumber5),
  );
  if (!(index < 0)) {
    now = now2;
    return later.splice(index, 1)[0];
  }
}
export function makeShaders(renderer, scene, beside3, aloft) {
  const beside4 = beside3 && isPhone() && !('device' in renderer.backend);
  beside2 = beside4 && aloft;
  beside = beside3 && aloft;
  if (beside4) {
    doCompile(renderer);
  }
  const seen = new Set();
  const seen2 = new Set();
  const seen3 = new Set();
  const seen4 = new Set();
  const seen5 = new Set();
  const byKey2 = new WeakMap();
  const renderer2 = renderer;
  const f = renderer2._pipelines;
  const backend = renderer2._nodes;
  f._releasePipeline = f._releaseProgram = () => {};
  const fn = backend._createNodeBuilderState.bind(backend);
  const fn2 = backend._createNodeBuilder.bind(backend);
  let now = 0;
  let _ = 0;
  let v = 0;
  backend._createNodeBuilder = (...e) => {
    now = performance.now();
    return fn2(...e);
  };
  backend._createNodeBuilderState = (e) => {
    const t = fn(e);
    _ += performance.now() - now;
    t.usedTimes++;
    return t;
  };
  const { _bindings: y } = renderer2;
  const fn3 = y._destroyBindings.bind(y);
  y._destroyBindings = (list) => {
    fn3(list.filter((e) => !e.bindings[0]?.groupNode?.shared));
  };
  const fn4 = y._createBindings.bind(y);
  y._createBindings = (e) => {
    for (const t of e) {
      for (const binding of t.bindings) {
        if (binding.textureNode?.value) {
          binding.texture = binding.textureNode.value;
        }
      }
    }
    fn4(e);
  };
  const fn5 = f.getForRender.bind(f);
  const list = [];
  const shadersLate = [];
  let T = false;
  const E = 'device' in renderer.backend;
  if (!beside3) {
    doSolidNames2();
  }
  if (beside3 && E) {
    const fn = f.getForCompute.bind(f);
    const backend = renderer.backend;
    const fn2 = backend.compute.bind(backend);
    f.getForCompute = (e, n, r = null) => {
      if (r || T) {
        return fn(e, n, r);
      }
      const i = [];
      const o = fn(e, n, i);
      for (const e of i) {
        seen.add(e);
        seen4.add(e);
        e.finally(() => {
          seen.delete(e);
          seen4.delete(e);
        });
      }
      return o;
    };
    backend.compute = (...e) => {
      if (backend.get(e[3]).pipeline) {
        fn2(...e);
      }
    };
  }
  if (beside3) {
    f.getForRender = (ctx, r = null) => {
      if (r && !T) {
        text = 'later';
        try {
          return fn5(ctx, r);
        } finally {
          text = 'street';
        }
      }
      if (
        r ||
        (ctx.scene !== scene && (T || !(ctx.scene.userData?.waits || ((E || beside4) && ctx.object?.userData.waits))))
      ) {
        return fn5(ctx, r);
      }
      list.length = 0;
      text = compileOf(ctx.object, ctx.material);
      whose = ctx.object?.name ?? '';
      const d = fn5(ctx, list);
      const seen6 =
        text === 'opening'
          ? seen4
          : text === 'later'
            ? seen5
            : text === 'walls'
              ? seen2
              : text === 'rider'
                ? seen3
                : null;
      text = 'street';
      if (beside4 && seen5.size && !ctx.object?.userData.sample) {
        byKey.set(d, (frame = renderer.info.frame));
      }
      for (const e of list) {
        const object2 = ctx.object;
        seen.add(e);
        byKey2.set(object2, (byKey2.get(object2) ?? 0) + 1);
        seen6?.add(e);
        const r = seen6 === seen4 || seen6 === seen2;
        const i = !r && seen6 !== seen5 && ctx.material?.name === 'ShadowMaterial';
        if (r) {
          loading.making++;
        } else if (i) {
          v++;
        }
        e.finally(() => {
          seen.delete(e);
          seen6?.delete(e);
          byKey2.set(object2, byKey2.get(object2) - 1);
          if (r) {
            loading.making--;
            loading.made++;
          } else if (i ? !--v : seen6 === seen5 && !seen5.size) {
            loading.made++;
          }
        });
        if (T) {
          shadersLate.push(ctx.material?.name || ctx.object?.name || 'unnamed');
        }
      }
      return d;
    };
  }
  let D = compileNumber;
  try {
    D = Number(localStorage.getItem(compileText)) || compileNumber;
  } catch {}
  const seen6 = new Set();
  // What the last frame had no time to build. The WebGL phones' cover counts these by itself.
  const held = () => (beside2 ? 0 : seen6.size);
  const k = renderer2._renderObjectDirect;
  let A = Infinity;
  const fn6 = (e) => backend.get(e).nodeBuilderState !== undefined || backend.nodeBuilderCache.has(e.initialCacheKey);
  if (beside3) {
    renderer2._handleObjectFunction = renderer2._renderObjectDirect = function (e, n, r, i, a, o, s, c) {
      if (r === scene && _ > A && !fn6(renderer2._objects.get(e, n, r, i, a, renderer2._currentRenderContext, s, c))) {
        seen6.add(e);
      } else {
        k.call(renderer2, e, n, r, i, a, o, s, c);
      }
    };
  }
  const shaders = makeWarmMeshes(
    scene,
    (e) => (byKey2.get(e) ?? 0) + +!!seen6.has(e),
    () => _,
    (object2) => compileOf(object2, object2.material),
    () => !beside || compileFlag,
  );
  return {
    reveal(e, nothingNew = false) {
      const reveal = shaders.reveal(e);
      seen6.clear();
      if (e === 'insight' || (beside3 && isPhone())) {
        A = nothingNew ? -1 : _ + compileValue;
      }
      return () => {
        A = Infinity;
        reveal();
      };
    },
    openingBusy: () => seen4.size + held() > 0,
    openingLeft: () => seen4.size + held(),
    whole() {
      compileFlag = true;
      nothing();
    },
    putOff(e) {
      compileText2 = e;
      if (e === 'not now' && beside2) {
        compileFlag2 = true;
      }
    },
    opened(e) {
      compileFlag4 = true;
      compileFlag3 = e;
      nothing();
    },
    busy: () => seen.size > seen5.size || shaders.busy(),
    later: () => seen5.size > 0 || shaders.later(),
    busyUpTo: (e) =>
      (e === 'walls' ? seen4.size + seen2.size : seen.size - seen5.size - seen3.size) > 0 || shaders.upTo(e),
    left: () => seen.size - seen5.size + shaders.left(),
    made: () => f.caches.size - seen.size,
    share: () => Math.min(1, (f.caches.size - seen.size) / Math.max(D, f.caches.size)),
    done() {
      T = true;
      loading.warming = false;
      try {
        localStorage.setItem(compileText, String(f.caches.size));
      } catch {}
    },
    line: shaders.line,
    stats: () => ({
      shaders: f.caches.size,
      compiling: seen.size,
      shaderText: Math.round(_),
      shadersLate,
    }),
  };
}
function makeCompile(label, promise, fn) {
  return new Promise((resolve, reject) => {
    const a = setTimeout(() => {
      console.warn('no answer for the shader ' + label + ', it is made at once');
      try {
        resolve(fn());
      } catch (error) {
        reject(error);
      }
    }, compileNumber10);
    promise.then(resolve, reject).finally(() => {
      clearTimeout(a);
    });
  });
}
function doCompile(renderer) {
  const backend = renderer.backend;
  const { gl, parallel } = backend;
  const fn = backend.createProgram.bind(backend);
  const fn2 = backend.createRenderPipeline.bind(backend);
  const fn3 = backend.createComputePipeline.bind(backend);
  if (!parallel) {
    return;
  }
  const seen = new Set();
  const walls = [];
  const shaders = {
    opening: [],
    walls,
    street: walls,
    rider: walls,
    later: [],
  };
  const voice = [];
  let d = false;
  let f = 120;
  let p = false;
  let m = 0;
  let now = 0;
  const fn4 = () => Math.max(voice[0].began, now);
  const fn5 = (e) => {
    if (seen.delete(e)) {
      fn(e);
    }
  };
  backend.createProgram = (level) => {
    if (d || level.stage === 'compute') {
      fn(level);
    } else {
      seen.add(level);
    }
  };
  backend.createComputePipeline = (...e) => {
    d = true;
    try {
      fn3(...e);
    } finally {
      d = false;
    }
  };
  backend.createRenderPipeline = (o, list) => {
    const { pipeline } = o;
    if (!list) {
      fn5(pipeline.vertexProgram);
      fn5(pipeline.fragmentProgram);
      fn2(o, null);
      return;
    }
    const shader = shaders[text];
    list.push(
      new Promise((resolve) => {
        shader.push({
          whose,
          o,
          pipeline,
          done: resolve,
          began: 0,
        });
      }),
    );
    fn6();
  };
  function fn6() {
    while (voice.length < compileNumber11) {
      const e =
        shaders.opening.shift() ??
        shaders.street.shift() ??
        (compileFlag4 && (!beside || compileFlag) ? compileOf2(shaders.later, voice.length) : undefined);
      if (!e) {
        break;
      }
      const { pipeline } = e;
      const program = gl.createProgram();
      fn5(pipeline.vertexProgram);
      fn5(pipeline.fragmentProgram);
      const shaderGPU = backend.get(pipeline.vertexProgram).shaderGPU;
      const shaderGPU2 = backend.get(pipeline.fragmentProgram).shaderGPU;
      gl.attachShader(program, shaderGPU2);
      gl.attachShader(program, shaderGPU);
      gl.linkProgram(program);
      gl.flush();
      backend.set(pipeline, {
        programGPU: program,
        fragmentShader: shaderGPU2,
        vertexShader: shaderGPU,
      });
      e.began = performance.now();
      voice.push(e);
    }
    if (!p && (voice.length || shaders.street.length || shaders.later.length)) {
      p = true;
      setTimeout(y, voice.length ? Math.max(compileNumber12, fn4() + f * 0.9 - performance.now()) : 200);
    }
  }
  function y() {
    p = false;
    const e = voice.length ? fn4() : 0;
    let i = 0;
    if (voice.length) {
      m++;
    }
    while (
      voice.length &&
      gl.getProgramParameter(backend.get(voice[0].pipeline).programGPU, parallel.COMPLETION_STATUS_KHR)
    ) {
      const block = voice.shift();
      backend._completeCompile(block.o, block.pipeline);
      i++;
      compiled.push([
        (block.pipeline.fragmentProgram.name ?? '') + ' ' + block.whose,
        Math.round(block.began),
        Math.round(block.began),
        Math.round(performance.now()),
      ]);
      block.done();
    }
    if (i) {
      now = performance.now();
      const t = (now - e) / i;
      f = m === 1 ? Math.max(compileNumber13, Math.min(t, f) * 0.8) : f + (t - f) * 0.5;
      m = 0;
    }
    fn6();
  }
}
export function doCompile2(device) {
  const fn = device.createRenderPipelineAsync.bind(device);
  const fn2 = device.createRenderPipeline.bind(device);
  const fn3 = device.createComputePipelineAsync.bind(device);
  const fn4 = (start) => makeCompile(start.label ?? '', fn(start), () => fn2(start));
  device.createComputePipelineAsync = (start) =>
    makeCompile(start.label ?? '', fn3(start), () => device.createComputePipeline(start));
  const a = coreCount();
  const o = a > 4 ? a - 1 : 2;
  const voice = [];
  const voice2 = [];
  const voice3 = [];
  const voice4 = [];
  const voice5 = [];
  let f = 0;
  let now = Infinity;
  let m = true;
  Promise.race([globalThis.__cover?.letters, new Promise((resolve) => setTimeout(resolve, compileNumber14))]).then(
    () => {
      m = false;
      fn6();
    },
  );
  function fn5() {
    if (!m) {
      if (voice.length) {
        return f < o + compileNumber7 ? voice.shift() : undefined;
      }
      if (!beside || compileFlag4 || performance.now() - now > compileNumber9) {
        return voice2.length + voice3.length + voice4.length
          ? f < Math.max(1, o - (compileFlag3 && getCtx()?.press.left() ? (voice2.length ? compileNumber7 : 3) : 0))
            ? (voice2.shift() ?? voice3.shift() ?? voice4.shift())
            : undefined
          : compileFlag4 && (!beside || compileFlag) && f < (compileText2 === 'singly' ? 1 : compileNumber8)
            ? voice5.shift()
            : undefined;
      }
    }
  }
  const fn6 = () => {
    for (let fn = fn5(); fn; fn = fn5()) {
      fn();
    }
  };
  nothing = fn6;
  device.createRenderPipelineAsync = (e) => {
    const start = {
      ...e,
      multisample: {
        ...e.multisample,
      },
    };
    const now2 = performance.now();
    const whose2 = start.label === compileText3 ? compileText3 : whose;
    if (text === 'opening') {
      now = now2;
    }
    return new Promise((resolve, reject) => {
      const voice6 =
        text === 'opening'
          ? voice
          : text === 'walls' || whose2 === compileText3
            ? voice2
            : text === 'rider'
              ? voice4
              : text === 'later'
                ? voice5
                : voice3;
      const p = () => {
        f++;
        const now = performance.now();
        fn4(start)
          .then(resolve, reject)
          .finally(() => {
            f--;
            compiled.push([
              (start.label ?? '').replace('renderPipeline_', '') + ' ' + whose2,
              Math.round(now2),
              Math.round(now),
              Math.round(performance.now()),
            ]);
            fn6();
          });
      };
      if (pattern11.test(whose2) || whose2 === compileText3) {
        voice6.unshift(p);
      } else {
        voice6.push(p);
      }
      fn6();
    });
  };
}
