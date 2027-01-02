import assert from 'node:assert/strict';
import test from 'node:test';

function makeClassList() {
  const set = new Set();
  return {
    add: (...names) => names.forEach((n) => set.add(n)),
    remove: (...names) => names.forEach((n) => set.delete(n)),
    contains: (name) => set.has(name),
    toggle: (name, force) => {
      if (force === undefined) {
        if (set.has(name)) set.delete(name);
        else set.add(name);
      } else if (force) set.add(name);
      else set.delete(name);
      return set.has(name);
    },
  };
}

function makeFakeElement(tag, hooks) {
  const el = {
    tagName: tag.toUpperCase(),
    className: '',
    classList: makeClassList(),
    hidden: false,
    textContent: '',
    children: [],
    attrs: {},
    listeners: {},
    offsetWidth: 0,
    setAttribute(k, v) {
      this.attrs[k] = v;
    },
    getAttribute(k) {
      return this.attrs[k] ?? null;
    },
    append(...nodes) {
      this.children.push(...nodes);
    },
    replaceChildren(...nodes) {
      this.children = nodes.filter((n) => n !== null && n !== undefined);
    },
    addEventListener(type, fn) {
      (this.listeners[type] ??= []).push(fn);
    },
    blur() {},
    click() {
      if (this.tagName === 'A') hooks.downloads.push(this.download);
    },
    getContext() {
      return { drawImage() {} };
    },
    toBlob(cb, type) {
      hooks.toBlobCalls.push(type);
      if (hooks.completions) return hooks.completions.push(cb);
      const blob = hooks.blobResults.shift() ?? null;
      cb(blob);
    },
  };
  return el;
}

function setupEnv(t, { blobResults, shareImpl, using = 'keys' }) {
  const hooks = {
    downloads: [],
    toBlobCalls: [],
    blobResults: [...blobResults],
    windowListeners: {},
  };
  const saved = {
    document: Object.getOwnPropertyDescriptor(globalThis, 'document'),
    window: Object.getOwnPropertyDescriptor(globalThis, 'window'),
    navigator: Object.getOwnPropertyDescriptor(globalThis, 'navigator'),
    requestAnimationFrame: Object.getOwnPropertyDescriptor(globalThis, 'requestAnimationFrame'),
    URL: Object.getOwnPropertyDescriptor(globalThis, 'URL'),
    localStorage: Object.getOwnPropertyDescriptor(globalThis, 'localStorage'),
    setTimeout: Object.getOwnPropertyDescriptor(globalThis, 'setTimeout'),
  };

  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: () => null, setItem() {} },
  });
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: { createElement: (tag) => makeFakeElement(tag, hooks) },
  });
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: {
      addEventListener(type, fn) {
        (hooks.windowListeners[type] ??= []).push(fn);
      },
    },
  });
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: {
      canShare: shareImpl ? () => true : undefined,
      share: shareImpl,
    },
  });
  Object.defineProperty(globalThis, 'requestAnimationFrame', {
    configurable: true,
    value: (fn) => (hooks.frames ? hooks.frames.push(fn) : fn()),
  });
  Object.defineProperty(globalThis, 'URL', {
    configurable: true,
    value: { createObjectURL: () => 'blob:test', revokeObjectURL() {} },
  });
  Object.defineProperty(globalThis, 'setTimeout', {
    configurable: true,
    value: () => 0,
  });

  t.after(() => {
    for (const [k, desc] of Object.entries(saved)) {
      if (desc) Object.defineProperty(globalThis, k, desc);
      else delete globalThis[k];
    }
  });

  const ctx = {
    clock: { paused: false },
    rider: { using },
    picture: { draw() {} },
    renderer: { domElement: { width: 10, height: 10 } },
  };
  return { hooks, ctx };
}

function findAlert(node) {
  if (!node || typeof node !== 'object') return null;
  if (node.getAttribute?.('role') === 'alert') return node;
  for (const child of node.children ?? []) {
    const found = findAlert(child);
    if (found) return found;
  }
  return null;
}

test('failed PNG capture keeps Photo mode open, shows accessible retry message, and clears on retry success', async (t) => {
  const { hooks, ctx } = setupEnv(t, {
    blobResults: [null, new Blob(['png'], { type: 'image/png' })],
  });
  const { shaders } = await import('../src/ride/controls.ts');
  const { pageOf } = await import('../src/ui/page.ts');
  shaders.photo = false;

  const page = pageOf(ctx, () => 'Whyte Ave');
  page.open();
  const alert = findAlert(page.box);
  const flash = page.box.children.find((c) => c.className === 'flash');
  assert.ok(alert);
  assert.equal(alert.hidden, true);

  // First attempt fails (toBlob returns null)
  page.save();
  assert.equal(shaders.photo, true);
  assert.equal(page.box.hidden, false);
  assert.equal(alert.hidden, false);
  assert.match(alert.textContent, /try again/i);
  assert.equal(flash.classList.contains('go-off'), false);
  assert.equal(hooks.downloads.length, 0);

  // Message remains visible after idle timeout
  page.update(10);
  const soft = page.box.children[0].children[0];
  assert.equal(soft.classList.contains('on'), true);

  // Second attempt succeeds without reopening Photo mode
  page.save();
  assert.equal(alert.hidden, true);
  assert.equal(alert.textContent, '');
  assert.equal(flash.classList.contains('go-off'), true);
  assert.equal(hooks.downloads.length, 1);

  page.close();
});

