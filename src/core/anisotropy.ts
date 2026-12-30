// @ts-nocheck
import { doMaterials2 } from './cull/materials.ts';

const PHONE_ANISOTROPY = 3;
export function lightenForPhone(renderer) {
  renderer.depth = false;
  const { device, capabilities } = renderer.backend;
  if (device) {
    const fn = device.createSampler.bind(device);
    device.createSampler = (t) =>
      fn(
        t && (t.maxAnisotropy ?? 1) > PHONE_ANISOTROPY
          ? {
              ...t,
              maxAnisotropy: PHONE_ANISOTROPY,
            }
          : t,
      );
  } else if (capabilities) {
    doMaterials2();
    const fn = capabilities.getMaxAnisotropy.bind(capabilities);
    capabilities.getMaxAnisotropy = () => Math.min(PHONE_ANISOTROPY, fn());
  }
}
