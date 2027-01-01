// @ts-nocheck
import workerUrl from './shape-worker.ts?worker&url';
import { BufferAttribute, BufferGeometry } from 'three/webgpu';
import { workerOf } from '../../core/worker-of.ts';
import { makeProp } from '../../core/props/levels-of-detail.ts';
import '../../core/props/prop-nodes.ts';
import { Kinds2 } from '../../core/cull/kinds.ts';
import { workerName } from '../../core/quality.ts';
import { inSlices, inTurns } from '../../core/work.ts';
import { doFarTrees, doFarTrees2, farTreesOf2, listFarTrees, vector3 } from './far-trees.ts';
import { materialOf4 } from './material.ts';
import { farSize } from './far.ts';
import { leafCardsTable } from './leaf-cards.ts';
import { Litter } from './litter.ts';
import { makeKeys } from './keys.ts';
import { makeShape, shapeList } from './shape.ts';
import { gunzipOf } from '../../core/gunzip.ts';
import { nodeFunctionsNumber } from '../../core/node-functions.ts';

let systemValue;
const to = 19;
const to2 = 44;
const to3 = 85;
const systemNumber = 210;
const needs = [
  'green/trees.bin',
  'green/sprays.avif',
  'green/sprays-n.avif',
  'green/bark.avif',
  'green/bark-n.avif',
  'green/far.avif',
  'green/far-more.avif',
  'green/canopy.bin',
];
const makeSystem = (caster) => ({
  ...caster,
  look: caster.look.map((e, index) => (index % 4 ? e : e === 200 ? 201 : e + 100)),
});
export const system = {
  name: 'trees',
  needs,
  async start(ctx) {
    const { files, props, materials, quality } = ctx;
    const bytes = files
      .bytes(needs[0])
      .then(systemOf)
      .then(async (bytes) => {
        const t = makeShape(bytes);
        return [t, await makeSystem3(bytes, t)];
      });
    const [[tenement, list], sprays, spraysMore, bark, barkMore, far, farMore] = await Promise.all([
      bytes,
      files.texture(needs[1], {
        srgb: true,
        cover: true,
      }),
      files.texture(needs[2]),
      files.texture(needs[3], {
        srgb: true,
        repeat: true,
        layers: shapeList.length,
      }),
      files.texture(needs[4], {
        repeat: true,
        layers: shapeList.length,
      }),
      files.texture(needs[5], {
        srgb: true,
        cover: true,
      }),
      files.texture(needs[6]),
    ]);
    const [bytes2, bytes3] = await Promise.all([
      files.bytes(needs[7]).then(systemOf),
      files.bytes('far/trees.bin').then(systemOf, () => null),
    ]);
    materials.make('trees', (ctx) =>
      materialOf4(
        ctx,
        {
          sprays,
          spraysMore,
          bark,
          barkMore,
          far,
          farMore,
        },
        undefined,
        true,
      ),
    );
    const material = materials.get('trees');
    const to4 = (quality.middle * systemNumber) / quality.props / (1 + nodeFunctionsNumber) - 4;
    doSystem(ctx, 'tree.guard', 0.75);
    doSystem(ctx, 'tree.guardLong', 1.2);
    for (const key of Object.keys(leafCardsTable)) {
      props.define('litter.' + key, [
        {
          to: 9,
          parts: [
            {
              geometry: geometryOf(makeKeys(key, 0)),
              material,
              shadow: 'near',
            },
          ],
        },
        {
          to: 34,
          parts: [
            {
              geometry: geometryOf(makeKeys(key, 1)),
              material,
              shadow: 'none',
            },
          ],
        },
      ]);
    }
    await inSlices(
      (function* () {
        for (const [index, head] of tenement.heads.entries()) {
          yield;
          const { near, street, block, caster } = list[index];
          const geometry = near && geometryOf(near);
          const geometry2 = geometryOf(street);
          if (!block || !caster) {
            if (geometry) {
              props.define(head.name, [
                {
                  to: 14,
                  parts: [
                    {
                      geometry,
                      material,
                      shadow: 'near',
                    },
                  ],
                },
                {
                  to: 130,
                  parts: [
                    {
                      geometry: geometry2,
                      material,
                      shadow: 'near',
                    },
                  ],
                },
              ]);
            }
            continue;
          }
          yield;
          const geometry3 = geometryOf(makeSystem(caster));
          const d = [
            ...(geometry
              ? [
                  {
                    to,
                    parts: [
                      {
                        geometry,
                        material,
                        shadow: 'none',
                      },
                      {
                        geometry: geometry3,
                        material,
                      },
                    ],
                  },
                ]
              : []),
            {
              to: to2,
              parts: [
                {
                  geometry: geometry2,
                  material,
                  shadow: 'none',
                },
                {
                  geometry: geometry3,
                  material,
                },
              ],
            },
            {
              to: to3,
              parts: [
                {
                  geometry: geometryOf(block),
                  material,
                  shadow: 'none',
                },
                {
                  geometry: geometryOf(makeSystem(makeSystem2(head, index))),
                  material,
                },
              ],
            },
            {
              to: to4,
              parts: [
                {
                  geometry: geometryOf(makeSystem2(head, index)),
                  material,
                },
              ],
            },
          ];
          yield;
          props.define('tree.' + head.name, d);
        }
        list.length = 0;
      })(),
    );
    systemValue = new Litter(ctx, sprays);
    const byKey = new Map(tenement.heads.map((head, index) => ['tree.' + head.name, [head, index]]));
    const middles = [
      {
        bytes: bytes2,
        from: to4,
      },
      ...(bytes3
        ? [
            {
              bytes: bytes3,
              from: 0,
            },
          ]
        : []),
    ];
    if (Kinds2.here) {
      await inSlices(
        doFarTrees2(ctx, props, middles, (e) => ({
          geometry: geometryOf(makeSystem2(...byKey.get(e))),
          material,
          shadow: 'none',
        })),
      );
    } else {
      materials.make('trees.far', (ctx) =>
        farTreesOf2(
          materialOf4(
            ctx,
            {
              sprays,
              spraysMore,
              bark,
              barkMore,
              far,
              farMore,
            },
            vector3,
          ),
          vector3,
        ),
      );
      const canopy = await inTurns(
        listFarTrees(ctx, middles, (e) => makeSystem2(...byKey.get(e)), materials.get('trees.far')),
      );
      for (const t of canopy) {
        ctx.scene.add(t);
      }
    }
  },
  frame(e, ctx) {
    doFarTrees(ctx.camera);
    systemValue?.frame(e, ctx);
  },
  tile(e, t) {
    systemValue?.tile(e, t);
  },
};
function geometryOf(near) {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(near.position, 3));
  geometry.setAttribute('normal', new BufferAttribute(near.normal, 4, true));
  geometry.setAttribute('uv', new BufferAttribute(near.uv, 2));
  geometry.setAttribute('look', new BufferAttribute(near.look, 4, true));
  geometry.setAttribute('more', new BufferAttribute(near.more, 4, true));
  geometry.setIndex(new BufferAttribute(near.index, 1));
  return geometry;
}
function makeSystem2(head, index) {
  const farSize2 = farSize(head) / 2;
  const high = head.high / 2;
  return {
    position: new Float32Array([
      -farSize2,
      high - farSize2,
      0,
      farSize2,
      high - farSize2,
      0,
      farSize2,
      high + farSize2,
      0,
      -farSize2,
      high + farSize2,
      0,
    ]),
    normal: new Int8Array([0, 0, 127, 0, 0, 0, 127, 0, 0, 0, 127, 0, 0, 0, 127, 0]),
    uv: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]),
    look: new Uint8Array([0, 1, 2, 3].flatMap(() => [200, 255, 0, 0])),
    more: new Uint8Array([0, 1, 2, 3].flatMap(() => [index, 0, 0, 0])),
    index: new Uint32Array([0, 1, 2, 0, 2, 3]),
  };
}
function doSystem(ctx, text, n) {
  ctx.props.define(
    text,
    makeProp(
      ctx,
      text,
      (out, t) => {
        const out2 = out.use({
          surface: 'iron.painted',
          tint: [30, 32, 30],
          wear: 0.45,
        });
        const i = -0.56;
        const a = 0.46;
        const o = n - 0.05;
        const s = 0.46;
        const list = [
          [-o, 0, a],
          [-o, 0, i],
          [o, 0, i],
          [o, 0, a],
        ];
        for (const e of t ? [s] : [0.1, s]) {
          for (let i = 0; i < 3; i++) {
            out2.tube(
              [
                [list[i][0], e, list[i][2]],
                [list[i + 1][0], e, list[i + 1][2]],
              ],
              0.011,
              t ? 3 : 5,
            );
          }
        }
        for (const [e, , n] of list) {
          out2.tube(
            [
              [e, -0.03, n],
              [e, 0.5, n],
            ],
            0.015,
            t ? 3 : 6,
          );
        }
        if (!t) {
          for (let i = 0; i < 3; i++) {
            const [t, , n] = list[i];
            const [i2, , a] = list[i + 1];
            const distance = Math.hypot(i2 - t, a - n);
            const distance2 = Math.round(distance / 0.17);
            for (let i = 0; i < distance2; i++) {
              const fn = (r, o) => [t + ((i2 - t) * (i + r)) / distance2, o, n + ((a - n) * (i + r)) / distance2];
              out2.tube([fn(0.5, 0), fn(0.5, s)], 0.006, 3);
              if (i < distance2 - 1) {
                out2.tube([fn(0.5, s), fn(0.64, 0.515), fn(1, 0.54), fn(1.36, 0.515), fn(1.5, s)], 0.006, 3);
              }
            }
          }
        }
      },
      [16, 70],
      [0, 1],
    ),
  );
}
async function systemOf(bytes) {
  const point = new Uint8Array(bytes, 0, 2);
  return point[0] !== 31 || point[1] !== 139 ? new Uint8Array(bytes) : new Uint8Array(await gunzipOf(bytes, 'gzip'));
}
function makeSystem3(bytes, { heads }) {
  return new Promise((resolve, reject) => {
    const worker = workerOf(workerUrl, {
      type: 'module',
      name: workerName('trees'),
    });
    const list = [];
    let count = heads.length;
    worker.onmessage = (pen) => {
      list[pen.data.i] = pen.data.grown;
      if (!--count) {
        worker.terminate();
        resolve(list);
      }
    };
    worker.onerror = (error) => {
      worker.terminate();
      reject(Error('the trees were not shaped: ' + (error.message || 'no script')));
    };
    worker.postMessage(bytes);
  });
}
