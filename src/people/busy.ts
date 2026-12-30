// @ts-nocheck
import { letGo } from '../core/let-go.ts';
import { BridgeKind, RoadClass } from '../world/schema.ts';
import { gridOf2 } from '../core/grid.ts';
import { pattern } from './pattern.ts';

export const busyTable = {
  Pavement: 0,
  Crossing: 1,
  Path: 2,
  Plaza: 3,
};
const cell = 64;
const busyNumber = 36;
const busyNumber2 = 8;
function makeBusy(graph) {
  const xz = [];
  const rows = [];
  const byKey = new Map();
  const yaw = {
    edge: 0,
    s: 0,
    offset: 0,
    x: 0,
    y: 0,
    z: 0,
    yaw: 0,
    distance: 0,
  };
  const list = graph.nodes.map((node) => node.edges.reduce((sum, n) => Math.max(sum, graph.edges[n].width), 0));
  const fn = (e, n) => xz.push(e, n) / 2 - 1;
  for (const edge of graph.edges) {
    if (edge.tunnel || edge.cls < RoadClass.Primary || edge.cls > RoadClass.Residential || edge.length < 14) {
      continue;
    }
    const list2 = {
      [-1]: edge.walkLeft || 3,
      1: edge.walkRight || 3,
    };
    const c = Math.min(edge.length * 0.4, list[edge.from] / 2 + 2.2);
    const l = Math.max(edge.length * 0.6, edge.length - list[edge.to] / 2 - 2.2);
    const list3 = {};
    for (const r of [-1, 1]) {
      const z = r * (edge.width / 2 + list2[r] / 2);
      const d = Math.max(1, Math.round((l - c) / 40));
      let f = -1;
      for (let i = 0; i <= d; i++) {
        graph.at(edge.index, c + ((l - c) * i) / d, z, yaw);
        const m = fn(yaw.x, yaw.z);
        if (i) {
          rows.push(f, m, list2[r] * 100, busyTable.Pavement, -1);
        } else {
          list3[r] = [m, m];
        }
        f = m;
      }
      list3[r][1] = f;
    }
    for (const [a, o] of [
      [edge.from, 0],
      [edge.to, 1],
    ]) {
      graph.at(edge.index, o ? l : c, 0, yaw);
      const node = graph.nodes[a];
      const f = o ? -1 : 1;
      let list = byKey.get(a);
      if (!list) {
        byKey.set(a, (list = []));
      }
      list.push({
        angle: Math.atan2(yaw.x - node.x, -(yaw.z - node.z)),
        left: list3[-f][o],
        right: list3[f][o],
        wide: Math.min(list2[-1], list2[1]),
      });
      rows.push(list3[-1][o], list3[1][o], 320, busyTable.Crossing, a);
    }
  }
  for (const value of byKey.values()) {
    value.sort((a, b) => a.angle - b.angle);
    if (value.length > 1) {
      value.forEach((side, index) => {
        const i = value[(index + 1) % value.length];
        rows.push(side.right, i.left, Math.min(side.wide, i.wide) * 100, busyTable.Pavement, -1);
      });
    }
  }
  return {
    xz,
    rows,
    up: new Map(),
    busy: new Map(),
  };
}
function* makeBusy2(walked, groundY) {
  const { walkNodes, walkEdges, decks, deckPoints } = walked.t;
  const xz = Array(walkNodes.rows * 2);
  const rows = [];
  const up = new Map();
  const list = Array(walkNodes.rows).fill(0);
  const list2 = Array(walkNodes.rows).fill(0);
  for (let i = 0; i < xz.length; i++) {
    xz[i] = walkNodes.xz[i] / 100;
  }
  const list3 = [];
  const list4 = [];
  const busy = new Map();
  const fn = (e, t, n) => {
    let r = -1;
    for (const [i, a, m] of e) {
      if (r < 0) {
        r = xz.push(i, m) / 2 - 1;
        up.set(r, a);
        list[r] = 0;
        continue;
      }
      const e = xz[2 * r];
      const h = xz[2 * r + 1];
      const g = up.get(r);
      const distance = Math.hypot(i - e, m - h);
      const distance2 = Math.ceil(distance / busyNumber);
      if (!(distance < 0.3)) {
        list3.push(e, h, i, m, t / 2 + 0.6);
        list4.push(Math.min(e, i) - 6, Math.min(h, m) - 6, Math.max(e, i) + 6, Math.max(h, m) + 6);
        for (let i2 = 1; i2 <= distance2; i2++) {
          const f = xz.push(e + ((i - e) * i2) / distance2, h + ((m - h) * i2) / distance2) / 2 - 1;
          up.set(f, g + ((a - g) * i2) / distance2);
          list[f] = 1;
          list[r]++;
          list2[f] = r;
          list2[r] = f;
          busy.set(rows.push(r, f, Math.max(120, t * 100 - 60), busyTable.Path, -1) / 5 - 1, n);
          r = f;
        }
      }
    }
  };
  for (let i = 0; i < decks.rows; i++) {
    if (!(
      (decks.kind[i] !== BridgeKind.Foot && decks.kind[i] !== BridgeKind.Park) ||
      pattern.test(walked.strings[decks.name[i]])
    )) {
      fn(
        Array.from(
          {
            length: decks.point[i + 1] - decks.point[i],
          },
          (_, index) => {
            const r = 3 * (decks.point[i] + index);
            return [deckPoints.xyz[r] / 100, deckPoints.xyz[r + 1] / 100, deckPoints.xyz[r + 2] / 100];
          },
        ),
        decks.width[i] / 100,
        0.45,
      );
    }
  }
  const grid = yield* gridOf2(Float32Array.from(list4), cell);
  const fn2 = (e, t) => {
    const n = Math.floor((e - grid.x0) / cell);
    const r = Math.floor((t - grid.z0) / cell);
    if (n < 0 || r < 0 || n >= grid.cols || r >= grid.rows) {
      return false;
    }
    for (let start = grid.start[r * grid.cols + n]; start < grid.start[r * grid.cols + n + 1]; start++) {
      const n = 5 * grid.items[start];
      const r = list3[n + 2] - list3[n];
      const a = list3[n + 3] - list3[n + 1];
      const o = Math.min(1, Math.max(0, ((e - list3[n]) * r + (t - list3[n + 1]) * a) / (r * r + a * a)));
      if (Math.hypot(list3[n] + r * o - e, list3[n + 1] + a * o - t) < list3[n + 4]) {
        return true;
      }
    }
    return false;
  };
  for (let i = 0; i < walkEdges.rows; i++) {
    if ((i & 255) == 255) {
      yield;
    }
    const from = walkEdges.from[i];
    const n = walkEdges.to[i];
    if (
      walkEdges.kind[i] > busyTable.Crossing &&
      fn2(xz[2 * from], xz[2 * from + 1]) &&
      fn2(xz[2 * n], xz[2 * n + 1]) &&
      fn2((xz[2 * from] + xz[2 * n]) / 2, (xz[2 * from + 1] + xz[2 * n + 1]) / 2)
    ) {
      continue;
    }
    const i2 = xz[2 * n] - xz[2 * from];
    const a = xz[2 * n + 1] - xz[2 * from + 1];
    const c = walkEdges.kind[i] === busyTable.Crossing ? 1 : Math.ceil(Math.hypot(i2, a) / busyNumber) || 1;
    list[from]++;
    list[n]++;
    list2[from] = n;
    list2[n] = from;
    for (let i3 = 1, from2 = from; i3 <= c; i3++) {
      const d = i3 === c ? n : xz.push(xz[2 * from] + (i2 * i3) / c, xz[2 * from + 1] + (a * i3) / c) / 2 - 1;
      rows.push(from2, d, walkEdges.width[i], walkEdges.kind[i], walkEdges.node[i] - 1);
      from2 = d;
    }
  }
  const count = xz.length / 2;
  const byKey = new Map();
  const fn3 = (e, t) => Math.floor(e / busyNumber2) * 65536 + Math.floor(t / busyNumber2);
  for (let i = 0; i < count; i++) {
    if ((i & 1023) == 1023) {
      yield;
    }
    if (list[i] === 1) {
      for (let t = -1; t <= 1; t++) {
        for (let n = -1; n <= 1; n++) {
          byKey.set(fn3(xz[2 * i] + t * busyNumber2, xz[2 * i + 1] + n * busyNumber2), []);
        }
      }
    }
  }
  for (let i = 0; i < count; i++) {
    if ((i & 2047) == 2047) {
      yield;
    }
    byKey.get(fn3(xz[2 * i], xz[2 * i + 1]))?.push(i);
  }
  for (let i = 0; i < count; i++) {
    if ((i & 255) == 255) {
      yield;
    }
    if (list[i] !== 1) {
      continue;
    }
    const n = xz[2 * i];
    const r = xz[2 * i + 1];
    const i2 = xz[2 * list2[i]] - n;
    const a = xz[2 * list2[i] + 1] - r;
    const distance = Math.hypot(i2, a) || 1;
    let distance2 = busyNumber2;
    let p = -1;
    for (let s = -1; s <= 1; s++) {
      for (let l = -1; l <= 1; l++) {
        for (const m of byKey.get(fn3(n + s * busyNumber2, r + l * busyNumber2)) ?? []) {
          const s = xz[2 * m] - n;
          const l = xz[2 * m + 1] - r;
          const distance3 = Math.hypot(s, l);
          if (!(
            Math.abs((up.get(i) ?? groundY(n, r)) - (up.get(m) ?? groundY(xz[2 * m], xz[2 * m + 1]))) > 2.2 ||
            m === i ||
            m === list2[i] ||
            distance3 >= distance2 ||
            s * i2 + l * a > 0.5 * distance3 * distance
          )) {
            distance2 = distance3;
            p = m;
          }
        }
      }
    }
    if (p >= 0) {
      rows.push(i, p, 240, busyTable.Crossing, -1);
    }
  }
  return {
    xz,
    rows,
    up,
    busy,
  };
}
export function* makeBusy3(walked, graph, groundY) {
  const { xz, rows, up, busy } = walked.t.walkEdges.rows ? yield* makeBusy2(walked, groundY) : makeBusy(graph);
  const count = rows.length / 5;
  const count2 = xz.length / 2;
  const x = new Float32Array(count2);
  const z = new Float32Array(count2);
  for (let i = 0; i < count2; i++) {
    if ((i & 4095) == 4095) {
      yield;
    }
    x[i] = xz[2 * i];
    z[i] = xz[2 * i + 1];
  }
  const from = new Uint32Array(count);
  const to = new Uint32Array(count);
  const length = new Float32Array(count);
  const half = new Float32Array(count);
  const kind = new Uint8Array(count);
  const node = new Int32Array(count);
  const up2 = new Float32Array(count2).fill(NaN);
  for (const [e, t] of up) {
    up2[e] = t;
  }
  const first = new Uint32Array(count2 + 2);
  const list = new Uint32Array(count * 2);
  const from2 = new Float32Array(count * 4);
  yield;
  for (let i = 0; i < count; i++) {
    if ((i & 1023) == 1023) {
      yield;
    }
    const from3 = (from[i] = rows[5 * i]);
    const row = (to[i] = rows[5 * i + 1]);
    half[i] = Math.max(0.7, rows[5 * i + 2] / 200);
    kind[i] = rows[5 * i + 3];
    node[i] = rows[5 * i + 4];
    length[i] = Math.max(0.01, Math.hypot(x[row] - x[from3], z[row] - z[from3]));
    first[from3 + 2]++;
    first[row + 2]++;
    from2[4 * i] = Math.min(x[from3], x[row]);
    from2[4 * i + 1] = Math.min(z[from3], z[row]);
    from2[4 * i + 2] = Math.max(x[from3], x[row]);
    from2[4 * i + 3] = Math.max(z[from3], z[row]);
  }
  yield;
  for (let i = 2; i < first.length; i++) {
    first[i] += first[i - 1];
  }
  yield;
  for (let i = 0; i < count; i++) {
    if ((i & 4095) == 4095) {
      yield;
    }
    list[first[from[i] + 1]++] = i;
    list[first[to[i] + 1]++] = i;
  }
  const grid = yield* gridOf2(from2, cell);
  // The boxes are worked out again from the ends when asked for: kept, they are the largest list here.
  letGo(from2);
  const list2 = new Uint32Array(count);
  let C = 0;
  return {
    count,
    from,
    to,
    x,
    z,
    length,
    half,
    kind,
    node,
    up: up2,
    busy,
    first,
    list,
    near(e, t, n, list) {
      C++;
      let i = 0;
      const a = Math.max(0, Math.floor((e - n - grid.x0) / cell));
      const cols = Math.min(grid.cols - 1, Math.floor((e + n - grid.x0) / cell));
      const s = Math.max(0, Math.floor((t - n - grid.z0) / cell));
      const rows = Math.min(grid.rows - 1, Math.floor((t + n - grid.z0) / cell));
      for (let l = s; l <= rows; l++) {
        for (let s = a; s <= cols; s++) {
          for (
            let start = grid.start[l * grid.cols + s], start2 = grid.start[l * grid.cols + s + 1];
            start < start2;
            start++
          ) {
            const item = grid.items[start];
            if (list2[item] === C || i === list.length) {
              continue;
            }
            list2[item] = C;
            const x0 = x[from[item]];
            const z0 = z[from[item]];
            const x1 = x[to[item]];
            const z1 = z[to[item]];
            const s = Math.max(Math.min(x0, x1) - e, 0, e - Math.max(x0, x1));
            const c = Math.max(Math.min(z0, z1) - t, 0, t - Math.max(z0, z1));
            if (s * s + c * c <= n * n) {
              list[i++] = item;
            }
          }
        }
      }
      return i;
    },
  };
}
