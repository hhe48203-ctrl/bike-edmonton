// @ts-nocheck
import { RoofShape, Use } from '../../world/schema.ts';
import { makeOut } from '../../core/make/make.ts';
import { outlinesOf4 } from '../outlines.ts';
import { drawQuad } from '../quads.ts';
import { drawKit, kitOf, makeGlass } from './kit.ts';
import { makeLooks } from '../pave.ts';
import { surfaceSpec } from './trims.ts';

const DOORS = [
  [120, 32, 30],
  [38, 52, 70],
  [236, 234, 226],
  [52, 40, 32],
  [44, 66, 54],
  [70, 72, 76],
];
const WHITE = surfaceSpec('paint.gloss', [234, 233, 228], 0.25);
const CONCRETE = surfaceSpec('concrete', [176, 174, 168], 0.5);

// Only street sides come with the ground along them, but a house on a slope needs it all round.
function groundSides(house) {
  if (house.foot >= 1) {
    return;
  }
  for (const side of house.sides) {
    if (!side.seen) {
      const x = (side.b[0] - side.a[0]) / side.length;
      const z = (side.b[1] - side.a[1]) / side.length;
      Object.assign(side, makeLooks(house.tile, side.a, x, z, side.length, side.nx, side.nz, house.base));
    }
  }
}
const isBuried = (side, x, w, y) => [x, x + w / 2, x + w].some((e) => side.pave(e) > y - 0.08);

function plan(house) {
  groundSides(house);
  const { random } = house;
  const tell = random('house');
  const garage = house.use === Use.Garage;
  const main = house.sides.find((side) => side.main);
  const pave = main ? main.pave(main.length / 2) : 0;
  if (house.wall.surface === 'panel.stone') {
    house.wall = surfaceSpec('wood.painted', house.wall.tint, house.wall.wear * 0.6);
  }
  house.back = house.wall;
  house.fireEscape = house.waterTank = false;
  house.crown = 0;
  house.trim = house.frame = WHITE;
  const low =
    garage || house.roof - pave < 2.9
      ? pave + 0.05
      : pave + Math.min(0.95, tell.between(0.45, 0.95), house.roof - pave - 2.5);
  const count = garage ? 1 : Math.max(1, Math.round((house.roof - low) / 2.85));
  house.levels = [low];
  for (let i = 1; i <= count; i++) {
    house.levels.push(low + ((house.roof - low) * i) / count);
  }
  const attached = !garage && main && house.year >= 1978 && main.length > 8.5 && main.setback > 4 && main.setback < 16;
  house.own.house = {
    garage,
    attached,
    left: tell.chance(0.5),
    door: tell.choose(DOORS),
    bay: tell.between(2.7, 3.5),
    canopy: tell.chance(0.6),
    pitched: house.rise > 0.35 && house.roofShape !== RoofShape.Flat,
    overhang: garage ? 0.3 : 0.45,
    frame: {
      surface: 'paint.gloss',
      tint: house.year > 2008 && tell.chance(0.6) ? [44, 45, 48] : [232, 231, 226],
      wear: 0.25,
    },
  };
  house.own.glazed = 0.1;
}

function boxOf(ring) {
  let best = null;
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (long < 0.8) {
      return;
    }
    const x = (b[0] - a[0]) / long;
    const z = (b[1] - a[1]) / long;
    const us = ring.map((p) => p[0] * x + p[1] * z);
    const vs = ring.map((p) => p[1] * x - p[0] * z);
    const u = [Math.min(...us), Math.max(...us)];
    const v = [Math.min(...vs), Math.max(...vs)];
    const area = (u[1] - u[0]) * (v[1] - v[0]);
    if (!best || area < best.area - 0.01) {
      best = { area, x, z, u, v };
    }
  });
  if (!best) {
    return null;
  }
  let { x, z, u, v } = best;
  if (u[1] - u[0] < v[1] - v[0]) {
    [x, z, u, v] = [-z, x, v, [-u[1], -u[0]]];
  }
  return { x, z, u: (u[0] + u[1]) / 2, v: (v[0] + v[1]) / 2, long: (u[1] - u[0]) / 2, wide: (v[1] - v[0]) / 2 };
}

