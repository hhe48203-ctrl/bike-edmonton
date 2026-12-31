// @ts-nocheck
import { Vector3 } from 'three/webgpu';
import { breathe, runToEnd } from './work.ts';

export const loading = {
  version: 0,
  warming: false,
  making: 0,
  made: 0,
  left: 0,
  boxes: [],
  changed(e, t, n, r, i, a) {
    this.version++;
    if (this.boxes.length < 6000) {
      this.boxes.push(e, t, n, r, i, a);
    }
  },
};
export const loadingTable = {
  side: new Vector3(1, 0, 0),
  rise: new Vector3(0, 0, -1),
  turns: 0,
  pieces: Array.from(
    {
      length: 12,
    },
    () => ({
      on: false,
      fine: 'near',
      left: 0,
      right: 0,
      low: 0,
      high: 0,
    }),
  ),
};
export const loadingTable2 = {
  leaf: 1,
  decal: 2,
  glass: 3,
  sign: 4,
  glow: 5,
  water: 6,
  clear: 7,
};
export function makeBus() {
  const byKey = new Map();
  let list = [];
  let replay = null;
  let isTelling = false;
  const fn = (e, t) => {
    try {
      e.hear(t);
    } catch (error) {
      console.error(error);
    }
  };
  function* replayOf(list2) {
    for (const [index, { type, e }] of list2.entries()) {
      for (const unit of [...(byKey.get(type) ?? [])]) {
        if (unit.since > index && !unit.live) {
          fn(unit, e);
          yield;
        }
      }
    }
  }
  function runReplay() {
    if (replay && !isTelling) {
      const rest = replay;
      replay = null;
      runToEnd(rest);
    }
  }
  return {
    on(n, hear) {
      let list2 = byKey.get(n);
      if (!list2) {
        byKey.set(n, (list2 = []));
      }
      const a = {
        hear,
        since: list?.length ?? 0,
        live: false,
      };
      list2.push(a);
      return () => {
        const index = list2.indexOf(a);
        if (index >= 0) {
          list2.splice(index, 1);
        }
      };
    },
    send(type, e) {
      // What is new must not be overtaken by what is old.
      runReplay();
      list?.push({
        type,
        e,
      });
      const list2 = byKey.get(type);
      if (list2) {
        for (let count = list2.length - 1; count >= 0; count--) {
          const runner = list2[count];
          runner.live = true;
          fn(runner, e);
        }
      }
    },
    /** Tells late listeners what they missed, one at a time with room for taps between them. */
    async catchUp() {
      replay = replayOf(list ?? []);
      list = null;
      while (replay) {
        isTelling = true;
        const { done } = replay.next();
        isTelling = false;
        if (done) {
          replay = null;
        } else {
          await breathe();
        }
      }
    },
  };
}
export function loadingOf(piece, t, n, r, distance) {
  const { side, rise } = loadingTable;
  const s = side.x * t + side.y * n + side.z * r;
  const c = rise.x * t + rise.y * n + rise.z * r;
  return (
    s > piece.left - distance && s < piece.right + distance && c > piece.low - distance && c < piece.high + distance
  );
}
