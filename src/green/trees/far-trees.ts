// @ts-nocheck
import {
  Box3,
  BufferAttribute,
  Frustum,
  IndirectStorageBufferAttribute,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  InstancedInterleavedBuffer,
  InterleavedBufferAttribute,
  Matrix4,
  Mesh,
  Vector3,
} from 'three/webgpu';
import {
  Fn,
  attribute,
  bool,
  cos,
  length,
  max,
  normalLocal,
  positionLocal,
  positionPrevious,
  saturate,
  sin,
  step,
  uniform,
  varyingProperty,
  vec3,
} from 'three/tsl';
import { xyz } from '../../core/swizzles.ts';
import { isPhone } from '../../core/quality.ts';
import { freeGeometryOf } from '../../core/free-geometry.ts';
import { propNodesValue } from '../../core/props/prop-nodes.ts';
import { drawListText } from '../../core/draw-list.ts';
import { Runs, squaresOf } from './groves.ts';
import { sizesValue2 } from './sizes.ts';
import { nodeFunctionsNumber, nodeFunctionsNumber2 } from '../../core/node-functions.ts';

const farTreesList = [
  ['position', 3, false],
  ['normal', 4, true],
  ['uv', 2, false],
  ['look', 4, true],
  ['more', 4, true],
];
const farTreesNumber2 = 1024;
const to = 90000;
let farTreesValue = null;
const frustum = new Frustum();
const matrix4 = new Matrix4();
const farTreesOf = (e) => frustum.intersectsBox(e);
export const vector3 = uniform(new Vector3());
export const doFarTrees = (camera) => {
  vector3.value.setFromMatrixPosition(camera.matrixWorld);
  farTreesValue?.(camera);
};
export function farTreesOf2(meshStandardMaterial, vector3) {
  const meshStandardMaterial2 = meshStandardMaterial.clone();
  const positionNode = meshStandardMaterial.positionNode;
  const maskNode = meshStandardMaterial.maskNode;
  const varyingProperty2 = varyingProperty('float', 'vCanopyShare');
  meshStandardMaterial2.name = 'trees.far';
  meshStandardMaterial2.positionNode = Fn((e) => {
    const attribute2 = attribute('iAt', 'vec4');
    const attribute3 = attribute('iScale', 'vec2');
    const x = attribute3.x;
    const y = attribute3.y;
    const sin2 = sin(attribute2.w).toVar();
    const cos2 = cos(attribute2.w).toVar();
    const points = length(attribute2.xyz.sub(vector3)).mul(propNodesValue);
    varyingProperty2.assign(saturate(points.sub(y).div(max(y.mul(nodeFunctionsNumber), nodeFunctionsNumber2))));
    const fn = (e) => vec3(e.x.mul(cos2).sub(e.z.mul(sin2)), e.y, e.x.mul(sin2).add(e.z.mul(cos2)));
    const f = fn(
      vec3(positionNode)
        .toVar()
        .mul(x.mul(step(0.002, varyingProperty2))),
    )
      .add(attribute2.xyz)
      .toVar();
    if (e.needsPreviousData()) {
      positionPrevious.assign(f);
    }
    positionLocal.assign(f);
    normalLocal.assign(fn(normalLocal));
    return positionLocal;
  })();
  meshStandardMaterial2.maskNode = bool(maskNode).and(xyz.lessThan(varyingProperty2));
  return meshStandardMaterial2;
}
function makeFarTrees(bytes) {
  const point = new Uint16Array(bytes.slice(0, 4).buffer);
  const tiles = new Int16Array(bytes.slice(4, 4 + point[0] * 6).buffer);
  if (point[1] !== sizesValue2.length) {
    throw Error('canopy.bin was made for other trees: run tools/trees/canopy.ts');
  }
  let n = 0;
  for (let i = 0; i < point[0]; i++) {
    n += tiles[i * 3 + 2];
  }
  const i = 4 + point[0] * 6;
  const fn = (t) => bytes.subarray(i + t * n, i + (t + 1) * n);
  return {
    n,
    tiles,
    kind: fn(0),
    x: fn(1),
    z: fn(2),
    scale: fn(3),
  };
}
export function* doFarTrees2(ctx, props, from, fn) {
  for (const [index, { bytes, from: from2 }] of from.entries()) {
    const n = makeFarTrees(bytes);
    const byKey = new Map();
    for (let i = 0, r = 0; i < n.tiles.length; i += 3) {
      for (let i2 = 0; i2 < n.tiles[i + 2]; i2++, r++) {
        if (r % 200 == 199) {
          yield;
        }
        const i2 = (n.tiles[i] + (n.x[r] + 0.5) / 256) * 128;
        const a = (n.tiles[i + 1] + (n.z[r] + 0.5) / 256) * 128;
        const o = Math.floor(i2 / farTreesNumber2) + ',' + Math.floor(a / farTreesNumber2);
        let list = byKey.get(o);
        if (!list) {
          byKey.set(o, (list = sizesValue2.map(() => [])));
        }
        list[n.kind[r]].push(
          i2,
          ctx.world.groundY(i2, a),
          a,
          ((n.x[r] * 37 + n.z[r] * 91) % 256) * 0.0245,
          n.scale[r] / 100,
        );
      }
    }
    const fn2 = (e) => 'trees.far' + index + '.' + e;
    const fn3 = (e) => ({
      to,
      parts: [fn('tree.' + e)],
    });
    for (const e of sizesValue2) {
      yield;
      props.define(
        fn2(e),
        from2 > 0
          ? [
              {
                to: from2,
                parts: [],
              },
              fn3(e),
            ]
          : [fn3(e)],
      );
    }
    for (const [e, list] of byKey) {
      yield;
      props.tile(
        'grove' + index + '/' + e,
        list.flatMap((list, index) =>
          list.length
            ? [
                {
                  prop: fn2(sizesValue2[index]),
                  at: Float32Array.from(list),
                  tint: new Uint32Array(list.length / 5).fill(16777215),
                  stays: true,
                },
              ]
            : [],
        ),
      );
    }
  }
}
export function* listFarTrees(ctx, from, fn, material) {
  const list = from.map(({ bytes }) => makeFarTrees(bytes));
  const count = sizesValue2.length;
  const webgpu = ctx.webgpu && ctx.renderer.hasFeature('indirect-first-instance');
  const { count: groups, of: groupOf } = squaresOf(list);
  const u = groups * count;
  const slotOf = (group, kind) => kind * groups + group;
  const list2 = new Uint32Array(u + 1);
  function* fn3(fn) {
    for (const [index, t] of list.entries()) {
      for (let i = 0, i2 = 0; i < t.tiles.length; i += 3) {
        const o = groupOf(t.tiles[i], t.tiles[i + 1]);
        for (let a = 0; a < t.tiles[i + 2]; a++, i2++) {
          fn(slotOf(o, t.kind[i2]), index, i, i2, o);
        }
        if (i % 24 == 0) {
          yield;
        }
      }
    }
  }
  yield* fn3((e) => {
    list2[e + 1]++;
  });
  for (let i = 0; i < u; i++) {
    list2[i + 1] += list2[i];
  }
  const p = list2[u];
  const list3 = list2.slice();
  const list4 = new Float32Array(p * 4);
  const list5 = new Float32Array(p * 2);
  const from2 = Array.from(
    {
      length: groups,
    },
    () => new Box3(),
  );
  yield* fn3((n, r, o, s, group) => {
    const c = list[r];
    const l = list3[n]++;
    const u = (c.tiles[o] + (c.x[s] + 0.5) / 256) * 128;
    const d = (c.tiles[o + 1] + (c.z[s] + 0.5) / 256) * 128;
    const groundY = ctx.world.groundY(u, d);
    list4[l * 4] = u;
    list4[l * 4 + 1] = groundY;
    list4[l * 4 + 2] = d;
    list4[l * 4 + 3] = ((c.x[s] * 37 + c.z[s] * 91) % 256) * 0.0245;
    list5[l * 2] = c.scale[s] / 100;
    list5[l * 2 + 1] = from[r].from;
    const deep = from2[group];
    deep.min.x = Math.min(deep.min.x, u);
    deep.min.y = Math.min(deep.min.y, groundY);
    deep.min.z = Math.min(deep.min.z, d);
    deep.max.x = Math.max(deep.max.x, u);
    deep.max.y = Math.max(deep.max.y, groundY);
    deep.max.z = Math.max(deep.max.z, d);
  });
  const list6 = sizesValue2.map((e) => fn('tree.' + e));
  const fn4 = (name, list, n, i) => {
    const instancedBufferGeometry = new InstancedBufferGeometry();
    const mesh = new Mesh(instancedBufferGeometry, material);
    for (const [e, n, r] of farTreesList) {
      const list2 = list.map((list) => list[e]);
      const table = new list2[0].constructor(list2.reduce((sum, list) => sum + list.length, 0));
      let s = 0;
      for (const list of list2) {
        table.set(list, s);
        s += list.length;
      }
      instancedBufferGeometry.setAttribute(e, new BufferAttribute(table, n, r));
    }
    instancedBufferGeometry.setAttribute('iAt', n);
    instancedBufferGeometry.setAttribute('iScale', i);
    mesh.name = name;
    mesh.frustumCulled = false;
    mesh.matrixAutoUpdate = false;
    mesh.receiveShadow = true;
    return mesh;
  };
  for (const e of from2) {
    e.expandByScalar(40);
  }
  const seen = new Uint8Array(groups);
  const kinds = [];
  const last = new Matrix4();
  /** Picks the runs in view; false if they are still the same. */
  const look = (camera) => {
    matrix4.multiplyMatrices(camera.projectionMatrix, matrix4.copy(camera.matrixWorld).invert());
    if (matrix4.equals(last)) {
      return false;
    }
    last.copy(matrix4);
    frustum.setFromProjectionMatrix(matrix4, camera.coordinateSystem, camera.reversedDepth);
    for (let i = 0; i < groups; i++) {
      seen[i] = +farTreesOf(from2[i]);
    }
    for (const runs of kinds) {
      runs.show(seen);
    }
    return true;
  };
  if (!webgpu) {
    return sizesValue2.flatMap((t, index) => {
      const r = list2[slotOf(0, index)];
      const i = list2[slotOf(groups, index)];
      if (i === r) {
        return [];
      }
      const table = new Float32Array((i - r + 1) * 6);
      for (let at = r, o = 6; at < i; at++, o += 6) {
        table.set(list4.subarray(at * 4, at * 4 + 4), o);
        table[o + 4] = list5[at * 2];
        table[o + 5] = list5[at * 2 + 1];
      }
      const data = new InstancedInterleavedBuffer(table, 6);
      const mesh = fn4(
        'canopy.' + t,
        [list6[index]],
        new InterleavedBufferAttribute(data, 4, 0),
        new InterleavedBufferAttribute(data, 2, 4),
      );
      const geometry = mesh.geometry;
      geometry.setIndex(new BufferAttribute(list6[index].index, 1));
      geometry.instanceCount = 1;
      const runs = new Runs(
        // Tree 0 is the one of no size.
        Uint32Array.from({ length: groups + 1 }, (_, group) => list2[slotOf(group, index)] - r + 1),
        { corners: list6[index].index.length, first: 0, base: 0 },
      );
      kinds.push(runs);
      mesh.userData[drawListText] = { draws: runs.draws, now: runs.now, stride: 6 };
      mesh.onBeforeRender = (renderer, scene, camera) => void look(camera);
      if (isPhone()) {
        geometry.computeBoundingSphere();
        freeGeometryOf(ctx.renderer).upload(geometry);
      }
      return [mesh];
    });
  }
  const mesh = fn4('canopy', list6, new InstancedBufferAttribute(list4, 4), new InstancedBufferAttribute(list5, 2));
  const geometry = mesh.geometry;
  const list7 = [];
  const list8 = [];
  const list9 = [];
  let O = 0;
  for (const e of list6) {
    list8.push(list7.length);
    list9.push(O);
    list7.push(...e.index);
    O += e.position.length / 3;
  }
  geometry.setIndex(new BufferAttribute(Uint16Array.from(list7), 1));
  const rows = groups + 1;
  const indirect = new IndirectStorageBufferAttribute(new Uint32Array(count * rows * 5), 5);
  const offsets = [];
  for (let i = 0; i < count; i++) {
    kinds.push(
      new Runs(
        list2.slice(slotOf(0, i), slotOf(groups, i) + 1),
        { corners: list6[i].index.length, first: list8[i], base: list9[i] },
        indirect.array,
        i * rows * 5,
      ),
    );
  }
  geometry.setIndirect(indirect, offsets);
  geometry.instanceCount = p / count;
  farTreesValue = (camera) => {
    if (!look(camera)) {
      return;
    }
    offsets.length = 0;
    for (const runs of kinds) {
      offsets.push(...runs.now);
    }
    indirect.needsUpdate = true;
    mesh.visible = offsets.length > 0;
  };
  return [mesh];
}