function planesOf(house, ring) {
  const flat = [{ tests: [], a: 0, b: 0, c: 0 }];
  const box = house.own.house.pitched && boxOf(ring);
  if (!box || box.wide < 0.6) {
    return flat;
  }
  const { x, z, wide, long } = box;
  const { rise } = house;
  const k = rise / wide;
  const U = [x, z, -box.u];
  const V = [-z, x, -box.v];
  const plus = (p, q, m, n, more = 0) => [p[0] * m + q[0] * n, p[1] * m + q[1] * n, p[2] * m + q[2] * n + more];
  const plane = (line, tests) => ({ a: line[0], b: line[1], c: line[2], tests });
  if (house.roofShape === RoofShape.Skillion) {
    return [plane(plus(V, V, k / 2, 0, rise / 2), [])];
  }
  if (house.roofShape === RoofShape.Hipped || house.roofShape === RoofShape.Pyramid) {
    const gap = long - wide;
    return [
      plane(plus(V, V, -k, 0, rise), [V, plus(V, U, 1, -1, gap), plus(V, U, 1, 1, gap)]),
      plane(plus(V, V, k, 0, rise), [plus(V, V, -1, 0), plus(V, U, -1, -1, gap), plus(V, U, -1, 1, gap)]),
      plane(plus(U, U, -k, 0, rise + k * gap), [plus(U, V, 1, -1, -gap), plus(U, V, 1, 1, -gap)]),
      plane(plus(U, U, k, 0, rise + k * gap), [plus(U, V, -1, -1, -gap), plus(U, V, -1, 1, -gap)]),
    ];
  }
  return [plane(plus(V, V, -k, 0, rise), [V]), plane(plus(V, V, k, 0, rise), [plus(V, V, -1, 0)])];
}
const at = (line, p) => line[0] * p[0] + line[1] * p[1] + line[2];
const over = (planes, p) => Math.min(...planes.map((e) => e.a * p[0] + e.b * p[1] + e.c));

function clip(ring, line) {
  const out = [];
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length];
    const s = at(line, a);
    const t = at(line, b);
    if (s >= 0) {
      out.push(a);
    }
    if (s >= 0 !== t >= 0) {
      const k = s / (s - t);
      out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
    }
  });
  return out.filter((p, i) => {
    const q = out[(i + 1) % out.length];
    return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.005;
  });
}

function breaks(planes, a, b) {
  const list = [0, 1];
  for (const line of planes.flatMap((e) => e.tests)) {
    const s = at(line, a);
    const t = at(line, b);
    if (s > 0 !== t > 0 && Math.abs(s - t) > 1e-6) {
      list.push(s / (s - t));
    }
  }
  return list.sort((p, q) => p - q).filter((k, i, all) => !i || k - all[i - 1] > 0.002);
}

function eavesOf(house, sides, reach) {
  const count = sides.length;
  return sides.map((side, i) => {
    const last = sides[(i + count - 1) % count];
    const of = (e) => (e.hidden > house.roof - 0.8 ? 0 : reach);
    const p = of(last);
    const q = of(side);
    const det = last.nx * side.nz - last.nz * side.nx;
    let x = side.nx * Math.max(p, q);
    let z = side.nz * Math.max(p, q);
    if (Math.abs(det) > 0.2) {
      x = (p * side.nz - q * last.nz) / det;
      z = (q * last.nx - p * side.nx) / det;
    }
    const long = Math.hypot(x, z);
    const k = long > reach * 2 ? (reach * 2) / long : 1;
    return [side.a[0] + x * k, side.a[1] + z * k];
  });
}

function drawTop(house, sheet, planes, ring, origin) {
  const { pitched } = house.own.house;
  const pen = makeOut(
    sheet,
    house.random('roof'),
    origin,
    surfaceSpec(pitched ? 'roof.shingle' : 'roof.tar', house.roofColour, 0.4),
  ).pen('solid');
  for (const plane of planes) {
    let part = ring;
    for (const test of plane.tests) {
      part = clip(part, test);
    }
    if (part.length < 3) {
      continue;
    }
    const long = Math.hypot(plane.a, 1, plane.b);
    const slope = Math.hypot(plane.a, plane.b);
    const [x, z] = slope > 1e-6 ? [plane.a / slope, plane.b / slope] : [0, 1];
    const list = part.map((p) => {
      const dx = p[0] - origin.x;
      const dz = p[1] - origin.z;
      return pen.vertex(
        dx,
        house.roof + plane.a * p[0] + plane.b * p[1] + plane.c,
        dz,
        -plane.a / long,
        1 / long,
        -plane.b / long,
        dx * z - dz * x,
        (dx * x + dz * z) * long,
      );
    });
    const corners = outlinesOf4([part.map((p) => [p[0], -p[1]])]);
    for (let i = 0; i < corners.length; i += 3) {
      pen.triangle(list[corners[i]], list[corners[i + 1]], list[corners[i + 2]]);
    }
  }
}

