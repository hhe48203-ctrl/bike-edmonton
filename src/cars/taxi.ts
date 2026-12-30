// @ts-nocheck
import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  ClampToEdgeWrapping,
  LinearMipmapLinearFilter,
  SRGBColorSpace,
} from 'three/webgpu';
import { COOP_WHITE, YELLOW_CAB, taxiBodies } from './colours.ts';

// Edmonton's cabs are ordinary cars in the colours of the firm that sends them out: Co-op Taxi is
// white with the green and red shield, Yellow Cab is yellow with a checked line under the windows.
// Both firms' lettering is on one picture. A cab's paint says which firm's part of it to use.

export const PART_ROOF_SIGN = 11;
// For each body: the number its paint carries, where the front door ends, and where the roof sign stands.
const taxiTable = {
  cab: { part: 8, seam: 0.25, sign: 0.08 },
  cabhatch: { part: 9, seam: 0.3, sign: 0.08 },
  cabvan: { part: 10, seam: -0.2, sign: -0.42 },
};
export const taxiParts = Object.values(taxiTable);

// The picture: four strips, each one side of a car from the belt line down, then a row of roof signs.
export const PICTURE = { wide: 2048, high: 1024, strip: 232, ahead: 2.4, long: 5.2, sign: 512 };
const PER_METRE = PICTURE.wide / PICTURE.long;
const SIGNS = PICTURE.strip * 4;
const SIGN_WIDE = 0.74;
const SIGN_HIGH = 0.17;

const RED = '#c8202b';
const GREEN = '#0b6b35';
const INK = '#1b1b1b';
const AMBER = '#f2a81d';
const FACE = 'Arial, "Liberation Sans", Helvetica, sans-serif';
const css = (tint) => '#' + tint.toString(16).padStart(6, '0');

function words(pen, text, x, y, wide, high, ink, style = 'bold') {
  pen.save();
  pen.font = `${style} 100px ${FACE}`;
  pen.textAlign = 'center';
  pen.textBaseline = 'alphabetic';
  pen.fillStyle = ink;
  pen.translate(x, y + high / 2);
  pen.scale(wide / pen.measureText(text).width, high / 72);
  pen.fillText(text, 0, 0);
  pen.restore();
}

function coop(pen, x, y, wide) {
  pen.save();
  pen.translate(x, y);
  pen.scale(wide / 100, wide / 100);
  pen.strokeStyle = RED;
  pen.fillStyle = RED;
  pen.lineWidth = 6.4;
  const ring = (at, from, to) => {
    pen.beginPath();
    pen.arc(at, 0, 9.6, from, to);
    pen.stroke();
  };
  ring(-36, 0.75, Math.PI * 2 - 0.75);
  ring(-12.5, 0, Math.PI * 2);
  pen.fillRect(2.6, -2.6, 5.2, 5.2);
  ring(21.5, 0, Math.PI * 2);
  pen.beginPath();
  pen.moveTo(38, 12.8);
  pen.lineTo(38, -9.6);
  pen.lineTo(43, -9.6);
  pen.arc(43, -3.2, 6.4, -Math.PI / 2, Math.PI / 2);
  pen.lineTo(38, 3.2);
  pen.stroke();
  pen.restore();
}

function shield(pen, x, y, wide) {
  pen.save();
  pen.translate(x, y);
  pen.scale(wide / 100, wide / 100);
  const line = (list) => {
    pen.beginPath();
    list.forEach(([a, b], index) => pen[index ? 'lineTo' : 'moveTo'](a, b));
    pen.closePath();
    pen.fill();
  };
  pen.fillStyle = GREEN;
  line([[-37, -28], [37, -28], [41, -25], [50, 6], [48, 11], [0, 31], [-48, 11], [-50, 6], [-41, -25]]);
  pen.fillStyle = '#ffffff';
  line([[-37, -24], [37, -24], [46, 5], [44, 7.5], [0, 20], [-44, 7.5], [-46, 5]]);
  pen.restore();
  coop(pen, x, y - wide * 0.065, wide * 0.8);
}

