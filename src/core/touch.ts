// @ts-nocheck
/**
 * Whether this is a phone or a tablet. A trackpad case or a stylus does not make a tablet a computer:
 * its memory and its graphics stay those of a tablet. iPads say they are Macs, and Android tablets
 * leave out "Mobile" or, asked for the desktop site, say they are Linux.
 */
export function isTouch() {
  if (typeof matchMedia != 'function') {
    return false;
  }
  const { userAgent, maxTouchPoints } = navigator;
  if (/iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1)) {
    return true;
  }
  if (/Android/.test(userAgent)) {
    return maxTouchPoints > 0 || /Mobile/.test(userAgent);
  }
  const coarse = matchMedia('(pointer: coarse)').matches;
  if (coarse && /X11; Linux/.test(userAgent) && maxTouchPoints > 1) {
    return true;
  }
  return (
    coarse &&
    !matchMedia('(any-hover: hover) and (any-pointer: fine)').matches &&
    (maxTouchPoints > 0 || 'ontouchstart' in globalThis)
  );
}
