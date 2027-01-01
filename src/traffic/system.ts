// @ts-nocheck
import { walkerOf } from '../people/walker.ts';
import { makeCourier } from './courier.ts';
import { lanesOfCity, makeTraffic } from './traffic.ts';
import { inTurns } from '../core/work.ts';

let systemValue = null;
let systemValue2 = null;
export const system = {
  name: 'traffic',
  async start(ctx) {
    const lanes = await inTurns(lanesOfCity(ctx));
    systemValue = makeTraffic(ctx, () => walkerOf(ctx) !== undefined, lanes);
    const t = systemValue;
    systemValue2 = makeCourier(ctx);
    ctx.bus.on('jump', ({ x, z, yaw }) => t.land(x, z, yaw));
    ctx.bus.on('map.pick', ({ station, spot }) => {
      const station2 = ctx.world.stations[station] ?? spot;
      if (station2) {
        t.restart(station2.x, station2.z, station2.yaw, true);
      }
    });
  },
  tile(tile, t) {
    if (t === 'in') {
      systemValue?.ground(tile.x0, tile.z0, 128);
    }
  },
  step() {
    systemValue?.step();
  },
  frame() {
    systemValue?.frame();
    systemValue2?.frame();
  },
};