function yellowSide(pen, at) {
  const square = 0.032;
  pen.fillStyle = INK;
  for (let i = 0; i * square < PICTURE.long; i++) {
    pen.fillRect(i * square, 0.02 + (i % 2) * square, square, square);
  }
  for (const [ink, off] of [
    [INK, 0.007],
    [RED, 0],
  ]) {
    words(pen, 'YELLOW', at(-0.58) + off, 0.335 + off, 0.46, 0.125, ink, 'italic 900');
    words(pen, 'CAB', at(-0.58) + 0.325 + off, 0.355 + off, 0.16, 0.085, ink, 'italic 900');
  }
  words(pen, 'edmtaxi.com', at(0.36), 0.255, 0.42, 0.07, RED, 'italic bold');
  words(pen, '780-462-3456', at(0.36), 0.365, 0.56, 0.085, INK);
  words(pen, '336', at(1.13), 0.165, 0.18, 0.09, INK);
}

function coopSide(pen, at) {
  shield(pen, at(-0.55), 0.255, 0.44);
  pen.strokeStyle = GREEN;
  pen.lineWidth = 0.008;
  pen.strokeRect(at(-0.55) - 0.165, 0.42, 0.33, 0.105);
  words(pen, 'TAXI LINE', at(-0.55), 0.4725, 0.3, 0.074, RED);
  words(pen, '780.425.2525', at(0.36), 0.235, 0.54, 0.08, RED);
  words(pen, 'FLAT RATES', at(0.36), 0.35, 0.3, 0.045, GREEN);
  words(pen, 'TO AIRPORT', at(0.36), 0.415, 0.3, 0.045, GREEN);
  words(pen, '259', at(1.13), 0.165, 0.18, 0.09, RED);
}

export function taxiPicture(small) {
  const canvas = document.createElement('canvas');
  const scale = small ? 0.5 : 1;
  canvas.width = PICTURE.wide * scale;
  canvas.height = PICTURE.high * scale;
  const pen = canvas.getContext('2d');
  [
    [YELLOW_CAB, yellowSide],
    [COOP_WHITE, coopSide],
  ].forEach(([tint, side], firm) => {
    for (const right of [0, 1]) {
      const y = (firm * 2 + right) * PICTURE.strip;
      pen.setTransform(scale, 0, 0, scale, 0, y * scale);
      pen.save();
      pen.beginPath();
      pen.rect(0, 0, PICTURE.wide, PICTURE.strip);
      pen.clip();
      pen.fillStyle = css(tint);
      pen.fillRect(0, 0, PICTURE.wide, PICTURE.strip);
      pen.scale(PER_METRE, PER_METRE);
      side(pen, (z) => (right ? PICTURE.long - PICTURE.ahead - z : PICTURE.ahead + z));
      pen.restore();
    }
    pen.setTransform(scale, 0, 0, scale, firm * PICTURE.sign * scale, SIGNS * scale);
    pen.fillStyle = firm ? '#f4f4ef' : AMBER;
    pen.fillRect(0, 0, PICTURE.sign, PICTURE.high - SIGNS);
    // The sign's face is wider for its height than its place in the picture.
    pen.scale(PICTURE.sign / SIGN_WIDE, (PICTURE.high - SIGNS) / SIGN_HIGH);
    if (firm) {
      pen.strokeStyle = GREEN;
      pen.lineWidth = 0.009;
      pen.beginPath();
      pen.moveTo(SIGN_WIDE / 2 - 0.185, SIGN_HIGH);
      pen.lineTo(SIGN_WIDE / 2 - 0.15, 0.022);
      pen.lineTo(SIGN_WIDE / 2 + 0.15, 0.022);
      pen.lineTo(SIGN_WIDE / 2 + 0.185, SIGN_HIGH);
      pen.stroke();
      coop(pen, SIGN_WIDE / 2, 0.092, 0.29);
    } else {
      words(pen, 'TAXI', SIGN_WIDE / 2, 0.092, 0.31, 0.085, INK);
    }
  });
  const picture = new CanvasTexture(canvas);
  picture.name = 'cars.taxis';
  picture.flipY = false;
  picture.colorSpace = SRGBColorSpace;
  picture.wrapS = picture.wrapT = ClampToEdgeWrapping;
  picture.minFilter = LinearMipmapLinearFilter;
  picture.anisotropy = 8;
  return picture;
}

function roofOf(geometry, z) {
  const at = geometry.getAttribute('position').array;
  const index = geometry.getIndex().array;
  let top = 0;
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [index[i] * 3, index[i + 1] * 3, index[i + 2] * 3];
    const whole = (at[b + 2] - at[c + 2]) * (at[a] - at[c]) + (at[c] - at[b]) * (at[a + 2] - at[c + 2]);
    if (Math.abs(whole) < 1e-9) {
      continue;
    }
    const u = ((at[b + 2] - at[c + 2]) * -at[c] + (at[c] - at[b]) * (z - at[c + 2])) / whole;
    const v = ((at[c + 2] - at[a + 2]) * -at[c] + (at[a] - at[c]) * (z - at[c + 2])) / whole;
    if (u >= 0 && v >= 0 && u + v <= 1) {
      top = Math.max(top, u * at[a + 1] + v * at[b + 1] + (1 - u - v) * at[c + 1]);
    }
  }
  return top;
}

