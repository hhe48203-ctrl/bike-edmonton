// @ts-nocheck
import { edmonton } from '../cities/edmonton.ts';
import { shaders } from '../ride/controls.ts';
import { controlNamesOf, controlNamesTable } from './control-names.ts';
import { pace } from '../core/pace.ts';
import { phoneCalm, phonePicture, setPhoneCalm, setPhonePicture } from '../core/phone-picture.ts';
import { describeSetup } from './quality.ts';
import { tiltOf, tiltOf3, tiltTable } from './tilt.ts';
import '../core/preload.ts';
import { makeButton, makeElement, store, stored } from './elements.ts';

const settingsList = [
  ['low', 'Low'],
  ['standard', 'Standard'],
  ['high', 'High'],
  ['film', 'Film'],
];
const settingsList2 = [
  [5, 'Night'],
  [6.4, 'First light'],
  [8, 'Sunrise'],
  [11.5, 'Morning'],
  [13, 'Midday'],
  [15, 'Afternoon'],
  [16.2, 'Late sun'],
  [17.2, 'Dusk'],
  [24.1, 'Night'],
];
const textContentOf = (e) => {
  const t = Math.round((e % 24) * 60);
  const n = Math.floor(t / 60);
  const padStart = String(t % 60).padStart(2, '0');
  return (n % 12 || 12) + '∶' + padStart + (n < 12 ? ' am' : ' pm');
};
export function settingsOf(ctx, t) {
  const div = makeElement('nav', '');
  const div2 = makeElement('section', 'leaf');
  const element = makeElement('div', 'pause', div, div2);
  element.setAttribute('role', 'dialog');
  element.setAttribute('aria-label', 'Paused');
  let busy = false;
  let o = '';
  let s = false;
  let c = 0;
  let now = 0;
  let on = stored('silent', false);
  if (on) {
    ctx.bus.send('mute', true);
  }
  function fn(e, list, fn, fn2) {
    const i = makeElement('div', 'picks');
    const a = list.map(([e, t]) => {
      const instancedBufferGeometry = makeButton(
        '',
        () => {
          fn2(e);
          fn3();
        },
        t,
      );
      instancedBufferGeometry.setAttribute('role', 'radio');
      i.append(instancedBufferGeometry);
      return [e, instancedBufferGeometry];
    });
    const fn3 = () => {
      for (const [e, instancedBufferGeometry] of a) {
        instancedBufferGeometry.setAttribute('aria-checked', String(e === fn()));
      }
    };
    i.setAttribute('role', 'radiogroup');
    i.setAttribute('aria-label', e);
    fn3();
    return makeElement('div', 'row', makeElement('span', '', e), i);
  }
  const f = [
    [true, 'On'],
    [false, 'Off'],
  ];
  function Settings() {
    const n = makeElement('input', '');
    const r = makeElement('output', '');
    const i = makeElement('p', '');
    const a = makeElement('label', '', 'Time of day');
    Object.assign(n, {
      type: 'range',
      min: '0',
      max: '23.75',
      step: '0.25',
      value: String(ctx.sky.hour),
      id: 'hour',
    });
    a.htmlFor = 'hour';
    const fn3 = () => {
      const e = Number(n.value);
      r.textContent = textContentOf(e);
      i.textContent = settingsList2.find(([t]) => e < t)[1];
    };
    n.addEventListener('input', () => {
      ctx.sky.hour = Number(n.value);
      ctx.bus.send('hour', ctx.sky.hour);
      fn3();
    });
    fn3();
    let tier = ctx.quality.tier;
    const div = makeElement('p', '');
    const p = fn(
      'Picture',
      settingsList,
      () => tier,
      (on) => {
        tier = on;
        div.replaceChildren();
        if (on === ctx.quality.tier) {
          div.append(m);
          return;
        }
        div.append(
          makeButton(
            'go',
            () => {
              store('quality', on);
              const uRLSearchParams = new URLSearchParams(location.search);
              uRLSearchParams.set('q', on);
              location.search = uRLSearchParams.toString();
            },
            'Load again with this',
          ),
        );
      },
    );
    const m = ctx.quality.m3
      ? 'Film M3 · Reduced crowds, traffic and render distance.'
      : 'Lower runs smoother, Film is for strong graphics cards.';
    div.append(m);
    p.append(div);
    const list = [
      fn(
        'Sound',
        f,
        () => !on,
        (t) => {
          on = !t;
          store('silent', on);
          ctx.bus.send('mute', on);
        },
      ),
      makeElement('div', 'row', a, makeElement('div', 'hours', n, r), i),
      fn(
        'View',
        [
          ['bars', 'Handlebars'],
          ['chase', 'From behind'],
        ],
        () => ctx.rider.view,
        (view) => {
          ctx.rider.view = view;
          ctx.bus.send('view', view);
        },
      ),
      ...(ctx.quality.tier === 'phone'
        ? [
            fn(
              'Picture',
              [
                ['light', 'Smooth'],
                ['balanced', 'Balanced'],
                ['sharp', 'Sharp'],
              ],
              phonePicture,
              (name) => {
                setPhonePicture(name);
                ctx.bus.send('picture', name);
              },
            ),
            fn('Save battery', f, phoneCalm, (calm) => {
              setPhoneCalm(calm);
              pace.rests(calm);
            }),
          ]
        : [p]),
      fn(
        'Street and map',
        f,
        () => !t.bare,
        (e) => t.hideAll(!e),
      ),
    ];
    if (ctx.rider.using === 'touch' && tiltOf()) {
      list.splice(
        3,
        0,
        fn(
          'Tilt to steer',
          f,
          () => tiltTable.on,
          (on) => {
            tiltTable.on = on;
            tiltOf3(on).then((t) => {
              if (t !== on && o === 'Settings') {
                fn2('Settings', true);
              }
            });
          },
        ),
      );
    }
    if (document.fullscreenEnabled) {
      list.push(
        fn(
          'Full screen',
          f,
          () => document.fullscreenElement !== null,
          (e) => {
            (e ? document.documentElement.requestFullscreen() : document.exitFullscreen()).catch(() => {});
          },
        ),
      );
    }
    list.push(
      makeElement('div', 'row', makeElement('span', '', 'Runs on'), makeElement('p', 'runs', describeSetup(ctx))),
    );
    return list;
  }
  function Controls() {
    const list = controlNamesOf(ctx.rider.using);
    const n = makeElement('dl', 'deeds');
    for (const key of Object.keys(controlNamesTable)) {
      const list2 = list[key];
      if (list2) {
        n.append(
          makeElement('dt', '', ...list2.map((e) => makeElement('span', 'key', e))),
          makeElement('dd', '', controlNamesTable[key]),
        );
      }
    }
    return [n];
  }
  function Neighbourhoods() {
    const { city } = ctx.world.data;
    const size = new Set(Array.from(city.t.hoods.name, (_) => city.strings[_])).size;
    const count = stored('places', []).length;
    const count2 = stored('docks', []).length;
    return [
      makeElement(
        'p',
        '',
        `${count} of ${size} neighbourhoods ridden` +
          (ctx.world.stations.length ? `, ${count2} of ${ctx.world.stations.length} docks used` : ''),
      ),
    ];
  }
  const list = {
    Neighbourhoods,
    Settings,
    Controls,
  };
  function fn2(e, t) {
    o = e;
    s = t;
    element.classList.toggle('in', t);
    for (const element of div.querySelectorAll('button')) {
      element.classList.toggle('at', element.dataset.leaf === e);
    }
    div2.replaceChildren();
    const fn = list[e];
    if (fn) {
      div2.append(
        makeButton(
          'back',
          () => {
            fn2('', false);
            fn6(div);
          },
          '← Back',
        ),
        makeElement('h2', '', e),
        ...fn(),
      );
      div2.scrollTop = 0;
    }
  }
  async function fn3() {
    const { openCredits } = await import('./credits.ts');
    element.style.visibility = 'hidden';
    shaders.busy = true;
    openCredits(ctx.ui, () => {
      element.style.visibility = '';
    });
  }
  function fn4() {
    const fn = (e, close, n = '', leaf = '') => {
      const i = makeButton('', close, e, n ? makeElement('small', '', n) : null);
      if (leaf) {
        i.dataset.leaf = leaf;
      }
      return i;
    };
    div.replaceChildren(
      fn('Ride on', extra.hide),
      fn('City map', () => {
        extra.hide();
        ctx.bus.send('map.open', undefined);
      }),
      fn('Photo', () => {
        extra.hide();
        t.photo();
      }),
      fn('Neighbourhoods', () => fn2('Neighbourhoods', true), '', 'Neighbourhoods'),
      fn('Settings', () => fn2('Settings', true), '', 'Settings'),
      fn('Controls', () => fn2('Controls', true), '', 'Controls'),
      fn('Credits', () => {
        fn3();
      }),
      makeElement('footer', '', edmonton.credit),
    );
  }
  const fn5 = (e) => [...e.querySelectorAll('button, input')].filter((e) => e.offsetParent !== null);
  const fn6 = (t) => {
    if (ctx.rider.using !== 'touch') {
      fn5(t)[0]?.focus({
        preventScroll: true,
      });
    }
  };
  function fn7(e) {
    const list = fn5(s ? div2 : div);
    if (s && list.length < 2) {
      return div2.scrollBy({
        top: e * 130,
        behavior: 'smooth',
      });
    }
    const index = list.indexOf(document.activeElement);
    const button = list[index < 0 ? 0 : (index + e + list.length) % list.length];
    button?.focus();
    button?.scrollIntoView({
      block: 'nearest',
    });
  }
  function fn8(e) {
    const activeElement = document.activeElement;
    if (activeElement instanceof HTMLInputElement) {
      if (e > 0) {
        activeElement.stepUp(2);
      } else {
        activeElement.stepDown(2);
      }
      activeElement.dispatchEvent(new Event('input'));
    } else {
      if (activeElement?.closest('.picks')) {
        const nextElementSibling = e > 0 ? activeElement.nextElementSibling : activeElement.previousElementSibling;
        if (nextElementSibling) {
          return nextElementSibling.focus();
        }
      }
      if (e > 0 && !s && o) {
        s = true;
        element.classList.add('in');
        fn6(div2);
      } else if (e < 0 && s) {
        fn9();
      }
    }
  }
  function fn9() {
    if (!s) {
      return extra.hide();
    }
    s = false;
    element.classList.remove('in');
    (div.querySelector('.at') ?? fn5(div)[0])?.focus();
  }
  element.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      fn7(event.key === 'ArrowDown' ? 1 : -1);
    } else if (!(
      (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') ||
      event.target instanceof HTMLInputElement
    )) {
      event.preventDefault();
      fn8(event.key === 'ArrowRight' ? 1 : -1);
    }
  });
  element.addEventListener('click', (event) => {
    if (event.target === element) {
      extra.hide();
    }
  });
  const extra = {
    box: element,
    get open() {
      return busy;
    },
    show(t = '') {
      if (!busy) {
        busy = shaders.busy = true;
        ctx.clock.paused = true;
        element.style.visibility = '';
        fn4();
        fn2(t, t !== '');
        element.classList.add('open');
        fn6(div);
      }
    },
    hide() {
      if (busy) {
        busy = shaders.busy = false;
        ctx.clock.paused = false;
        element.classList.remove('open', 'in');
        document.activeElement?.blur();
      }
    },
    pad() {
      const gamepad = navigator.getGamepads().find((gamepad) => gamepad?.connected && gamepad.mapping === 'standard');
      if (!gamepad) {
        return;
      }
      const fn = (t) => gamepad.buttons[t]?.pressed === true;
      const ax = gamepad.axes[1] ?? 0;
      const ax2 = gamepad.axes[0] ?? 0;
      const i =
        +!!fn(0) |
        (fn(1) ? 2 : 0) |
        (fn(12) || ax < -0.6 ? 4 : 0) |
        (fn(13) || ax > 0.6 ? 8 : 0) |
        (fn(14) || ax2 < -0.6 ? 16 : 0) |
        (fn(15) || ax2 > 0.6 ? 32 : 0);
      const now2 = performance.now();
      const o = i & ~c;
      const s = !!(i & 60) && i === c && now2 > now;
      if (o) {
        now = now2 + 420;
      } else if (s) {
        now = now2 + 120;
      }
      c = i;
      const u = o || (s ? i & 60 : 0);
      if (u & 1) {
        document.activeElement?.click();
      } else if (u & 2) {
        fn9();
      } else if (u & 4) {
        fn7(-1);
      } else if (u & 8) {
        fn7(1);
      } else if (u & 16) {
        fn8(-1);
      } else if (u & 32) {
        fn8(1);
      }
    },
  };
  return extra;
}
