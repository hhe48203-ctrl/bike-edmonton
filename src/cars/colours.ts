// @ts-nocheck
// Edmonton's two big cab firms, in about even numbers on the street.
export const YELLOW_CAB = 0xf0cc12;
export const COOP_WHITE = 0xe2e3df;
const cabs = [COOP_WHITE, YELLOW_CAB];
// Each cab is an everyday car with a roof sign and a firm's colours.
export const taxiBodies = { cab: 'sedan', cabhatch: 'hatch', cabvan: 'minivan' };
const coloursList = [
  789775, 789775, 1118741, 1381914, 657931, 1908514, 2763823, 3882562, 5067094, 6251368, 7830400, 9277845, 10396325,
  12171960, 12895424, 13355717, 1712688, 2242138, 3098212, 4854806, 6953500, 2371626, 7300952,
];
const suv = [657931, 789775, 1118741, 1776928, 2763823, 5593438, 9277845, 12895424, 1712688, 3806230];
const panelvan = [13618889, 13618889, 13158595, 12566718, 10396325, 1710878, 2372426];
const coloursTable = {
  suv,
  pickup: [...suv, 6953500, 12895424],
  panelvan,
  box: panelvan,
  refuse: [13816267],
  cab: cabs,
  cabhatch: cabs,
  cabvan: cabs,
  covered: [16777215],
};
export const shadeOf = (tint) => {
  const t = (tint >> 16) + ((tint >> 8) & 255) + (tint & 255);
  return t < 150 ? 0 : t < 480 ? 1 : 2;
};
export function tintOf(body, random) {
  const list = coloursTable[body] ?? coloursList;
  return list[Math.min(list.length - 1, Math.floor(random * list.length))];
}