function drawEaves(house, sheet, planes, sides, ring, origin) {
  const out = makeOut(sheet, house.random('eaves'), origin, WHITE);
  const pen = out.pen('solid');
  const high = 0.17;
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length];
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.05 || sides[i].hidden > house.roof + 0.5) {
      return;
    }
    const stops = breaks(planes, a, b);
    const point = (from, to, k) => [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k];
    for (let j = 0; j + 1 < stops.length; j++) {
      const p = point(a, b, stops[j]);
      const q = point(a, b, stops[j + 1]);
      const s = house.roof + over(planes, p);
      const t = house.roof + over(planes, q);
      const place = (e, y) => [e[0] - origin.x, y, e[1] - origin.z];
      drawQuad(pen, place(p, s - high), place(q, t - high), place(q, t), place(p, s));
      if (sheet.lod === 0) {
        const u = point(sides[i].a, sides[i].b, stops[j]);
        const v = point(sides[i].a, sides[i].b, stops[j + 1]);
        pen.shade(0.72);
        drawQuad(
          pen,
          place(u, house.roof + over(planes, u) - high),
          place(v, house.roof + over(planes, v) - high),
          place(q, t - high),
          place(p, s - high),
        );
        pen.shade(1);
      }
    }
  });
}

function garageDoor(out, x, y, w, h) {
  out.use(WHITE);
  out.box(x, y, 0.02, w, h, 0.07, ['back', 'bottom']);
  if (out.lod === 0) {
    out.use(surfaceSpec('paint.gloss', [176, 175, 170], 0.3));
    for (let i = 1; i < 4; i++) {
      out.box(x, y + (h * i) / 4 - 0.012, 0.045, w - 0.06, 0.024, 0.03, ['back']);
    }
  }
}

function drawFront(house, side, out) {
  const own = house.own.house;
  const { levels } = house;
  const random = out.random;
  const { length } = side;
  const list = [];
  const doors = [];
  const taken = [];
  if (length > 1.5 && side.hidden < house.roof - 1) {
    if (own.garage) {
      if (side.main) {
        const w = length > 5.4 ? 4.8 : Math.min(2.7, length - 0.7);
        const h = Math.min(2.15, house.roof - side.pave(length / 2) - 0.25);
        if (w > 1.8 && h > 1.6) {
          doors.push([length / 2, side.pave(length / 2) + 0.02, w, h]);
          taken.push([length / 2 - w / 2, length / 2 + w / 2]);
        }
      }
    } else {
      let free = [0.5, length - 0.5];
      if (side.main && own.attached) {
        const w = length > 10.5 ? 4.9 : 2.7;
        const x = own.left ? 0.6 + w / 2 : length - 0.6 - w / 2;
        doors.push([x, side.pave(x) + 0.03, w, Math.min(2.2, levels[1] - side.pave(x) - 0.2)]);
        taken.push([x - w / 2 - 0.2, x + w / 2 + 0.2]);
        free = own.left ? [w + 1, length - 0.5] : [0.5, length - w - 1];
      }
      if (side.main && length > 3.2) {
        const x = own.attached
          ? own.left
            ? free[0] + 0.7
            : free[1] - 0.7
          : free[0] + (free[1] - free[0]) * (own.left ? 0.32 : 0.68);
        taken.push([x - 0.75, x + 0.75]);
        list.push({
          x: x - 0.48,
          y: levels[0],
          w: 0.96,
          h: 2.05,
          depth: 0.12,
          head: 'flat',
          fill: 'door',
          frame: surfaceSpec('paint.gloss', own.door, 0.2),
          trim: WHITE,
        });
        own.step = { x, y: levels[0], low: side.pave(x) };
      }
      const places = kitOf(length, own.bay, 0.35);
      for (let i = 0; i + 1 < levels.length; i++) {
        for (const x of places) {
          const wide = i === 0 && side.main ? Math.min(1.9, own.bay * 0.62) : 1.15;
          const w = Math.min(wide, length - 0.6);
          if (
            w < 0.5 ||
            (!side.main && random.chance(side.seen ? 0.5 : 0.3)) ||
            (i === 0 && taken.some(([a, b]) => x + w / 2 > a && x - w / 2 < b))
          ) {
            continue;
          }
          const high = levels[i + 1] - levels[i];
          const y = levels[i] + Math.min(0.95, high * 0.34);
          if (isBuried(side, x - w / 2, w, y)) {
            continue;
          }
          list.push({
            x: x - w / 2,
            y,
            w,
            h: Math.min(1.3, high * 0.46),
            depth: 0.08,
            head: 'flat',
            sill: false,
            fill: w > 1.3 ? 'casement' : 'sash',
            panes: [w > 1.3 ? 2 : 1, 1],
            frame: own.frame,
            trim: WHITE,
            glass: makeGlass(random),
          });
        }
      }
      const pave = side.pave(length / 2);
      if (levels[0] - pave > 0.6) {
        for (const x of places) {
          if (
            random.chance(0.5) &&
            !taken.some(([a, b]) => x + 0.5 > a && x - 0.5 < b) &&
            !isBuried(side, x - 0.45, 0.9, pave + 0.12)
          ) {
            list.push({
              x: x - 0.45,
              y: pave + 0.12,
              w: 0.9,
              h: Math.min(0.42, levels[0] - pave - 0.2),
              depth: 0.1,
              head: 'flat',
              sill: false,
              fill: 'casement',
              panes: [1, 1],
              frame: own.frame,
              trim: WHITE,
              glass: makeGlass(random),
            });
          }
        }
      }
    }
  }
  return { list, doors };
}

