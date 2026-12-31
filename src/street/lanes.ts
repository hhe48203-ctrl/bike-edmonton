// @ts-nocheck
import { Control, Ground, RoadFlag, Strip } from '../world/schema.ts';
import { gridOf2, isGrid } from '../core/grid.ts';
import { runToEnd } from '../core/work.ts';
import { surfaceOf } from './ground-height.ts';

const cell = 32;
export const makeYaw = () => ({
  edge: -1,
  s: 0,
  offset: 0,
  x: 0,
  y: 0,
  z: 0,
  yaw: 0,
  distance: 0,
});
function makeLanes(strips) {
  const index = strips.findIndex((strip) => strip.kind === Strip.Bike);
  if (index < 0) {
    return {
      bike: 'none',
      side: 0,
    };
  }
  const strip = strips[index];
  const strips2 = strips.filter((strip) => strip.kind !== Strip.Bike);
  const strips3 = strips2.filter((strip) => strip.kind === Strip.Travel || strip.kind === Strip.Bus);
  let a = Infinity;
  let out = null;
  for (const out2 of strips3) {
    if (Math.abs(out2.at - strip.at) < a) {
      a = Math.abs(out2.at - strip.at);
      out = out2;
    }
  }
  const at = out ? Math.min(out.at, strip.at) : 0;
  const at2 = out ? Math.max(out.at, strip.at) : 0;
  const strips4 = out ? strips2.filter((strip) => strip.at > at && strip.at < at2) : [];
  return {
    bike:
      !out || strips4.some((e) => e.kind === Strip.Parking)
        ? 'protected'
        : strips4.some((e) => e.kind === Strip.Buffer)
          ? 'buffered'
          : 'painted',
    side: Math.sign(strip.at),
  };
}
// The whole city's streets stay in memory for the whole ride. As plain objects they took some three
// million heap entries, which phones ran short of and every garbage collection had to walk. An edge or a
// node is therefore only its number; the rest is read out of the map's own columns when asked for.
function makeEdges(city, points, along) {
  const { edges, strips } = city.t;
  const lanes = (edge, dir) => {
    let count = 0;
    for (let i = edges.strip[edge]; i < edges.strip[edge + 1]; i++) {
      if ((strips.kind[i] === Strip.Travel || strips.kind[i] === Strip.Bus) && Math.sign(strips.dir[i]) === dir) {
        count++;
      }
    }
    return count;
  };
  const wide = (edge, kind, side) => {
    let sum = 0;
    for (let i = edges.strip[edge]; i < edges.strip[edge + 1]; i++) {
      if (strips.kind[i] === kind && Math.sign(strips.at[i]) === side) {
        sum += strips.width[i] / 100;
      }
    }
    return sum;
  };
  class Edge {
    constructor(index) {
      this.index = index;
    }
    get from() {
      return edges.from[this.index];
    }
    get to() {
      return edges.to[this.index];
    }
    get name() {
      return city.strings[edges.name[this.index]];
    }
    get cls() {
      return edges.cls[this.index];
    }
    get width() {
      return edges.width[this.index] / 100;
    }
    get length() {
      const end = edges.point[this.index + 1];
      return end > edges.point[this.index] ? along[end - 1] : 0;
    }
    get surface() {
      return surfaceOf(Ground.Roadway, edges.surface[this.index]);
    }
    get bridge() {
      return (edges.flags[this.index] & RoadFlag.Bridge) !== 0;
    }
    get tunnel() {
      return (edges.flags[this.index] & RoadFlag.Tunnel) !== 0;
    }
    get bikes() {
      return (edges.flags[this.index] & RoadFlag.NoBikes) === 0;
    }
    get bus() {
      if ((edges.flags[this.index] & RoadFlag.Busway) !== 0) {
        return true;
      }
      for (let i = edges.strip[this.index]; i < edges.strip[this.index + 1]; i++) {
        if (strips.kind[i] === Strip.Bus) {
          return true;
        }
      }
      return false;
    }
    get cars() {
      return edges.traffic[this.index] / 255;
    }
    get feet() {
      return edges.foot[this.index] / 255;
    }
    /** A view of the shared points. Do not write to it. */
    get points() {
      return points.subarray(3 * edges.point[this.index], 3 * edges.point[this.index + 1]);
    }
    /** What lies across the street, each strip with its place in the list. Made anew each time. */
    get strips() {
      const first = edges.strip[this.index];
      const list = [];
      for (let i = first; i < edges.strip[this.index + 1]; i++) {
        list.push({
          index: i - first,
          kind: strips.kind[i],
          dir: Math.sign(strips.dir[i]),
          width: strips.width[i] / 100,
          at: strips.at[i] / 100,
        });
      }
      return list;
    }
    get lanesForward() {
      return lanes(this.index, 1);
    }
    get lanesBack() {
      return lanes(this.index, -1);
    }
    get bike() {
      for (let i = edges.strip[this.index]; i < edges.strip[this.index + 1]; i++) {
        if (strips.kind[i] === Strip.Bike) {
          return makeLanes(this.strips).bike;
        }
      }
      return 'none';
    }
    get bikeSide() {
      return makeLanes(this.strips).side;
    }
    get parkLeft() {
      return wide(this.index, Strip.Parking, -1);
    }
    get parkRight() {
      return wide(this.index, Strip.Parking, 1);
    }
    get walkLeft() {
      return wide(this.index, Strip.Pavement, -1);
    }
    get walkRight() {
      return wide(this.index, Strip.Pavement, 1);
    }
  }
  const list = Array(edges.rows);
  for (let i = 0; i < edges.rows; i++) {
    list[i] = new Edge(i);
  }
  return list;
}
function makeNodes(city) {
  const { nodes, edges } = city.t;
  const first = new Uint32Array(nodes.rows + 1);
  for (let i = 0; i < edges.rows; i++) {
    first[edges.from[i] + 1]++;
    if (edges.to[i] !== edges.from[i]) {
      first[edges.to[i] + 1]++;
    }
  }
  for (let i = 0; i < nodes.rows; i++) {
    first[i + 1] += first[i];
  }
  const next = first.slice();
  const meets = new Uint32Array(first[nodes.rows]);
  for (let i = 0; i < edges.rows; i++) {
    meets[next[edges.from[i]]++] = i;
    if (edges.to[i] !== edges.from[i]) {
      meets[next[edges.to[i]]++] = i;
    }
  }
  class Node {
    constructor(index) {
      this.index = index;
    }
    get x() {
      return nodes.xz[2 * this.index] / 100;
    }
    get y() {
      return nodes.y[this.index] / 100;
    }
    get z() {
      return nodes.xz[2 * this.index + 1] / 100;
    }
    get signal() {
      return (nodes.flags[this.index] & Control.Signal) !== 0;
    }
    get edges() {
      const list = [];
      for (let i = first[this.index]; i < first[this.index + 1]; i++) {
        list.push(meets[i]);
      }
      return list;
    }
  }
  const list = Array(nodes.rows);
  for (let i = 0; i < nodes.rows; i++) {
    list[i] = new Node(i);
  }
  return list;
}
export const makeLanes2 = (city) => runToEnd(makeLanes3(city));
export function* makeLanes3(city) {
  const { edges, edgePoints } = city.t;
  // Every edge's points in one array, and how far along its edge each point lies.
  const points = new Float32Array(edgePoints.xyz.length);
  for (let i = 0; i < points.length; i++) {
    points[i] = edgePoints.xyz[i] / 100;
  }
  const list = new Float32Array(points.length / 3);
  let count = 0;
  for (let i = 0; i < edges.rows; i++) {
    count += Math.max(0, edges.point[i + 1] - edges.point[i] - 1);
  }
  // A piece of street between two points: its edge, its first point and its box.
  const from2 = new Uint32Array(count * 2);
  const from3 = new Float32Array(count * 4);
  for (let i = 0, piece = 0; i < edges.rows; i++) {
    for (let point = edges.point[i] + 1; point < edges.point[i + 1]; point++, piece++) {
      const x0 = points[3 * point - 3];
      const z0 = points[3 * point - 1];
      const x1 = points[3 * point];
      const z1 = points[3 * point + 2];
      list[point] = list[point - 1] + Math.hypot(x1 - x0, z1 - z0);
      from2[2 * piece] = i;
      from2[2 * piece + 1] = point - 1;
      from3[4 * piece] = Math.min(x0, x1);
      from3[4 * piece + 1] = Math.min(z0, z1);
      from3[4 * piece + 2] = Math.max(x0, x1);
      from3[4 * piece + 3] = Math.max(z0, z1);
    }
  }
  yield;
  const edges2 = makeEdges(city, points, list);
  const nodes2 = makeNodes(city);
  yield;
  const grid = yield* gridOf2(from3, cell, (e, t, n, r) => {
    const o = 3 * from2[2 * e + 1];
    return isGrid(points[o], points[o + 2], points[o + 3], points[o + 5], 0.1, t, n, r);
  });
  const list4 = new Uint32Array(edges2.length);
  let h = 0;
  const fn = (e) => Math.min(grid.cols - 1, Math.max(0, Math.floor((e - grid.x0) / cell)));
  const fn2 = (e) => Math.min(grid.rows - 1, Math.max(0, Math.floor((e - grid.z0) / cell)));
  const fn3 = (e, t) => Math.atan2(e, -t);
  return {
    edges: edges2,
    nodes: nodes2,
    nearest(x, z, r, yaw, fn4) {
      let c = r * r;
      let edge = -1;
      let u = 0;
      let f = 0;
      const m = fn(x);
      const h = fn2(z);
      const y = Math.ceil(r / cell) + 1;
      for (let i = 0; i <= y; i++) {
        const r = (i - 1) * cell;
        if (edge >= 0 && r > 0 && r * r > c) {
          break;
        }
        for (let r = Math.max(0, h - i); r <= Math.min(grid.rows - 1, h + i); r++) {
          const i2 = r === h - i || r === h + i;
          for (let s = m - i; s <= m + i; s += i2 || !i ? 1 : 2 * i) {
            if (!(s < 0 || s >= grid.cols)) {
              for (
                let start = grid.start[r * grid.cols + s], start2 = grid.start[r * grid.cols + s + 1];
                start < start2;
                start++
              ) {
                const item = grid.items[start];
                const from = from2[2 * item];
                const m = 3 * from2[2 * item + 1];
                const point = points[m + 3] - points[m];
                const point2 = points[m + 5] - points[m + 2];
                const x2 = x - points[m];
                const z2 = z - points[m + 2];
                const y = point * point + point2 * point2;
                let b = y > 0 ? (x2 * point + z2 * point2) / y : 0;
                b = b < 0 ? 0 : b > 1 ? 1 : b;
                const x3 = x2 - point * b;
                const z3 = z2 - point2 * b;
                const C = x3 * x3 + z3 * z3;
                if (!(C >= c || (fn4 && !fn4(edges2[from])))) {
                  c = C;
                  edge = from;
                  u = m;
                  f = b;
                }
              }
            }
          }
        }
      }
      if (edge < 0) {
        return false;
      }
      const point = points[u + 3] - points[u];
      const point2 = points[u + 5] - points[u + 2];
      const C = u / 3;
      yaw.edge = edge;
      yaw.distance = Math.sqrt(c);
      yaw.s = list[C] + (list[C + 1] - list[C]) * f;
      yaw.x = points[u] + point * f;
      yaw.y = points[u + 1] + (points[u + 4] - points[u + 1]) * f;
      yaw.z = points[u + 2] + point2 * f;
      yaw.offset = (z - yaw.z) * point - (x - yaw.x) * point2 >= 0 ? yaw.distance : -yaw.distance;
      yaw.yaw = fn3(point, point2);
      return true;
    },
    at(x, y, z, yaw) {
      const point = edges.point[x];
      const l = edges.point[x + 1] - 1;
      let point2 = point;
      let d = l;
      while (d - point2 > 1) {
        const e = (point2 + d) >> 1;
        if (list[e] <= y) {
          point2 = e;
        } else {
          d = e;
        }
      }
      const f = 3 * point2;
      const p = 3 * d;
      const m = list[d] - list[point2];
      let h = m > 0 ? (y - list[point2]) / m : 0;
      h = h < 0 ? 0 : h > 1 ? 1 : h;
      const point3 = points[p] - points[f];
      const point4 = points[p + 2] - points[f + 2];
      const distance = Math.hypot(point3, point4) || 1;
      yaw.edge = x;
      yaw.s = y;
      yaw.offset = z;
      yaw.distance = Math.abs(z);
      yaw.yaw = fn3(point3, point4);
      yaw.x = points[f] + point3 * h - (point4 / distance) * z;
      yaw.y = points[f + 1] + (points[p + 1] - points[f + 1]) * h;
      yaw.z = points[f + 2] + point4 * h + (point3 / distance) * z;
      return yaw;
    },
    within(e, t, n, list) {
      h++;
      let i = 0;
      for (let o = fn2(t - n); o <= fn2(t + n); o++) {
        for (let s = fn(e - n); s <= fn(e + n); s++) {
          for (
            let start = grid.start[o * grid.cols + s], start2 = grid.start[o * grid.cols + s + 1];
            start < start2;
            start++
          ) {
            const item = grid.items[start];
            const from = from2[2 * item];
            if (
              list4[from] === h ||
              from3[4 * item] > e + n ||
              from3[4 * item + 2] < e - n ||
              from3[4 * item + 1] > t + n ||
              from3[4 * item + 3] < t - n
            ) {
              continue;
            }
            const u = 3 * from2[2 * item + 1];
            const point = points[u + 3] - points[u];
            const point2 = points[u + 5] - points[u + 2];
            const v = e - points[u];
            const y = t - points[u + 2];
            const b = point * point + point2 * point2;
            let x = b > 0 ? (v * point + y * point2) / b : 0;
            x = x < 0 ? 0 : x > 1 ? 1 : x;
            if (!((v - point * x) ** 2 + (y - point2 * x) ** 2 > n * n)) {
              list4[from] = h;
              list[i++] = from;
            }
          }
        }
      }
      return i;
    },
  };
}
