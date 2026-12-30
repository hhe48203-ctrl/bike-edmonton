// @ts-nocheck
import { makeOptions } from './options.ts';

const PHONE_SUFFIX = ' (phone)';
const SMALL_PHONE_SUFFIX = ' (small phone)';
const qualityNumber = typeof document !== 'undefined';
const name = typeof self !== 'undefined' && typeof self.name == 'string' ? self.name : '';
const qualityValue = qualityNumber
  ? makeOptions(location.search).tier === 'phone'
  : name.endsWith(PHONE_SUFFIX) || name.endsWith(SMALL_PHONE_SUFFIX);
const qualityValue2 = qualityValue && (qualityNumber ? readSmallPhone() : name.endsWith(SMALL_PHONE_SUFFIX));
export const isPhone = () => qualityValue;
export const isSmallPhone = () => qualityValue2;
export const workerName = (text) => (qualityValue ? text + (qualityValue2 ? SMALL_PHONE_SUFFIX : PHONE_SUFFIX) : text);
export const workerCount = (e, t = 2, n = 1) =>
  qualityValue ? (qualityValue2 ? 1 : n) : Math.max(1, Math.min(e, (navigator.hardwareConcurrency || 4) - t));
export const coreCount = () =>
  Number(typeof location !== 'undefined' && /[?&]cores=(\d+)/.exec(location.search)?.[1]) ||
  Math.max(qualityValue ? 6 : 0, navigator.hardwareConcurrency || 4);
// Chrome says how much memory there is, in rounded gigabytes; Safari doesn't, and learns it from a crash.
function hasLittleMemory() {
  return navigator.deviceMemory <= 4;
}
function readSmallPhone() {
  const e = 'ride.up';
  const t = 'ride.small';
  try {
    const { sessionStorage } = globalThis;
    const r = Date.now() - Number(sessionStorage.getItem('ride.lost') ?? 0) < 120000;
    if (sessionStorage.getItem(e) || r) {
      sessionStorage.setItem(t, '1');
    }
    const fn = () => {
      if (document.visibilityState === 'visible') {
        sessionStorage.setItem(e, '1');
      } else {
        sessionStorage.removeItem(e);
      }
    };
    fn();
    document.addEventListener('visibilitychange', fn);
    addEventListener('pagehide', () => {
      sessionStorage.removeItem(e);
    });
    addEventListener('pageshow', fn);
    return hasLittleMemory() || sessionStorage.getItem(t) !== null || /[?&]falls=1/.test(location.search);
  } catch {
    return hasLittleMemory();
  }
}