test('closing Photo mode clears capture error message', async (t) => {
  const { ctx } = setupEnv(t, { blobResults: [null] });
  const { shaders } = await import('../src/ride/controls.ts');
  const { pageOf } = await import('../src/ui/page.ts');
  shaders.photo = false;

  const page = pageOf(ctx, () => 'High Level');
  page.open();
  const alert = findAlert(page.box);
  page.save();
  assert.equal(alert.hidden, false);

  page.close();
  assert.equal(shaders.photo, false);
  assert.equal(alert.hidden, true);
  assert.equal(alert.textContent, '');
});

test('cancelled share stays cancelled and other share errors fall back to download', async (t) => {
  const abortErr = Object.assign(new Error('cancelled'), { name: 'AbortError' });
  const { hooks: cancelHooks, ctx: cancelCtx } = setupEnv(t, {
    blobResults: [new Blob(['png'], { type: 'image/png' })],
    using: 'touch',
    shareImpl: () => Promise.reject(abortErr),
  });
  const { shaders } = await import('../src/ride/controls.ts');
  const { pageOf } = await import('../src/ui/page.ts');
  shaders.photo = false;

  const cancelPage = pageOf(cancelCtx, () => 'Cancel');
  cancelPage.open();
  cancelPage.save();
  await new Promise((r) => setImmediate(r));
  assert.equal(cancelHooks.downloads.length, 0);
  cancelPage.close();

  const { hooks: errHooks, ctx: errCtx } = setupEnv(t, {
    blobResults: [new Blob(['png'], { type: 'image/png' })],
    using: 'touch',
    shareImpl: () => Promise.reject(new Error('share failed')),
  });
  const errPage = pageOf(errCtx, () => 'Fallback');
  errPage.open();
  errPage.save();
  await new Promise((r) => setImmediate(r));
  assert.equal(errHooks.downloads.length, 1);
  errPage.close();
});

test('a delayed PNG failure cannot affect a reopened photo or unlock its pending save', async (t) => {
  const { hooks, ctx } = setupEnv(t, { blobResults: [] });
  const completions = (hooks.completions = []);
  const { shaders } = await import('../src/ride/controls.ts');
  const { pageOf } = await import('../src/ui/page.ts');
  shaders.photo = false;
  const page = pageOf(ctx, () => 'Whyte Ave');
  page.open();
  t.after(() => page.close());
  page.save();
  page.close();
  page.open();
  page.save();
  completions[0](null);
  const alert = findAlert(page.box);
  assert.equal(alert.hidden, true);
  assert.equal(alert.textContent, '');
  assert.equal(completions.length, 2, 'the new photo can be saved immediately');
  page.save();
  assert.equal(completions.length, 2, 'the current save is still pending');

  completions[1](null);
  assert.equal(alert.hidden, false);
  page.save();
  completions[2](new Blob(['png'], { type: 'image/png' }));
  assert.equal(alert.hidden, true);
  assert.equal(hooks.downloads.length, 1);
});

test('an old PNG cannot clear a new error, flash or download after reopening', async (t) => {
  const { hooks, ctx } = setupEnv(t, { blobResults: [] });
  const completions = (hooks.completions = []);
  const { shaders } = await import('../src/ride/controls.ts');
  const { pageOf } = await import('../src/ui/page.ts');
  shaders.photo = false;
  const page = pageOf(ctx, () => 'High Level');
  page.open();
  t.after(() => page.close());
  page.save();
  page.close();
  page.open();
  page.save();
  assert.equal(completions.length, 2);
  completions[1](null);
  completions[0](new Blob(['png'], { type: 'image/png' }));

  const alert = findAlert(page.box);
  assert.equal(alert.hidden, false);
  assert.match(alert.textContent, /try again/i);
  assert.equal(hooks.downloads.length, 0);
  const flash = page.box.children.find((c) => c.className === 'flash');
  assert.equal(flash.classList.contains('go-off'), false);
});

test('closing before the capture frame prevents drawing the next photo', async (t) => {
  const { hooks, ctx } = setupEnv(t, { blobResults: [null] });
  const frames = (hooks.frames = []);
  const draw = t.mock.method(ctx.picture, 'draw');
  const { shaders } = await import('../src/ride/controls.ts');
  const { pageOf } = await import('../src/ui/page.ts');
  shaders.photo = false;
  const page = pageOf(ctx, () => 'Walterdale');
  page.open();
  t.after(() => page.close());
  page.save();
  page.close();
  page.open();
  page.save();

  frames[0]();
  assert.equal(draw.mock.callCount(), 0);
  assert.equal(hooks.toBlobCalls.length, 0);
  frames[1]();
  assert.equal(draw.mock.callCount(), 1);
  assert.equal(findAlert(page.box).hidden, false);
});
