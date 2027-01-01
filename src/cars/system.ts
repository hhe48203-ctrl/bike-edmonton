// @ts-nocheck
import { BufferGeometry, Euler, Matrix4, Quaternion, Vector3 } from 'three/webgpu';
import { from as from2 } from './mover.ts';
import { modelOf } from './model.ts';
import { materialOf3 } from './material.ts';
import { from, kindsList } from './kinds.ts';
import { tintOf } from './colours.ts';
import { doCars } from './cars.ts';
import { makeTaxis, taxiPicture } from './taxi.ts';
import { packingOf } from './packing.ts';
import { edmonton } from '../cities/edmonton.ts';
import { makeProp } from '../core/props/levels-of-detail.ts';
import { breathe } from '../core/work.ts';

const systemText = 'cars/close.bin';
const systemText2 = 'cars/bodies.bin';
const need = 'cars/skins.avif';
const systemList = [9, 24, 58, 130, 250, 560];
const systemList2 = [11, 30, 72, 170, 330, 1000];
const promise = new Set(['refuse', 'fire', 'bus', 'ambulance', 'box', 'panelvan', 'service']);
const listSystem = (e, list, material) =>
  list.map((geometry, index) => ({
    to: (promise.has(e) ? systemList2 : systemList)[systemList.length - list.length + index],
    parts: [
      {
        geometry,
        material,
        shadow: 'all',
      },
    ],
  }));
const listSystem2 = (name, t, material) =>
  listSystem(name, t, material).map(({ to, parts: [mesh] }) => ({
    to,
    parts: listSystem3(mesh.geometry).map((geometry) => ({
      ...mesh,
      geometry,
    })),
  }));
const systemList3 = [];
const systemValue = new Int32Array(160).fill(-1);
const systemValue2 = new Int32Array(160).fill(-1);
const systemValue3 = new Int32Array(160).fill(-1);
const systemArray = new Float64Array(160);
const systemArray2 = new Float32Array(160);
const systemList4 = [];
const matrix4 = new Matrix4();
const vector3 = new Vector3();
const quaternion = new Quaternion();
const euler = new Euler(0, 0, 0, 'YXZ');
const vector3_2 = new Vector3(1, 1, 1);
const scale = new Matrix4().makeScale(0, 0, 0);
const systemNumber = 48;
let open = false;
export const system = {
  name: 'cars',
  needs: [systemText, systemText2, need],
  async start(ctx) {
    ctx.bus.on('shown', () => {
      open = true;
    });
    const t = ctx.quality.tier === 'phone';
    const [backend, backend2, i] = await Promise.all([
      t ? null : ctx.files.bytes(systemText).then(modelOf),
      ctx.files.bytes(systemText2).then(modelOf),
      ctx.files.texture(need, {
        srgb: true,
        layers: 21,
      }),
    ]);
    if (backend) {
      for (const [e, voice] of backend2) {
        voice.unshift(...backend.get(e));
      }
    }
    await breathe();
    makeTaxis(backend2);
    await breathe();
    const taxis = taxiPicture(t);
    await breathe();
    ctx.materials.make('cars.parked', () => materialOf3(ctx, i, taxis, false));
    ctx.materials.make('cars.moving', () => materialOf3(ctx, i, taxis, true));
    const material = ctx.materials.get('cars.parked');
    const material2 = ctx.materials.get('cars.moving');
    for (const t of new Set([
      ...kindsList.map((e) => e[0]),
      'cab',
      'cabhatch',
      'cabvan',
      'bus',
      'ambulance',
      'fire',
      'refuse',
    ])) {
      ctx.props.define('car.' + t, listSystem(t, backend2.get(t), material));
    }
    await breathe();
    for (const [index, n] of from.entries()) {
      const count = Math.min(systemNumber, 160);
      systemList3[index] = ctx.props.moving(
        'moving.' + n.name,
        n.kind === 'bus' && edmonton.bus
          ? makeProp(ctx, 'moving.' + n.name, edmonton.bus, [45, 160, 1000])
          : listSystem2(n.name, backend2.get(n.name), material2),
        count,
      );
      systemList3[index].count = 0;
      systemList4[index] = Array.from(
        {
          length: count,
        },
        (_, index) => count - 1 - index,
      );
    }
  },
  frame(e, ctx) {
    const option = ctx.options.get('parade');
    if (option) {
      doCars(ctx, option);
    }
    for (let i = 0; i < 160; i++) {
      const from3 = from2[i];
      const n = from3.mover !== null && (open || !edmonton.bus || from[from3.model].kind !== 'bus');
      if (systemValue2[i] >= 0 && (!n || systemValue2[i] !== from3.model || systemValue3[i] !== from3.turn)) {
        systemList3[systemValue2[i]].set(systemValue[i], scale);
        systemList4[systemValue2[i]].push(systemValue[i]);
        systemValue2[i] = -1;
      }
      if (!n) {
        continue;
      }
      const r = systemList3[from3.model];
      if (r) {
        if (systemValue2[i] < 0) {
          const n = systemList4[from3.model].pop();
          if (n === undefined) {
            continue;
          }
          systemValue2[i] = from3.model;
          systemValue3[i] = from3.turn;
          systemValue[i] = n;
          if (r.count <= n) {
            for (let count = r.count; count < n; count++) {
              r.set(count, scale);
            }
            r.count = n + 1;
          }
          r.jump(n);
          systemArray[i] = tintOf(from[from3.model].name, (from3.seed * 7.13) % 1);
          const i2 = (from3.seed * 31.7) % 1;
          systemArray2[i] =
            from[from3.model].kind === 'car' || from[from3.model].kind === 'taxi' ? i2 * i2 * 0.7 : 0.3 + 0.6 * i2;
        }
        vector3.set(from3.x, from3.y, from3.z);
        quaternion.setFromEuler(euler.set(from3.pitch, -from3.yaw, -from3.roll));
        matrix4.compose(vector3, quaternion, vector3_2);
        if (edmonton.bus && from[from3.model].kind === 'bus') {
          r.set(systemValue[i], matrix4);
          continue;
        }
        r.set(
          systemValue[i],
          matrix4,
          systemArray[i],
          from3.rolled,
          packingOf(from3.braking, from3.signal, from3.siren, from3.steer, systemArray2[i]),
        );
      }
    }
    for (let i = 0; i < systemList3.length; i++) {
      systemList3[i].commit();
    }
  },
};
function listSystem3(geometry) {
  const array = geometry.getIndex().array;
  const attribute = geometry.getAttribute('axle');
  const list = [[], []];
  for (let i = 0; i < array.length; i += 3) {
    list[+(attribute.getY(array[i]) > 0)].push(array[i], array[i + 1], array[i + 2]);
  }
  return list.flatMap((list, index) => {
    if (!list.length) {
      return [];
    }
    const geometry2 = new BufferGeometry();
    for (const [key, attribute] of Object.entries(geometry.attributes)) {
      geometry2.setAttribute(key, attribute);
    }
    geometry2.setIndex(list);
    if (index) {
      geometry2.userData.moves = 0.9;
    }
    geometry2.boundingBox = geometry.boundingBox;
    geometry2.boundingSphere = geometry.boundingSphere;
    return [geometry2];
  });
}
