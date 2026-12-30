// @ts-nocheck
/** What the player of a phone chooses in Settings: how sharp the picture is, and how often it is drawn. */
const PICTURE_KEY = 'ride.phonePicture';
const CALM_KEY = 'ride.phoneCalm';
const PICTURES = {
  light: { ratio: 1.15, pixels: 800000 },
  balanced: { ratio: 1.5, pixels: 1300000 },
  sharp: { ratio: 2, pixels: 2200000 },
};
function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    return null;
  }
}
function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}
let picture = null;
let calm = null;
export const phonePicture = () => {
  picture ??= read(PICTURE_KEY);
  return Object.hasOwn(PICTURES, picture ?? '') ? picture : (picture = 'balanced');
};
export function setPhonePicture(name) {
  picture = name;
  write(PICTURE_KEY, name);
}
export const phoneCalm = () => (calm ??= read(CALM_KEY) === true);
export function setPhoneCalm(on) {
  calm = on;
  write(CALM_KEY, on);
}
export function phoneRatio(clientWidth, clientHeight, name = phonePicture()) {
  const { ratio, pixels } = PICTURES[name];
  return Math.max(1, Math.min(ratio, Math.sqrt(pixels / (clientWidth * clientHeight))));
}
