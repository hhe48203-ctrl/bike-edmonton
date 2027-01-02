// @ts-nocheck
import { projectionOf } from './projection.ts';
import { drawBus } from '../spans/elsewhere/vehicles.ts';

const origin = { lat: 53.5444, lon: -113.4909, meridian: -114, scale: 0.9999 };

const TURN = Math.PI / 180;
const view = (x, y, z, yaw, pitch, high, wide) => ({ x, y, z, yaw: yaw * TURN, pitch: pitch * TURN, high, wide });

export const edmonton = {
  id: 'edmonton',
  name: 'Edmonton',
  origin,
  project: projectionOf(origin),
  daylight: { latitude: 53.5444, noon: 13.32, declination: -9 },
  starts: [
    ['churchill', 'Churchill Square', 53.5444, -113.4909],
    ['whyte', 'Whyte Avenue', 53.5182, -113.497],
    ['legislature', 'Legislature Grounds', 53.5353, -113.5065],
    ['high-level', 'High Level Bridge', 53.5335, -113.5107],
    ['garneau', 'University of Alberta', 53.5262, -113.5211],
    ['rossdale', 'Walterdale Bridge', 53.5296, -113.5003],
    ['124-street', '124 Street', 53.5462, -113.5367],
    ['muttart', 'Muttart Conservatory', 53.5353, -113.4767],
    ['ice-district', 'Ice District', 53.5469, -113.4979],
    ['hawrelak', 'Hawrelak Park', 53.5277, -113.5495],
    ['little-italy', 'Little Italy', 53.5532, -113.4755],
    ['blatchford', 'Blatchford', 53.5701, -113.5187],
    ['fort-edmonton', 'Fort Edmonton', 53.5016, -113.5767],
    ['mill-woods', 'Mill Woods', 53.4563, -113.4302],
    ['west-edmonton', 'West Edmonton Mall', 53.5225, -113.6242],
  ],
  opening: 'churchill',
  metric: true,
  credit: '© OpenStreetMap contributors, Overture Maps, City of Edmonton',
  taxis: 0.08,
  bus: drawBus,
  buses: 0.05,
  signals: 'across',
  roads: 'ground.asphaltOld',
  cars: { pickup: 7, suv: 7, crossover: 6, sedan: 4.5, hatch: 2.5, wagon: 1.2, refuse: 0.4 },
  flags: { usa: 'canada', city: 'canada', state: 'canada' },
  level: 68,
  looks: { black: 0.09, latin: 0.03, asian: 0.27, middle: 0.04, white: 0.57 },
  flight: {
    above: { x: 0, z: 200, far: 4750 },
    // How far the map can be moved, in metres: the streets of the whole city.
    reach: { west: -13500, east: 11500, north: -15000, south: 16000 },
    lying: view(-5200, 6200, 6100, 41, -36, 0.4142, 0.59),
    upright: view(-2300, 9200, 8300, 16, -46, 0.4663, 0.182),
  },
  far: {
    tile: { tx: -117, tz: -152, w: 128, h: 256 },
    sight: { tx: -120, tz: -156, w: 240, h: 288 },
    shade: { x: -15360, z: -19968, step: 10, w: 3072, h: 3688 },
    area: { x: -15360, z: -19968, step: 12, w: 2560, h: 3072 },
    wide: { x: -52224, z: -54784, step: 128, w: 832, h: 864 },
    photos: { near: [-15360, -19968, 15360, 16896], west: [-15424, -19968, -15360, 16896] },
    roads: [2560, 3072],
    pattern: [12000, -17600, 2300, 2100],
  },
  leaveOut: {
    lines: ['say_lost', 'say_taxi', 'say_cheese', 'say_studio'],
  },
};
