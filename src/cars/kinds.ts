// @ts-nocheck
import { edmonton } from '../cities/edmonton.ts';
import { sizesTable } from './sizes.ts';

const shares = edmonton.cars;

const makeKinds = (name, kind, share) => {
  const [length, width, height, front, rear] = sizesTable[name];
  return {
    name,
    kind,
    length,
    width,
    height,
    front,
    rear,
    share: shares[name] ?? share,
  };
};
export const from = [
  makeKinds('crossover', 'car', 5),
  makeKinds('suv', 'car', 6),
  makeKinds('sedan', 'car', 5),
  makeKinds('hatch', 'car', 3.5),
  makeKinds('wagon', 'car', 2.5),
  makeKinds('minivan', 'car', 3),
  makeKinds('pickup', 'car', 2),
  makeKinds('coupe', 'car', 1),
  makeKinds('compact', 'car', 0.5),
  makeKinds('cab', 'taxi', 6),
  makeKinds('cabhatch', 'taxi', 4),
  makeKinds('cabvan', 'taxi', 3),
  makeKinds('panelvan', 'van', 1),
  makeKinds('box', 'truck', 5),
  makeKinds('refuse', 'truck', 1),
  makeKinds('service', 'truck', 1.5),
  makeKinds('bus', 'bus', 1),
  makeKinds('police', 'emergency', 5),
  makeKinds('ambulance', 'emergency', 4),
  makeKinds('fire', 'emergency', 2),
];
export const kindsList = [
  ['crossover', 6],
  ['suv', 6.5],
  ['sedan', 6],
  ['hatch', 5],
  ['wagon', 3.5],
  ['minivan', 3],
  ['pickup', 2],
  ['coupe', 1.4],
  ['compact', 0.7],
  ['panelvan', 2.5],
  ['service', 0.4],
  ['box', 0.7],
  ['police', 0.1],
].map(([name, share]) => [name, shares[name] ?? share]);
export const kindsList2 = [
  ['panelvan', 6],
  ['box', 4],
  ['service', 1.5],
  ['minivan', 1],
  ['pickup', 1],
];
export const kindsList3 = [
  ['cab', 6],
  ['cabhatch', 4],
  ['cabvan', 3],
];
