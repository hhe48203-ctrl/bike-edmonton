// @ts-nocheck
import { ClampToEdgeWrapping, DataTexture, LinearFilter, LinearMipmapLinearFilter, RGBAFormat } from 'three/webgpu';
import { decodeBarePicture, decodePicture } from '../core/turns.ts';
import { getCtx } from '../core/gpu-blocks.ts';
import { pictureFormsOf5, pictureFormsOf6 } from '../core/picture-forms.ts';
import { isPhone } from '../core/quality.ts';
import { breathe } from '../core/work.ts';

const makePictures = (x, t, w, r) => ({
  of: 0,
  x,
  y: t / 5,
  w,
  h: r / 5,
  channel: 0,
});
const picturesList = [
  makePictures(0, 0, 1, 2),
  makePictures(0, 2, 1, 2),
  makePictures(0, 4, 0.5, 1),
  makePictures(0.5, 4, 0.5, 1),
];
async function picturesOf(bytes) {
  const t = await decodePicture(bytes);
  const width = t.width;
  const r = (t.height / 5) * 2;
  const list = new Uint8Array(width * r * 4);
  const context = new OffscreenCanvas(width, r).getContext('2d', {
    willReadFrequently: true,
  });
  const fn = (e, r) => {
    context.drawImage(t, 0, -e);
    return context.getImageData(0, 0, width, r).data;
  };
  for (let i = 0; i < 2; i++) {
    await breathe();
    const list2 = fn(i * r, r);
    for (let i2 = 0; i2 < r; i2++) {
      let o = (r - 1 - i2) * width * 4 + i;
      for (let e = i2 * width * 4, r = e + width * 4; e < r; e += 4, o += 4) {
        list[o] = list2[e];
      }
    }
  }
  await breathe();
  const list2 = fn(2 * r, r / 2);
  for (let i = 0; i < r; i++) {
    const t = (i >> 1) * width * 4;
    let a = (r - 1 - i) * width * 4 + 2;
    for (let e = 0; e < width; e++, a += 4) {
      const r = t + (e >> 1) * 4;
      list[a] = list2[r];
      list[a + 1] = list2[r + width * 2];
    }
  }
  t.close();
  context.canvas.width = context.canvas.height = 0;
  const dataTexture = new DataTexture(list, width, r, RGBAFormat);
  dataTexture.name = 'rider.relief';
  dataTexture.wrapS = dataTexture.wrapT = ClampToEdgeWrapping;
  dataTexture.magFilter = LinearFilter;
  dataTexture.minFilter = LinearMipmapLinearFilter;
  dataTexture.generateMipmaps = true;
  dataTexture.anisotropy = 8;
  return dataTexture;
}
export async function picturesOf2(files, need) {
  const bytes = await files.bytes(need);
  if (!getCtx()) {
    const t = await picturesOf(bytes);
    await breathe();
    if (!isPhone()) {
      return files.send(t);
    }
    const { data, width, height } = t.image;
    const data2 = data.slice();
    for (let i = 0; i < data.length; i += 4) {
      data2[i] = data[i + 2];
      data2[i + 2] = data[i + 3];
      data2[i + 3] = data[i];
    }
    const s = await pictureFormsOf6(
      {
        data: data2,
        width,
        height,
      },
      {
        name: t.name,
      },
    );
    if (s) {
      s.userData.apart = true;
    }
    return files.send(s ?? t);
  }
  const r = await decodeBarePicture(bytes, false, true);
  return (
    (await pictureFormsOf5(
      'rider.relief',
      r.width,
      (r.height / 5) * 2,
      [
        {
          picture: () => Promise.resolve(r),
          greys: [picturesList],
        },
      ],
      {
        flip: true,
        array: false,
      },
    )) ?? files.send(await picturesOf(bytes))
  );
}