// The lamp on the roof: a low box, highest in the middle, thinner at the top than at the foot.
// It stands at one height at every distance. Where a rougher body's roof is lower, its foot reaches down.
function signCorners(roof, foot, z) {
  const outline = [
    [-0.37, 0],
    [0.37, 0],
    [0.37, 0.05],
    [0.19, SIGN_HIGH],
    [-0.19, SIGN_HIGH],
    [-0.37, 0.05],
  ];
  const point = ([x, y], side) => ({
    at: [x, (y ? roof + y : Math.min(roof, foot)) - 0.015, z + side * (0.1 - (y / SIGN_HIGH) * 0.055)],
    // Ahead of the sign +x is on the reader's left, behind it on the right.
    uv: [0.5 + (side * x) / SIGN_WIDE, 1 - y / SIGN_HIGH],
  });
  const faces = [];
  for (const side of [-1, 1]) {
    const ring = outline.map((corner) => point(corner, side));
    faces.push(side > 0 ? ring : ring.reverse());
  }
  for (let i = 1; i < outline.length; i++) {
    const [a, b] = [outline[i], outline[(i + 1) % outline.length]];
    faces.push([point(a, 1), point(a, -1), point(b, -1), point(b, 1)].map((p) => ({ ...p, uv: [0.03, 0.5] })));
  }
  return faces;
}

function taxiLevel(geometry, roof, { part, sign }) {
  const old = Object.fromEntries(Object.entries(geometry.attributes).map(([key, { array }]) => [key, array]));
  const before = old.position.length / 3;
  const faces = signCorners(roof, roofOf(geometry, sign), sign);
  const count = before + faces.reduce((sum, face) => sum + face.length, 0);
  const grown = (array, size) => {
    const list = new array.constructor(count * size);
    list.set(array);
    return list;
  };
  const position = grown(old.position, 3);
  const normal = grown(old.normal, 4);
  const uv = grown(old.uv, 2);
  const kind = grown(old.kind, 4);
  const axle = grown(old.axle, 3);
  // Layers 0 and 1 are lamps, glass and numbers. A part that turns is a wheel. The rest is the painted body.
  for (let i = 0; i < before; i++) {
    if (kind[i * 4] > 1 && kind[i * 4 + 1] === 0 && axle[i * 3 + 1] === 0) {
      kind[i * 4 + 1] = part;
    }
  }
  const index = [...geometry.getIndex().array];
  let next = before;
  for (const face of faces) {
    const [a, b, c] = face.map((p) => p.at);
    const [u, v] = [b.map((x, i) => x - a[i]), c.map((x, i) => x - a[i])];
    const across = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const long = Math.hypot(...across);
    face.forEach((p, i) => {
      const n = next + i;
      position.set(p.at, n * 3);
      normal.set(across.map((x) => Math.round((x / long) * 127)), n * 4);
      uv.set([(p.uv[0] * PICTURE.sign) / PICTURE.wide, (SIGNS + 3 + p.uv[1] * 90) / PICTURE.high], n * 2);
      kind.set([1, PART_ROOF_SIGN, 255, kind[3]], n * 4);
      if (i > 1) {
        index.push(next, n - 1, n);
      }
    });
    next += face.length;
  }
  const made = new BufferGeometry();
  made.setAttribute('position', new BufferAttribute(position, 3));
  made.setAttribute('normal', new BufferAttribute(normal, 4, true));
  made.setAttribute('uv', new BufferAttribute(uv, 2));
  made.setAttribute('kind', new BufferAttribute(kind, 4, true));
  made.setAttribute('axle', new BufferAttribute(axle, 3));
  made.setIndex(new BufferAttribute(Uint32Array.from(index), 1));
  made.computeBoundingBox();
  made.computeBoundingSphere();
  return made;
}

export function makeTaxis(models) {
  for (const [name, body] of Object.entries(taxiBodies)) {
    const levels = models.get(body);
    const roof = roofOf(levels[0], taxiTable[name].sign);
    models.set(
      name,
      levels.map((geometry) => taxiLevel(geometry, roof, taxiTable[name])),
    );
  }
}
