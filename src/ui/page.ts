// @ts-nocheck
import { edmonton } from '../cities/edmonton.ts';
import { shaders } from '../ride/controls.ts';
import { controlNamesOf } from './control-names.ts';
import { makeButton, makeElement, toggleClass } from './elements.ts';

export function pageOf(ctx, fn) {
  const element = makeElement('div', 'flash');
  const div = makeElement('div', 'pill nokey');
  const notice = makeElement('i', '');
  notice.setAttribute('role', 'alert');
  notice.hidden = true;
  const element2 = makeElement('div', 'soft', div);
  const box = makeElement('div', 'frame', makeElement('div', 'tell', element2), element);
  box.hidden = true;
  let o = 0;
  let pendingCapture = null;
  const fn2 = () => {
    o = 3.5;
  };
  const clearNotice = () => {
    notice.textContent = '';
    notice.hidden = true;
  };
  function fn3(e, download) {
    const link = makeElement('a', '');
    const objectURL = URL.createObjectURL(e);
    link.href = objectURL;
    link.download = download;
    link.click();
    setTimeout(() => URL.revokeObjectURL(objectURL), 20000);
  }
  function save() {
    if (shaders.photo && !pendingCapture) {
      // Closing Photo mode invalidates both the queued frame and the PNG callback.
      const capture = Symbol();
      pendingCapture = capture;
      requestAnimationFrame(() => {
        if (capture !== pendingCapture) return;
        ctx.picture.draw();
        const domElement = ctx.renderer.domElement;
        const i = makeElement('canvas', '');
        i.width = domElement.width;
        i.height = domElement.height;
        i.getContext('2d', {
          alpha: false,
        }).drawImage(domElement, 0, 0);
        i.toBlob((r) => {
          if (capture !== pendingCapture) return;
          pendingCapture = null;
          if (!r) {
            notice.textContent = "Couldn't save the photo. Try again.";
            notice.hidden = false;
            fn2();
            return;
          }
          clearNotice();
          const i = `${edmonton.name}, ${fn()}.png`.replace(/[\\/:*?"<>|]/g, '');
          const file = new File([r], i, {
            type: 'image/png',
          });
          if (
            ctx.rider.using === 'touch' &&
            navigator.canShare?.({
              files: [file],
            })
          ) {
            navigator
              .share({
                files: [file],
              })
              .catch((error) => {
                if (error.name !== 'AbortError') {
                  fn3(r, i);
                }
              });
          } else {
            fn3(r, i);
          }
          element.classList.remove('go-off');
          element.offsetWidth;
          element.classList.add('go-off');
        }, 'image/png');
      });
    }
  }
  const image = {
    box,
    save,
    open() {
      if (shaders.photo) {
        return;
      }
      shaders.photo = true;
      ctx.clock.paused = true;
      box.hidden = false;
      const t = ctx.rider.using === 'touch';
      const fn = (e) => (t ? null : makeElement('span', 'key', e));
      clearNotice();
      div.replaceChildren(
        makeElement('i', '', t ? 'Drag to look, pinch to come closer' : 'Drag to look, scroll to come closer'),
        makeButton('', save, makeElement('i', '', fn('Enter'), 'Save')),
        makeButton('', image.close, makeElement('i', '', fn(controlNamesOf('keys').photo[0]), 'Ride on')),
        notice,
      );
      fn2();
    },
    close() {
      if (shaders.photo) {
        pendingCapture = null;
        shaders.photo = false;
        ctx.clock.paused = false;
        clearNotice();
        box.hidden = true;
      }
    },
    update(e) {
      o -= e;
      toggleClass(element2, 'on', o > 0 || !notice.hidden);
    },
  };
  window.addEventListener('pointermove', fn2);
  window.addEventListener('pointerdown', fn2);
  return image;
}
