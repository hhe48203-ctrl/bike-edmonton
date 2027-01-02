// @ts-nocheck
import { Vector3 } from 'three/webgpu';
import { openCredits } from '../ui/credits.ts';
import { startLink } from '../places/start-places.ts';

const textContent = `
.map{position:absolute;inset:0;overflow:hidden;color:#f6f3ec;font:500 13px/1.3 Figtree,system-ui,sans-serif;user-select:none;-webkit-user-select:none;transition:opacity .45s ease-out}
.map[data-up="0"]{opacity:0;visibility:hidden;transition:opacity .35s ease-out,visibility 0s .35s}
.map[hidden]{display:none}
.map *{box-sizing:border-box}
.map-city{position:absolute;inset:0;cursor:pointer;pointer-events:auto;touch-action:none}
.map-city.held{cursor:grabbing}
.map[data-up="0"] .map-city,.map[data-up="0"] button{pointer-events:none}
.map canvas{position:absolute;inset:0;width:100%;height:100%}
.map-start{position:absolute;left:0;top:0;width:0;height:0}
.map-start[hidden]{display:none}
.map-start i{position:absolute;left:0;bottom:0;width:1px;background:linear-gradient(#fffc,#fff5);transform-origin:bottom}
.map-start i::after{content:'';position:absolute;left:-2px;bottom:-2px;width:5px;height:5px;border-radius:50%;background:#fff;box-shadow:0 0 0 1px #0005}
.map-start button{position:absolute;left:0;top:0;padding:3px 8px 4px;border:0;border-radius:3px;background:#0f1318a8;color:inherit;font:inherit;letter-spacing:.01em;white-space:nowrap;cursor:pointer;pointer-events:auto;touch-action:none;transition:background .18s,color .18s}
.map-start button:hover,.map-start button:focus-visible,.map-start.near button{background:#f6f3ec;color:#12161c;outline:0}
.map-dock{position:absolute;left:0;top:0;pointer-events:none;white-space:nowrap}
.map-dock[hidden]{display:none}
.map-dock u{position:absolute;left:-6px;top:-6px;width:12px;height:12px;border:2px solid #fff;border-radius:50%;box-shadow:0 0 5px #0009}
.map-dock span{position:absolute;left:13px;top:-15px;padding:4px 9px 5px;border-radius:3px;background:#f6f3ec;color:#12161c}
.map-dock.left span{left:auto;right:13px}
.map-dock small{display:block;font-size:11px;font-weight:400;opacity:.7}
.map-head{position:absolute;left:clamp(20px,6vw,72px);bottom:clamp(28px,8vh,80px);max-width:min(78vw,460px);pointer-events:none;color:#f6f3ec;text-shadow:0 1px 18px #0008,0 0 2px #0006;font:500 15px/1.45 Figtree,system-ui,sans-serif}
.map::before{content:'';position:absolute;left:0;right:0;bottom:0;height:34%;background:linear-gradient(transparent,#0a0d1259);pointer-events:none}
.map-head p{margin:0}
.map-note{color:#fff;position:absolute;right:10px;bottom:6px;padding:4px;border:0;background:none;font:500 11px/1.3 Figtree,system-ui,sans-serif;opacity:0;visibility:hidden;transition:opacity .5s,visibility 0s .5s;text-shadow:0 0 3px #000a;pointer-events:auto;cursor:pointer}
.map-note.on{opacity:.8;visibility:visible;transition:opacity .5s}
.map-note.on:hover,.map-note.on:focus-visible{opacity:1;text-decoration:underline;outline:0}
.map-back{position:absolute;display:none;left:calc(14px + env(safe-area-inset-left));top:calc(12px + env(safe-area-inset-top));padding:11px 18px;border:0;border-radius:24px;background:#0f1318c4;color:inherit;font:500 15px/1.3 Figtree,system-ui,sans-serif;pointer-events:auto}
@media (pointer:coarse){.map-back{display:block}.map-start button::before{content:'';position:absolute;inset:-9px -5px}.map-head{left:calc(20px + env(safe-area-inset-left));bottom:calc(44px + env(safe-area-inset-bottom))}.map-note{padding:10px;bottom:env(safe-area-inset-bottom)}}
@media (max-width:640px){.map{font-size:13px}.map-start button{padding:3px 7px 4px}.map-note{right:auto;left:20px;bottom:12px}}
@media (max-width:640px) and (pointer:coarse){.map-note{left:calc(10px + env(safe-area-inset-left));bottom:calc(6px + env(safe-area-inset-bottom))}}
.map.choosing .map-back,.map.choosing .map-head{display:none}
.map.choosing::before{height:48%;background:linear-gradient(transparent,#0a192ab8)}
.map.choosing .map-start button{padding:5px 10px;border-radius:20px;background:#142e39e8;box-shadow:0 1px 5px #0003}
.map.choosing .map-start button:is(:hover,:focus-visible){background:#ffdc86;color:#142e39}
.map-landing{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(38px + env(safe-area-inset-bottom));width:min(424px,92vw);text-align:center;pointer-events:auto}
.map-landing h2{font:700 clamp(22px,4.4vmin,32px)/1.15 Figtree,system-ui,sans-serif;letter-spacing:-.035em;margin:0;text-shadow:0 2px 10px #102229ac}
.map-landing p{margin:5px 0 14px;text-shadow:0 1px 4px #000;font-size:14px}
.map-landing form{display:flex;align-items:stretch;gap:6px;padding:6px;background:#102632f5;border-radius:30px;box-shadow:0 5px 24px #081e3040}
.map-landing select,.map-landing button{font:600 16px/1.2 Figtree,system-ui,sans-serif;border:none;color:inherit;cursor:pointer;border-radius:30px}
.map-landing select{min-width:0;flex:1;background:#122936;padding:0 10px;color-scheme:dark}
.map-landing form button{padding:0 19px;height:44px;color:#142c34;background:#ffda80}
.map-landing form button:hover{background:#ffe9ad}
.map-share{position:relative;width:max-content;max-width:100%;margin:4px auto 0}
.map-share button{height:44px;padding:0 12px;background:none;font-size:14px;text-decoration:underline;text-underline-offset:3px;text-shadow:0 1px 4px #000}
.map-share button:hover{color:#ffe9ad}
.map-landing .map-share p{display:block;position:absolute;left:100%;top:0;margin:0 0 0 6px;line-height:44px}
.map-landing .map-share.failed p{position:static;line-height:1.4}
.map-share input{display:none;width:400px;max-width:100%;height:44px;margin-top:6px;padding:0 12px;border:0;border-radius:8px;background:#102632f5;color:inherit;font:500 16px/1.2 Figtree,system-ui,sans-serif;user-select:text;-webkit-user-select:text}
.map-share.failed input{display:block}
.map-landing :focus-visible{outline:2px solid white;outline-offset:1px}
@media(max-height:480px){.map-landing{bottom:calc(10px + env(safe-area-inset-bottom));width:min(390px,76vw)}.map-landing p{display:none}.map-landing h2{font-size:18px;margin-bottom:6px}.map.choosing~.map-note{bottom:auto;top:6px;left:10px;right:auto}}
`;
const cityMapNumber = 7;
const cityMapNumber2 = 27;
const cityMapNumber3 = 8;
const cityMapNumber4 = 16;
const cityMapList = [0.5, 0, 1];
const cityMapNumber5 = 12;
export class CityMap {
  ui;
  hands;
  root;
  city;
  names;
  dots;
  dock;
  dockName;
  dockPlace;
  words;
  note;
  back;
  flags;
  at = new Vector3();
  fingers = new Map();
  from = null;
  dotted = false;
  fingered = matchMedia('(pointer:coarse)').matches;
  top = 8;
  constructor(ui, list, hands, textContent2) {
    this.ui = ui;
    this.hands = hands;
    rootOf('style', '', document.head, textContent);
    this.root = rootOf('div', 'map', ui);
    this.root.dataset.up = '0';
    this.city = rootOf('div', 'map-city', this.root);
    this.dots = rootOf('canvas', '', this.root);
    this.dots.style.pointerEvents = 'none';
    const root = (this.names = rootOf('div', '', this.root));
    root.setAttribute('role', 'group');
    root.setAttribute('aria-label', 'Places to start from');
    this.flags = list.map((start) => {
      const box = Object.assign(rootOf('div', 'map-start', root), {
        hidden: true,
      });
      const root2 = rootOf('i', '', box);
      const button = rootOf('button', '', box, start.label);
      button.type = 'button';
      button.title = start.station.name;
      button.onclick = () => {
        button.blur();
        hands.start(start);
      };
      return {
        start,
        box,
        line: root2,
        button,
        wide: 0,
        x: 0,
        y: 0,
        lift: 0,
        shift: 0,
        row: 0,
        seat: 0,
        seen: false,
        clear: true,
      };
    });
    this.dock = rootOf('div', 'map-dock', this.root);
    this.dock.hidden = true;
    rootOf('u', '', this.dock);
    const root2 = rootOf('span', '', this.dock);
    this.dockName = root2.appendChild(document.createTextNode(''));
    this.dockPlace = rootOf('small', '', root2);
    const back = (this.back = rootOf('button', 'map-back', this.root, 'Back to the bike'));
    back.type = 'button';
    back.onclick = () => {
      back.blur();
      hands.back();
    };
    const root3 = rootOf('div', 'map-head', this.root);
    this.words = rootOf('p', '', root3);
    const note = (this.note = rootOf('button', 'map-note', ui, textContent2));
    note.type = 'button';
    note.title = 'All credits';
    note.onclick = () => {
      note.blur();
      openCredits(ui, () => {});
    };
    this.listen();
  }
  offerStart(start) {
    this.root.classList.add('choosing');
    this.chooser = rootOf('div', 'map-landing', this.root);
    rootOf('h2', '', this.chooser, 'Where will you start?');
    rootOf('p', '', this.chooser, this.fingered ? 'Choose a place or tap a street on the map.' : 'Choose a place or click a street on the map.');
    const form = rootOf('form', '', this.chooser);
    const select = rootOf('select', '', form);
    select.setAttribute('aria-label', 'Starting place');
    for (const { start } of this.flags) {
      select.add(new Option(start.label, start.place));
    }
    select.value = start.place;
    rootOf('button', '', form, 'Land here').type = 'submit';
    // Let native keyboard and touch controls work without steering the bike.
    this.chooser.addEventListener('keydown', event => event.stopPropagation());
    this.startSelect = select;
    form.onsubmit = event => {
      event.preventDefault();
      this.land();
    };
    this.offerLink(select);
  }
  offerLink(select) {
    const share = rootOf('div', 'map-share', this.chooser);
    const copy = rootOf('button', '', share, 'Copy link to this place');
    copy.type = 'button';
    const said = rootOf('p', '', share);
    said.setAttribute('role', 'status');
    const link = rootOf('input', '', share);
    link.readOnly = true;
    link.setAttribute('aria-label', 'Link to this place');
    link.onfocus = () => link.select();
    // Touch screens copy from the long-press menu, which the page blocks elsewhere.
    link.addEventListener('contextmenu', event => event.stopPropagation());
    const reset = () => {
      share.classList.remove('failed');
      said.textContent = '';
    };
    select.addEventListener('change', reset);
    copy.onclick = async () => {
      const place = select.value;
      reset();
      let copied = true;
      try {
        await navigator.clipboard.writeText(startLink(place));
      } catch {
        copied = false;
      }
      // The choice may have changed while the browser asked for permission.
      if (select.value !== place) return;
      if (copied) {
        said.textContent = 'Copied';
      } else {
        said.textContent = 'Could not copy automatically. Copy this link:';
        link.value = startLink(place);
        share.classList.add('failed');
        link.focus();
      }
    };
  }
  land() {
    const flag = this.flags[this.startSelect?.selectedIndex];
    if (flag) this.hands.start(flag.start);
  }
  listen() {
    const city = this.city;
    const fingers = this.fingers;
    // The names cover the middle of a phone's screen, so a drag or pinch can start on one too.
    const on = (type, listener, options) => {
      city.addEventListener(type, listener, options);
      this.names.addEventListener(type, listener, options);
    };
    const hold = (event) => {
      if (!city.hasPointerCapture(event.pointerId)) {
        city.setPointerCapture(event.pointerId);
      }
    };
    on('pointerdown', (event) => {
      if (!event.button) {
        const named = event.target !== city;
        // Holding the pointer at once would take the click away from the name.
        if (!named) {
          hold(event);
        }
        fingers.set(event.pointerId, {
          x: event.clientX,
          y: event.clientY,
        });
        this.from =
          fingers.size === 1
            ? {
                x: event.clientX,
                y: event.clientY,
                named,
              }
            : null;
      }
    });
    on('pointermove', (event) => {
      const finger = fingers.get(event.pointerId);
      if (!finger) {
        if (event.pointerType !== 'touch' && event.target === city) {
          this.hands.point(event.clientX, event.clientY);
        }
      } else {
        if (fingers.size === 2) {
          hold(event);
          const e = [...fingers].find(([e]) => e !== event.pointerId)[1];
          const distance = Math.hypot(finger.x - e.x, finger.y - e.y);
          const distance2 = Math.hypot(event.clientX - e.x, event.clientY - e.y);
          if (distance > 20 && distance2 > 20) {
            this.hands.zoom(distance / distance2, (event.clientX + e.x) / 2, (event.clientY + e.y) / 2);
          }
          this.hands.drag(
            finger.x,
            finger.y,
            finger.x + (event.clientX - finger.x) / 2,
            finger.y + (event.clientY - finger.y) / 2,
          );
        } else {
          if (this.from && Math.hypot(event.clientX - this.from.x, event.clientY - this.from.y) <= cityMapNumber) {
            return;
          }
          this.from = null;
          hold(event);
          city.classList.add('held');
          this.hands.drag(finger.x, finger.y, event.clientX, event.clientY);
        }
        finger.x = event.clientX;
        finger.y = event.clientY;
      }
    });
    const n = (event) => {
      if (!fingers.delete(event.pointerId)) {
        return;
      }
      const from = this.from;
      this.from = null;
      city.classList.remove('held');
      // A name takes its own click.
      if (from && !from.named && event.type === 'pointerup') {
        this.hands.pick(event.clientX, event.clientY);
      }
    };
    on('pointerup', n);
    on('pointercancel', n);
    on(
      'wheel',
      (event) => {
        event.preventDefault();
        this.hands.zoom(
          Math.exp(Math.max(-90, Math.min(90, event.deltaY * (event.deltaMode === 1 ? 30 : 1))) * 0.0022),
          event.clientX,
          event.clientY,
        );
      },
      {
        passive: false,
      },
    );
  }
  show(e, t) {
    this.ui.classList.toggle('aloft', e);
    this.root.dataset.up = t ? '1' : '0';
    if (t && this.fingered) {
      this.top = this.back.offsetTop + this.back.offsetHeight + 6;
    }
    this.credit();
    this.fingers.clear();
    this.from = null;
    if (!t) {
      if (this.chooser) {
        this.chooser.remove();
        this.root.classList.remove('choosing');
        this.chooser = this.startSelect = null;
      }
      this.pin(null, '', 0, 0);
    }
  }
  credit() {
    this.note.classList.toggle('on', this.root.dataset.up === '1');
  }
  hide(hidden) {
    this.root.hidden = hidden;
  }
  say(textContent) {
    if (this.words.textContent !== textContent) {
      this.words.textContent = textContent;
    }
  }
  flagsOver(e, t, n) {
    const r = Math.round((innerWidth < 640 ? 8 : 13) * (1 + 3 * n));
    const i = t > 0 ? 1 - Math.exp(-t * 6) : 1;
    const bottom = this.chooser ? this.chooser.offsetTop - 8 : innerHeight - (this.fingered ? 116 : 30);
    let shown = 0;
    this.flags.forEach((flag) => {
      this.at.set(flag.start.station.x, flag.start.station.y, flag.start.station.z).project(e);
      flag.x = ((this.at.x + 1) / 2) * innerWidth;
      flag.y = ((1 - this.at.y) / 2) * innerHeight;
      const clear =
        shown < r &&
        this.at.z > -1 &&
        this.at.z < 1 &&
        flag.x > 24 &&
        flag.x < innerWidth - 24 &&
        flag.y > this.top + 32 &&
        flag.y < bottom;
      // Count only the places in view, so that the last ones in the list get a name too.
      if (clear) {
        shown++;
      }
      if (clear !== flag.seen) {
        flag.seen = flag.clear = clear;
        flag.box.hidden = !clear;
        flag.lift = 0;
      }
      if (clear && !flag.wide) {
        flag.wide = flag.button.offsetWidth;
      }
    });
    for (let i2 = 0; i2 < this.flags.length; i2++) {
      const flag = this.flags[i2];
      if (!flag.seen) {
        continue;
      }
      if (!flag.lift || !this.free(flag, i2, flag.row, flag.seat)) {
        let clear = false;
        for (let row = 0; row < cityMapNumber5 && !clear; row++) {
          for (let seat = 0; seat < cityMapList.length && !clear; seat++) {
            if (this.free(flag, i2, row, seat)) {
              flag.row = row;
              flag.seat = seat;
              clear = true;
            }
          }
        }
        flag.clear = clear;
      }
      flag.box.hidden = !flag.clear;
      if (!flag.clear) {
        flag.lift = 0;
        continue;
      }
      const n = cityMapNumber4 + flag.row * cityMapNumber2;
      const r = -cityMapList[flag.seat] * flag.wide;
      flag.lift = flag.lift ? flag.lift + (n - flag.lift) * i : n;
      flag.shift = flag.shift ? flag.shift + (r - flag.shift) * i : r;
      flag.box.style.transform = `translate(${flag.x.toFixed(1)}px,${flag.y.toFixed(1)}px)`;
      flag.line.style.height = flag.lift.toFixed(1) + 'px';
      flag.button.style.transform = `translate(${flag.shift.toFixed(1)}px,${(-flag.lift).toFixed(1)}px) translateY(-100%)`;
    }
  }
  free(e, t, n, r) {
    const i = e.x - cityMapList[r] * e.wide - cityMapNumber3 / 2;
    const a = i + e.wide + cityMapNumber3;
    const o = e.y - cityMapNumber4 - n * cityMapNumber2;
    const s = o - cityMapNumber2 + 2;
    if (i < 6 || a > innerWidth - 6 || s < this.top) {
      return false;
    }
    for (let i2 = 0; i2 < this.flags.length; i2++) {
      const flag = this.flags[i2];
      if (!flag.seen || flag === e) {
        continue;
      }
      if (flag.x > i && flag.x < a && flag.y > s - 3 && flag.y < o + 4) {
        return false;
      }
      if (i2 >= t || !flag.clear) {
        continue;
      }
      const x = flag.x - cityMapList[flag.seat] * flag.wide;
      const x2 = x + flag.wide;
      const u = flag.y - cityMapNumber4 - flag.row * cityMapNumber2;
      const d = u - cityMapNumber2 + 2;
      if (
        (x < a && x2 > i && u > s && d < o) ||
        (flag.x > i && flag.x < a && u > s && flag.y < s) ||
        (flag.x > i && flag.x < a && d < o && flag.y > o) ||
        (e.x > x && e.x < x2 && o < d && e.y > u)
      ) {
        return false;
      }
    }
    return true;
  }
  pin(e, textContent, n, r) {
    this.dock.hidden = !e;
    if (e) {
      if (this.dockName.data !== e.name) {
        this.dockName.data = e.name;
        this.dockPlace.textContent = textContent;
      }
      this.dock.classList.toggle('left', n > innerWidth - 240);
      this.dock.style.transform = `translate(${n.toFixed(1)}px,${r.toFixed(1)}px)`;
    }
  }
  docksRound(e, t, n, r) {
    const dots = this.dots;
    const a = Math.min(2, devicePixelRatio || 1);
    const width = Math.round(innerWidth * a);
    const height = Math.round(innerHeight * a);
    if (dots.width !== width || dots.height !== height) {
      dots.width = width;
      dots.height = height;
    }
    const context = dots.getContext('2d');
    if (this.dotted) {
      context.clearRect(0, 0, width, height);
    }
    this.dotted = e >= 0;
    if (this.dotted) {
      context.fillStyle = '#fff';
      context.strokeStyle = '#0f131899';
      context.lineWidth = 1.5 * a;
      for (const stations of r) {
        if (!stations.docks) {
          continue;
        }
        this.at.set(stations.x, stations.y, stations.z).project(n);
        const r = ((this.at.x + 1) / 2) * innerWidth;
        const o = ((1 - this.at.y) / 2) * innerHeight;
        const distance = Math.hypot(r - e, o - t);
        if (!(distance > 130 || this.at.z > 1 || this.at.z < -1)) {
          context.globalAlpha = 1 - (distance / 130) ** 2;
          context.beginPath();
          context.arc(r * a, o * a, 2.4 * a, 0, 7);
          context.fill();
          context.stroke();
        }
      }
    }
  }
}
function rootOf(text, className, root, textContent = '') {
  const element = document.createElement(text);
  if (className) {
    element.className = className;
  }
  if (textContent) {
    element.textContent = textContent;
  }
  root.append(element);
  return element;
}
