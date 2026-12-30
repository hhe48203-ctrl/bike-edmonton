// @ts-nocheck
import workerUrl from './pack-worker.ts?worker&url';
import { workerOf } from '../core/worker-of.ts';
import { gunzipOf2 } from '../core/gunzip.ts';
import { schema, schema2, schema3 } from './schema.ts';
import { letGo } from '../core/let-go.ts';
import { isPhone, workerName } from '../core/quality.ts';
import { getGaps } from '../places/gaps.ts';
import { groundHeightOf, makeAreas, size } from '../street/ground-height.ts';
import { makeCuts } from './cuts.ts';
import { facesOf2 } from './faces.ts';
import { solidsOf3 } from '../core/solids.ts';
import { settleHouses } from '../buildings/settle.ts';
import { makeFile } from './world-file.ts';

const packsNumber = 4;
export const makePacks = async (bytes) => new Uint8Array(await gunzipOf2(bytes));
const packsNumber2 = 2000;
export function packsOf(y, px, pz, x, z) {
  const a = Math.min(7, Math.max(0, Math.floor((x - px) / 128)));
  const o = Math.min(7, Math.max(0, Math.floor((z - pz) / 128)));
  return groundHeightOf(y, o * 8 + a, x - px - a * 128, z - pz - o * 128);
}
function makePacks2(file) {
  const px = file.header.px;
  const pz = file.header.pz;
  const px2 = px * size;
  const pz2 = pz * size;
  const groundY = (x, z) => packsOf(file.t.terrain.y, px2, pz2, x, z);
  settleHouses(file.t, groundY);
  return {
    px,
    pz,
    file,
    faces: facesOf2(file.t),
    cuts: makeCuts(file.t, file.tiles.cuts),
    areas: makeAreas(file.t, px2, pz2, size, undefined, isPhone() ? packsNumber : undefined),
    solids: solidsOf3(file.t, groundY),
  };
}
export async function packsOf2(bytes) {
  const t = await makePacks(bytes);
  const file = makeFile(t, schema);
  letGo(t);
  return makePacks2(file);
}
export async function makePacks3(bytes) {
  const { strings, t } = makeFile(await makePacks(bytes), schema2);
  return {
    strings,
    t,
  };
}
export async function makePacks4(bytes) {
  const t = await makePacks(bytes);
  const { strings, t: t2 } = makeFile(t, schema3);
  letGo(t);
  return {
    strings,
    t: t2,
  };
}
export function packsOf3(pack, t = new Set()) {
  if (ArrayBuffer.isView(pack)) {
    t.add(pack.buffer);
  } else if (pack && typeof pack == 'object') {
    for (const pack2 of Object.values(pack)) {
      packsOf3(pack2, t);
    }
  }
  return t;
}
export function makePacks5(fn) {
  const byKey = new Map();
  let worker = null;
  let id = 0;
  let i;
  function fn2() {
    const worker2 = workerOf(workerUrl, {
      type: 'module',
      name: workerName('map'),
    });
    worker2.postMessage({
      gaps: getGaps(),
    });
    worker2.onmessage = ({ data }) => {
      const a = byKey.get(data.id);
      byKey.delete(data.id);
      if (data.pack) {
        a?.resolve(data.pack);
      } else {
        a?.reject(Error(data.error));
      }
      clearTimeout(i);
      if (isPhone() && !byKey.size) {
        i = setTimeout(() => {
          if (!byKey.size && worker === worker2) {
            worker2.terminate();
            worker = null;
          }
        }, packsNumber2);
      }
    };
    worker2.onerror = (event) => {
      event.preventDefault();
      if (worker === worker2) {
        worker = null;
      }
      worker2.terminate();
      for (const value of byKey.values()) {
        value.reject(Error('the map worker failed: ' + (event.message || 'its script did not load')));
      }
      byKey.clear();
    };
    return worker2;
  }
  return async (i) => {
    let bytes = null;
    for (let i2 = 0; !bytes; i2++) {
      try {
        bytes = await fn(i.file);
      } catch (error) {
        if (i2 === 3) {
          throw error;
        }
        await new Promise((resolve) => setTimeout(resolve, 400 << i2));
      }
    }
    return new Promise((resolve, reject) => {
      byKey.set(++id, {
        resolve,
        reject,
      });
      worker ??= fn2();
      worker.postMessage(
        {
          id,
          bytes,
        },
        [bytes],
      );
    });
  };
}
