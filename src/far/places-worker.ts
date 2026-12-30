// @ts-nocheck
import '../core/fast-hypot.ts';
import { makePacks4 } from '../world/packs.ts';
import { Fronts, doCrowns, doCrowns2 } from './crowns.ts';
import { makeReliefs } from './reliefs.ts';
import { letGoAll } from '../core/let-go.ts';
import { doPack } from './pack.ts';
import { makeWallLists } from './wall-lists.ts';
import '../core/preload.ts';
import { standIns } from './stand-ins.ts';

const postMessage = self.postMessage;
self.onmessage = async ({ data }) => {
  try {
    const t = makeReliefs(data.terrain.reliefs);
    const { square, done } = makeWallLists();
    let scenery = [];
    if (data.job === 'landmarks') {
      scenery = (await import('./scenery.ts')).scenery(t, square, ...data.share);
    } else {
      const changed = new Fronts();
      const known = await standIns();
      for (const city of await Promise.all(data.far.map(makePacks4))) {
        doCrowns(
          city.t,
          t,
          {
            notes: known,
          },
          0,
          changed,
        );
        letGoAll(city.t);
      }
      doCrowns2(changed, square);
    }
    await doPack(postMessage, done(), scenery);
  } catch (error) {
    postMessage({
      error: String(error.stack ?? error),
    });
  }
};
if (typeof WorkerGlobalScope !== 'undefined' && self.name.startsWith('~')) {
  self.postMessage('\0here');
}
