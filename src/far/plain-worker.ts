// @ts-nocheck
import '../core/fast-hypot.ts';
import { letGo, letGoAll } from '../core/let-go.ts';
import { isPhone } from '../core/quality.ts';
import { gunzipOf2 } from '../core/gunzip.ts';
import { makePacks4 } from '../world/packs.ts';
import { Fronts, doCrowns, doCrowns2 } from './crowns.ts';
import { makeReliefs } from './reliefs.ts';
import { doPlainShapes, plainShapesOf4, plainShapesOf6, plainShapesOf7 } from './plain-shapes.ts';
import {
  doDryLand,
  dryLandOf2,
  dryLandOf3,
  dryLandOf4,
  dryLandOf5,
  makeDry,
  makeDryLand,
  makeDryLand2,
  makeDryLand3,
} from './dry-land.ts';
import { castOf, listWallLists, makeWallLists, makeWallLists4, wallListsOf4 } from './wall-lists.ts';
import { doPack } from './pack.ts';
import { FAR_AREA, index2, index3, numbersTable2, numbersValue3 } from './numbers.ts';
import { doRowTypes3 } from './row-types.ts';
import { makePlainWalls, makePlainWalls2 } from './plain-walls.ts';

const postMessage = self.postMessage;
const plainWorkerList = [];
let sectorGround = null;
let plainWorkerList2 = [Infinity, Infinity];
const plainWorkerNumber = 120;
let plainWorkerValue = null;
let plainWorkerValue2 = null;
let plainWorkerNumber2 = 8;
let resolve = null;
const makePlainWorker = () => {
  if (plainWorkerNumber2 > 0) {
    plainWorkerNumber2--;
  } else {
    return new Promise((resolve2) => {
      resolve = resolve2;
    });
  }
};
const plainWorkerOf = (shore) => Promise.all(shore.map(async (bytes) => (await makePacks4(bytes)).t));
self.onmessage = async ({ data }) => {
  try {
    switch (data.job) {
      case 'shore': {
        const t = makeReliefs(data.terrain.reliefs);
        const changed = new Fronts();
        const { square, done } = makeWallLists();
        (await Promise.all(data.shore.map(makePacks4))).forEach((city, index) => {
          doCrowns(city.t, t, null, index * 300000, changed);
          letGoAll(city.t);
        });
        doCrowns2(changed, square);
        await doPack(postMessage, done(), [], index3);
        break;
      }
      case 'opened':
        await doPack(postMessage, doRowTypes3(await gunzipOf2(data.file)), [], 0, data.file);
        break;
      case 'back':
        for await (const [bytes, left] of doPlainWorker(data.packed)) {
          let back = [];
          const r = await gunzipOf2(bytes);
          for (const t of doRowTypes3(r)) {
            if (back.length) {
              postMessage(
                {
                  back,
                  left: 1,
                },
                listWallLists(back),
              );
              await makePlainWorker();
            }
            back = castOf(t);
          }
          letGo(r, bytes);
          postMessage(
            {
              back,
              left,
            },
            listWallLists(back),
          );
          if (left) {
            await makePlainWorker();
          }
        }
        break;
      case 'next':
        if (resolve) {
          resolve();
          resolve = null;
        } else {
          plainWorkerNumber2++;
        }
        break;
      case 'survey': {
        const from = Int16Array.from(await plainWorkerOf2(data), (e) => Math.round(e / numbersValue3));
        postMessage(
          {
            map: from,
          },
          [from.buffer],
        );
        break;
      }
      case 'again': {
        const dry = dryLandOf4(plainWorkerValue2.dry);
        const coast = dryLandOf4(plainWorkerValue2.coast);
        postMessage(
          {
            dry,
            coast,
          },
          [dry.buffer, coast.buffer],
        );
        break;
      }
      case 'look': {
        const { map, packed } = data;
        plainWorkerValue = (async () => {
          for await (const [bytes] of doPlainWorker(packed)) {
            const t = await gunzipOf2(bytes);
            for (const e of doRowTypes3(t)) {
              const t = wallListsOf4(e, index2);
              const cast = t.walls.cuts[0] || t.faces.cuts[0] ? castOf(t) : [];
              letGo(...listWallLists([e]));
              if (cast[0] !== t) {
                letGo(...listWallLists([t]));
              }
              plainWorkerList.push(...cast.map(makeWallLists4));
            }
            letGo(t, bytes);
          }
          return map;
        })();
        await plainWorkerValue;
        break;
      }
      case 'ground':
        await doPlainWorker2(data);
        break;
      case 'whole':
        await (plainWorkerValue = plainWorkerOf2(data));
        break;
      case 'bare':
        plainWorkerValue2 = isPhone()
          ? {
              ...data.bare,
              dry: makeDry(data.bare.dry),
              coast: makeDry(data.bare.coast),
            }
          : data.bare;
        break;
      case 'keep':
        plainWorkerList.push(...data.squares);
        break;
      case 'drop':
        for (let i = plainWorkerList.length - 1; i >= 0; i--) {
          if (plainWorkerList[i].sector === data.sector) {
            plainWorkerList.splice(i, 1);
          }
        }
        break;
      case 'sectors':
        sectorGround = makeReliefs(data.terrain.reliefs);
        break;
      case 'sector': {
        const { sector } = data;
        try {
          const changed = new Fronts();
          const { square, done } = makeWallLists(2048);
          const { t } = await makePacks4(data.file);
          doCrowns(t, sectorGround, { notes: () => undefined }, 0, changed);
          doCrowns2(changed, square);
          const squares = Array.from(done(), (e) => ({ ...e, sector }));
          postMessage({ sector, squares }, listWallLists(squares));
        } catch (error) {
          postMessage({ sector, error: String(error.stack ?? error) });
        }
        break;
      }
      case 'sun': {
        const shade = plainShapesOf6(await plainWorkerValue, ...data.sun);
        postMessage(
          {
            shade,
          },
          [shade.buffer],
        );
        break;
      }
      case 'eye': {
        const [t, , n] = data.eye;
        const r = isPhone() && Math.hypot(t - plainWorkerList2[0], n - plainWorkerList2[1]) > plainWorkerNumber;
        if (r) {
          plainWorkerList2 = [t, n];
        }
        const seen = {
          ...makePlainWalls(await plainWorkerValue, plainWorkerList, plainWorkerValue2, ...data.eye, data.stand, data.ahead),
          ...(r
            ? {
                cast: castOf(makePlainWalls2(plainWorkerList, t, n)),
              }
            : {}),
        };
        postMessage(
          {
            seen,
          },
          [
            ...[...Object.values(seen.walls), ...Object.values(seen.faces), seen.dry.index, seen.coast.index].map((e) => e.buffer),
            ...listWallLists(seen.cast ?? []),
          ],
        );
      }
    }
  } catch (error) {
    postMessage({
      error: String(error.stack ?? error),
    });
  }
};
if (typeof WorkerGlobalScope !== 'undefined' && self.name.startsWith('~')) {
  self.postMessage('\0here');
}
async function* doPlainWorker(packed) {
  let t = packed.reduce((sum, t) => sum + t.lengths.length, 0);
  for (const { all, lengths } of packed) {
    const arrayBuffer = await all.arrayBuffer();
    let i = 0;
    for (const length of lengths) {
      yield [arrayBuffer.slice(i, (i += length)), --t];
    }
    letGo(arrayBuffer);
  }
}
async function doPlainWorker2({ terrain, shore, roads }) {
  const r = makeReliefs(terrain.reliefs);
  const i = dryLandOf2(terrain.coast, await plainWorkerOf(shore));
  const near = dryLandOf3(i, FAR_AREA);
  const wide = dryLandOf3(i, numbersTable2);
  const roads2 = dryLandOf5(roads, i);
  const ground = makeDryLand(near, wide, r, makeDryLand2(near.slice(), r), makeDryLand3(i));
  const bare = {
    position: ground.position.slice(),
    dry: ground.dry.slice(),
    coast: ground.coast.slice(),
  };
  const { square, done } = makeWallLists();
  doDryLand(i, near, r, square);
  postMessage(
    {
      ground,
      bare,
      near,
      wide,
      roads: roads2,
    },
    [roads2, near, wide, ...Object.values(ground), ...Object.values(bare)].flatMap((e) =>
      ArrayBuffer.isView(e) ? [e.buffer] : [],
    ),
  );
  await doPack(postMessage, done(), []);
}
async function plainWorkerOf2({ terrain, far, shore }) {
  const r = makeReliefs(terrain.reliefs);
  const list = dryLandOf2(terrain.coast, []);
  for (const bytes of shore) {
    list.push(...dryLandOf2([], [(await makePacks4(bytes)).t]));
  }
  const a = plainShapesOf4(makeDryLand2(dryLandOf3(list, FAR_AREA), r));
  for (const [index, bytes] of [...far, ...shore].entries()) {
    const { t } = await makePacks4(bytes);
    doCrowns(
      t,
      r,
      index < far.length
        ? {
            notes: () => undefined,
          }
        : null,
      index < far.length ? 0 : (index - far.length) * 300000,
      {
        push: (...e) => {
          doPlainShapes(a, e);
        },
      },
    );
    letGoAll(t);
  }
  const soft = plainShapesOf7(a);
  postMessage(
    {
      soft,
    },
    [soft.buffer],
  );
  return a;
}