function drawSteps(house, out) {
  const { step, canopy } = house.own.house;
  if (!step) {
    return;
  }
  const count = Math.max(1, Math.round((step.y - step.low) / 0.18));
  const up = (step.y - step.low) / count;
  out.use(CONCRETE);
  out.box(step.x, step.low - 0.3, 0.6, 1.5, step.y - step.low + 0.28, 1.2, ['back', 'bottom']);
  for (let i = 1; i < count; i++) {
    out.box(step.x, step.low - 0.3, 1.2 + i * 0.28 - 0.14, 1.2, step.y - step.low - i * up + 0.3, 0.28, [
      'back',
      'bottom',
    ]);
  }
  if (canopy) {
    out.use(WHITE);
    out.box(step.x, step.y + 2.35, 0.65, 1.8, 0.14, 1.3, ['back']);
    for (const x of [-0.8, 0.8]) {
      out.box(step.x + x, step.y, 1.15, 0.11, 2.35, 0.11, ['top', 'bottom']);
    }
  } else if (step.y - step.low > 0.5 && out.lod === 0) {
    out.use(surfaceSpec('paint.gloss', [52, 52, 54], 0.3));
    for (const x of [-0.72, 0.72]) {
      out.box(step.x + x, step.y + 0.86, 0.6, 0.05, 0.05, 1.15);
      out.box(step.x + x, step.y, 1.14, 0.05, 0.88, 0.05);
    }
  }
}

function draw(house, sheet) {
  const own = house.own.house;
  own.step = null;
  const sides = house.sides.filter((side) => side.ring === 0);
  const ring = sides.map((side) => side.a);
  const planes = planesOf(house, ring);
  const origin = { x: ring[0][0], y: house.base, z: ring[0][1] };
  for (const side of house.sides) {
    const out = makeOut(
      sheet,
      house.random('side' + side.ring + '.' + side.index),
      { x: side.a[0], y: house.base, z: side.a[1], yaw: side.yaw },
      sheet.lod === 2 ? house.far : house.wall,
    );
    // A neighbour may stand lower than this house now does, so a wall it hides still goes down.
    const start = house.foot >= 1 ? house.foot : side.low - 0.3;
    const { list, doors } = drawFront(house, side, out);
    if (start < house.roof - 0.05) {
      drawKit(out, 0, side.length, start, house.roof, sheet.lod === 2 ? [] : list);
    }
    if (side.ring === 0 && own.pitched) {
      const stops = breaks(planes, side.a, side.b);
      const pen = out.pen('solid');
      const high = stops.map((k) =>
        over(planes, [side.a[0] + (side.b[0] - side.a[0]) * k, side.a[1] + (side.b[1] - side.a[1]) * k]),
      );
      for (let i = 0; i + 1 < stops.length; i++) {
        if (Math.max(high[i], high[i + 1]) > 0.04 && side.hidden < house.roof + 0.5) {
          const [p, q] = [stops[i] * side.length, stops[i + 1] * side.length];
          drawQuad(
            pen,
            [p, house.roof, 0],
            [q, house.roof, 0],
            [q, house.roof + Math.max(0, high[i + 1]), 0],
            [p, house.roof + Math.max(0, high[i]), 0],
          );
        }
      }
    }
    if (sheet.lod < 2) {
      for (const door of doors) {
        garageDoor(out, ...door);
      }
      if (side.main) {
        drawSteps(house, out);
      }
    }
  }
  const wide = own.pitched && sheet.lod < 2 ? eavesOf(house, sides, own.overhang) : ring;
  drawTop(house, sheet, planes, wide, origin);
  if (own.pitched && sheet.lod < 2) {
    drawEaves(house, sheet, planes, sides, wide, origin);
  }
}

export const style = { name: 'House', plan, front() {}, draw };
