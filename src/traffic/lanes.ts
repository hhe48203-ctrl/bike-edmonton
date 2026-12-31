// @ts-nocheck
import { Control, RoadClass, Strip } from '../world/schema.ts';
import { runToEnd } from '../core/work.ts';
import { Pieces, clamp, makePieces, makePieces3, piecesOf, turnPieces } from './pieces.ts';

const lanesNumber = 5;
const lanesNumber2 = 3.2;
const lanesNumber3 = 0.55;
const lanesNumber4 = 2.45;
// How tightly traffic turns at a junction, in metres.
const RIGHT = 10;
const LEFT = 14;
const lanesTable = {
  [RoadClass.Motorway]: 17,
  [RoadClass.Trunk]: 14,
  [RoadClass.Primary]: 11,
  [RoadClass.Secondary]: 10.5,
  [RoadClass.Tertiary]: 9,
  [RoadClass.Residential]: 8,
  [RoadClass.Service]: 5,
};
const promise = new Set(['Washington Mews']);
const lanesOf = (strip) => strip.dir !== 0 && (strip.kind === Strip.Travel || strip.kind === Strip.Bus);
// `undrawn` lists lanes to keep traffic off, by edge: the places of their strips in `edge.strips`.
export const makeLanes = (graph, flags, groundY, undrawn) => runToEnd(makeLanes2(graph, flags, groundY, undrawn));
export function* makeLanes2(graph, flags, groundY, undrawn = {}) {
  const { edges, nodes } = graph;
  const isOpen = (edge, strip) => lanesOf(strip) && !undrawn[edge.index]?.includes(strip.index);
  const fn = (edge) =>
    edge.cls <= RoadClass.Residential &&
    !promise.has(edge.name) &&
    !edge.tunnel &&
    edge.length > 1 &&
    edge.strips.some(lanesOf);
  const fn2 = (e) => (flags[e] & Control.Edge) !== 0;
  const fn3 = (e, t) => (t > 0 ? e.to : e.from);
  function* fn4(fn) {
    const list = new Uint8Array(edges.length);
    for (const edge of edges) {
      if ((edge.index & 511) == 511) {
        yield;
      }
      if (edge.from !== edge.to) {
        list[edge.index] = +!!fn(edge, 1) | (fn(edge, -1) ? 2 : 0);
      }
    }
    let edges2 = edges.filter((edge) => list[edge.index]);
    let turn = 0;
    while (edges2.length) {
      const seen = new Set();
      for (const edge of edges2) {
        if ((++turn & 255) == 255) {
          yield;
        }
        for (const n of [1, -1]) {
          const c = n > 0 ? 1 : 2;
          const l = fn3(edge, n);
          if (!(list[edge.index] & c) || fn2(l)) {
            continue;
          }
          const u = fn7(edge, l, true);
          if (
            !nodes[l].edges.some(
              (edge2) =>
                edge2 !== edge.index &&
                ((edges[edge2].from === l && list[edge2] & 1) || (edges[edge2].to === l && list[edge2] & 2)) &&
                Math.abs(piecesOf(fn7(edges[edge2], l, false) - u)) < lanesNumber4,
            )
          ) {
            list[edge.index] &= ~c;
            for (const edge2 of nodes[fn3(edge, -n)].edges) {
              seen.add(edges[edge2]);
            }
          }
        }
      }
      edges2 = [...seen];
    }
    return list;
  }
  const list = yield* fn4((edge, t) => fn(edge) && edge.strips.some((strip) => isOpen(edge, strip) && strip.dir === t));
  const fn5 = (edge, t) =>
    edge.strips.some((strip) => strip.kind === Strip.Bike && (strip.dir === t || strip.dir === 0));
  const fn6 = (edge, t) =>
    edge.bikes &&
    edge.cls >= RoadClass.Primary &&
    edge.cls <= RoadClass.Residential &&
    edge.strips.some((strip) => lanesOf(strip) && strip.dir === t);
  const list2 = yield* fn4((edge, t) => !edge.tunnel && edge.length > 1 && (fn5(edge, t) || fn6(edge, t)));
  function fn7(edge, t, n) {
    const points = edge.points;
    const count = points.length - 3;
    const a = edge.to === t && !(edge.from === t && !n);
    const angle = a
      ? Math.atan2(points[count] - points[count - 3], -(points[count + 2] - points[count - 1]))
      : Math.atan2(points[3] - points[0], -(points[5] - points[2]));
    return a === n ? angle : piecesOf(angle + Math.PI);
  }
  function fn8(edge, t) {
    const n = fn7(edge, t, false);
    let a = 0;
    let o = Math.PI;
    for (const edge2 of nodes[t].edges) {
      const edge3 = edges[edge2];
      if (edge2 === edge.index || edge3.cls > RoadClass.Service || edge3.tunnel) {
        continue;
      }
      const c = piecesOf(fn7(edge3, t, false) - n);
      const sin = Math.abs(Math.sin(c));
      o = Math.min(o, Math.PI - Math.abs(c));
      if (sin > 0.34) {
        a = Math.max(a, Math.min(30, (edge3.width / 2 + (edge.width / 2) * Math.abs(Math.cos(c))) / sin));
      } else if (Math.abs(c) < 1 && edge3.bridge === edge.bridge) {
        a = Math.max(a, Math.min(38, edge.length * 0.42, (edge3.width / 2 + edge.width / 2) / Math.max(0.1, sin)));
      }
    }
    return Math.max(a, 1 + Math.min(6, 9 * Math.tan(Math.min(1.2, o) / 2)));
  }
  let h = 0;
  const byKey = new Map();
  const byKey2 = new Map();
  const byKey3 = new Map();
  const byKey4 = new Map();
  const byKey5 = new Map();
  function fn9(edge, t, y, i, a) {
    const o = new Pieces(edge.points);
    const list = [];
    const z = makePieces();
    const l = [];
    const fn = (e) => {
      if (!l.length || e - l[l.length - 1] > 0.4) {
        l.push(e);
      }
    };
    fn(i);
    for (let i2 = 0; i2 < o.n; i2++) {
      if (o.s[i2] > i + 0.5 && o.s[i2] < a - 0.5) {
        fn(o.s[i2]);
      }
    }
    if (a - l[l.length - 1] < 0.4 && l.length > 1) {
      l.pop();
    }
    l.push(a);
    for (const x of l) {
      o.at(x, y, z);
      const groundY2 = groundY(z.x, z.z);
      list.push(z.x, !edge.bridge && groundY2 > z.y && groundY2 < z.y + 1.2 ? groundY2 : z.y, z.z);
    }
    const points = fn10(list);
    if (t > 0) {
      return new Pieces(points, true);
    }
    const points2 = [];
    for (let count = points.length - 3; count >= 0; count -= 3) {
      points2.push(points[count], points[count + 1], points[count + 2]);
    }
    return new Pieces(points2, true);
  }
  function fn10(list) {
    const list2 = [list[0], list[1], list[2]];
    for (let i = 3; i < list.length - 3; i += 3) {
      const r = list[i] - list[i - 3];
      const i2 = list[i + 2] - list[i - 1];
      const a = list[i + 3] - list[i];
      const o = list[i + 5] - list[i + 2];
      const distance = Math.hypot(r, i2);
      const distance2 = Math.hypot(a, o);
      const l = Math.abs(piecesOf(Math.atan2(a, -o) - Math.atan2(r, -i2)));
      const distance3 = Math.min(distance * 0.48, distance2 * 0.48, 22 * Math.tan(l / 2) + 1);
      if (l < 0.03) {
        list2.push(list[i], list[i + 1], list[i + 2]);
        continue;
      }
      const d = Math.min(14, 3 + Math.ceil(l / 0.08));
      for (let i3 = 0; i3 <= d; i3++) {
        const f = i3 / d;
        const p = (1 - f) * (1 - f);
        const m = 2 * f * (1 - f);
        const h = f * f;
        list2.push(
          (list[i] - (r / distance) * distance3) * p + list[i] * m + (list[i] + (a / distance2) * distance3) * h,
          list[i + 1],
          (list[i + 2] - (i2 / distance) * distance3) * p +
            list[i + 2] * m +
            (list[i + 2] + (o / distance2) * distance3) * h,
        );
      }
    }
    list2.push(list[list.length - 3], list[list.length - 2], list[list.length - 1]);
    return list2;
  }
  function fn11(edge, out, n) {
    let strip = null;
    for (const strip2 of edge.strips) {
      if ((strip2.at - out.at) * n > 0 && (!strip || (strip2.at - strip.at) * n < 0)) {
        strip = strip2;
      }
    }
    if (!strip) {
      return 0.2;
    }
    switch (strip.kind) {
      case Strip.Parking:
        return Math.max(0, strip.width - 2.15);
      case Strip.Buffer:
      case Strip.Shoulder:
        return strip.width * 0.7;
      case Strip.Pavement:
        return -0.15;
      case Strip.Bike:
        return 0.1;
      default:
        return 0;
    }
  }
  const fn12 = (e, t, n) => t.width / 2 + Math.min(0.12, fn11(e, t, n) - 0.2);
  function fn13(edge, t) {
    const list3 = [];
    const r = edge.length > 34 ? lanesNumber2 : 0;
    const a = fn8(edge, edge.from) + r;
    const c = fn8(edge, edge.to) + r;
    const inner = edge.length - a - c < 9;
    const g = inner ? Math.max(0.2, (edge.length - 1.4) * (a / (a + c))) : a;
    const _ = inner ? Math.min(edge.length - 0.1, g + 1.2) : edge.length - c;
    let strip;
    const fn = (t, dir, c, use, rank, of2, width) => {
      const path = fn9(edge, dir, c, g, _);
      const to = fn3(edge, dir);
      const T = makePieces3(path);
      const E = edge.surface.includes('sett');
      const speed = use === 'bike' ? 6.5 : Math.min(E ? 6 : 99, (lanesTable[edge.cls] ?? 6) + (of2 > 2 ? 0.7 : 0));
      list3.push({
        id: h++,
        bend: false,
        path,
        length: path.length,
        speed,
        on: [],
        edge,
        dir,
        use,
        rank,
        of: of2,
        width,
        right: use === 'bike' ? 0 : fn11(edge, t, dir),
        left: use === 'bike' ? 0 : fn11(edge, t, -dir),
        share:
          use !== 'bike' && list2[edge.index] & (dir > 0 ? 1 : 2) && !fn5(edge, dir) && t === strip
            ? fn12(edge, t, dir) - 0.6
            : 99,
        to,
        from: fn3(edge, -dir),
        stop: Math.max(0.5, path.length - (nodes[to].signal || nodes[to].edges.length > 2 ? lanesNumber - r : 0.5)),
        inner,
        yawIn: fn14(path, 0),
        yawOut: fn14(path, path.n - 2),
        leaves: fn2(to),
        calm: 0,
        next: null,
        crook: T.s,
        crookSpeed: Math.max(2.5, Math.sqrt(2.6 * T.radius)),
      });
    };
    for (const n of [1, -1]) {
      const strips = edge.strips
        .filter((strip) => (t ? lanesOf(strip) : isOpen(edge, strip)) && strip.dir === n)
        .sort((a, b) => (b.at - a.at) * n);
      strip = strips[0];
      if (!t) {
        if (!(list[edge.index] & (n > 0 ? 1 : 2))) {
          continue;
        }
        const strips2 = strips.filter((strip) => strip.kind === Strip.Travel);
        for (const strip of strips) {
          fn(
            strip,
            n,
            strip.at,
            strip.kind === Strip.Bus ? 'bus' : 'car',
            Math.max(0, strips2.indexOf(strip)),
            strips2.length,
            strip.width,
          );
        }
        continue;
      }
      if (!(list2[edge.index] & (n > 0 ? 1 : 2))) {
        continue;
      }
      const strips2 = edge.strips.filter((strip) => strip.kind === Strip.Bike && (strip.dir === n || strip.dir === 0));
      if (strips2.length) {
        for (const strip of strips2) {
          fn(strip, n, strip.dir === 0 ? strip.at + n * strip.width * 0.25 : strip.at, 'bike', 0, 1, strip.width);
        }
      } else if (fn6(edge, n)) {
        fn(strips[0], n, strips[0].at + n * fn12(edge, strips[0], n), 'bike', 0, 1, 0.6);
      }
    }
    return list3;
  }
  function of2(e, t = false) {
    const byKey3 = t ? byKey2 : byKey;
    let i = byKey3.get(e);
    if (!i) {
      byKey3.set(e, (i = fn13(edges[e], t)));
    }
    return i;
  }
  const fn14 = (e, t) => Math.atan2(e.x[t + 1] - e.x[t], -(e.z[t + 1] - e.z[t]));
  const z = makePieces();
  const z2 = makePieces();
  function fn15(before, after, pull) {
    z.piece = z2.piece = 0;
    before.path.at(before.length, 0, z);
    after.path.at(0, 0, z2);
    z.yaw = before.yawOut;
    z2.yaw = after.yawIn;
    const turn = piecesOf(after.yawIn - before.yawOut);
    const path = turnPieces(z, z2, turn > 0 ? RIGHT : LEFT);
    const a = Math.sqrt((before.use === 'bike' ? 2 : 2.3) * makePieces3(path).radius);
    return {
      id: h++,
      bend: true,
      path,
      length: path.length,
      speed: Math.max(before.use === 'bike' ? 1.9 : 2.5, Math.min(a, (before.speed + after.speed) / 2)),
      on: [],
      limit: clamp(a * 1.2, 4.5, 20),
      at: before.to,
      before,
      after,
      turn,
      pull,
    };
  }
  function onward(e) {
    if (e.next) {
      return e.next;
    }
    const t = e.use === 'bike';
    const list = [];
    const list2 = [];
    for (let i = 0; i < 2 && !list.length && !e.leaves; i++) {
      for (const edge of nodes[e.to].edges) {
        if (edge === e.edge.index) {
          continue;
        }
        const edge2 = edges[edge];
        const of3 = of2(edge, t).filter((t) => t.from === e.to && edge2.from !== edge2.to);
        if (!of3.length) {
          continue;
        }
        const l = piecesOf(of3[0].yawIn - e.yawOut);
        if (Math.abs(l) > lanesNumber4) {
          continue;
        }
        const u = 0.15 + edge2.cars;
        if (t) {
          list.push(fn15(e, of3[0], (Math.abs(l) < lanesNumber3 ? 4 : 0.8) * (edge2.bike === 'none' ? 0.5 : 6)));
          continue;
        }
        const of4 = of3.filter((out) => out.use === 'car');
        const of5 = of4.length ? of4 : of3;
        if (Math.abs(l) < lanesNumber3) {
          const of2 = e.use === 'bus' ? of3 : of5;
          let r = of2[0];
          let i = Infinity;
          for (const n of of2) {
            const t = n.path.x[0] - e.path.x[e.path.n - 1];
            const a = n.path.z[0] - e.path.z[e.path.n - 1];
            const o =
              Math.abs(
                t * Math.cos(e.yawOut) +
                  a * Math.sin(e.yawOut) -
                  Math.tan(l / 2) * (t * Math.sin(e.yawOut) - a * Math.cos(e.yawOut)),
              ) + (n.use === e.use ? 0 : 1.5);
            if (o < i) {
              i = o;
              r = n;
            }
          }
          list.push(fn15(e, r, (5 * u * of5.length) / (1 + i * i * 0.3)));
          list2[list.length - 1] = i;
        } else if (l > 0 ? e.rank === 0 || i : e.rank === e.of - 1 || i) {
          if (e.use === 'bus' && !i) {
            continue;
          }
          const t = i ? of5[Math.min(of5.length - 1, e.rank)] : l > 0 ? of5[0] : of5[of5.length - 1];
          list.push(fn15(e, t, (Math.abs(l) > 2 ? 0.2 : 1) * u));
        }
      }
    }
    const o = Math.min(...list.map((e, index) => list2[index] ?? 99));
    return (e.next = list.filter((e, index) => list2[index] === undefined || list2[index] < o + 2.4));
  }
  function fn16(e, t) {
    for (let i = 0; i < e.n; i += 2) {
      for (let i2 = 0; i2 < t.n; i2 += 2) {
        if ((e.x[i] - t.x[i2]) ** 2 + (e.z[i] - t.z[i2]) ** 2 < 6.25) {
          return true;
        }
      }
    }
    return false;
  }
  return {
    of: of2,
    onward,
    cross(dFdx, route) {
      if (dFdx === route || dFdx.before === route.before) {
        return false;
      }
      if (dFdx.after === route.after) {
        return true;
      }
      const n = dFdx.id < route.id ? dFdx.id * 4194304 + route.id : route.id * 4194304 + dFdx.id;
      let r = byKey3.get(n);
      if (r === undefined) {
        byKey3.set(n, (r = fn16(dFdx.path, route.path)));
      }
      return r;
    },
    into(at, t = false) {
      const byKey = t ? byKey5 : byKey4;
      let r = byKey.get(at);
      if (!r) {
        byKey.set(at, (r = nodes[at].edges.flatMap((edge) => of2(edge, t).filter((t) => t.to === at))));
      }
      return r;
    },
  };
}
