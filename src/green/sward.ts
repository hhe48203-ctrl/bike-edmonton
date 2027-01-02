// @ts-nocheck
import {
  Fn,
  attribute,
  cameraViewMatrix,
  cos,
  float,
  floor,
  fract,
  ivec2,
  mix,
  positionPrevious,
  sin,
  smoothstep,
  textureLoad,
  uniform,
  varying,
  vec2,
  vec3,
} from 'three/tsl';
import {
  BufferAttribute,
  DataTexture,
  DynamicDrawUsage,
  FloatType,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  MeshStandardNodeMaterial,
  NearestFilter,
  RGBAFormat,
  RepeatWrapping,
  Vector2,
  Vector3,
} from 'three/webgpu';
import '../surfaces/tint-for.ts';
import { tintOf } from '../surfaces/varyings.ts';
import '../street/ground-height.ts';
import { bedsNumber } from './beds.ts';
import { groundNumber } from './ground.ts';
import { wallsTable } from '../surfaces/walls.ts';
import { y } from '../street/kerb-height.ts';
import { sightOf } from '../core/cull/bearings.ts';
import { MIDDLE, Patch } from './patch.ts';

const swardNumber = 128;
const swardNumber2 = 128 / 256;
const swardNumber3 = 700;
const swardNumber4 = -1;
const swardNumber5 = 120;
const swardNumber6 = 0.17;
const swardNumber7 = 104;
const swardNumber8 = 0.18;
const swardNumber9 = 6.5;
// A cell whose corners are all further out than this has no grass: its blades come out with no height.
const BARE = -0.015;
// Further from the rider than this, in cells of the map, a change can not touch the grass that is drawn.
const NEAR = 30;
const isGrass = (i) => swardValue[i + 1] > BARE;
const isLeafy = (i) => swardValue[i + 3] > 0;
const sight = { x: 0, z: 0, all: true, from: 0, to: 0 };
const swardValue = new Float32Array(65536).fill(swardNumber4);
const swardValue2 = new Int32Array(32768).fill(-2147483647);
const swardOf = (own) => {
  const fract2 = fract(vec3(own.x, own.y, own.x).mul(vec3(0.1031, 0.103, 0.0973))).toVar();
  const fract3 = fract2.add(fract2.dot(fract2.yxz.add(33.33))).toVar();
  return fract(
    vec3(
      fract3.x.add(fract3.y).mul(fract3.z),
      fract3.x.add(fract3.z).mul(fract3.y),
      fract3.y.add(fract3.z).mul(fract3.x),
    ),
  );
};
export class Sward {
  texture = getTexture();
  grass;
  litter;
  grassAt = uniform(new Vector2());
  litterAt = uniform(new Vector2());
  grassMoved = uniform(new Vector3());
  litterMoved = uniform(new Vector3());
  cx = 2147483647;
  cz = 0;
  scan = 0;
  todo = 0;
  green = 0;
  fields = new Map();
  look = new Vector3();
  grassFrom = uniform(new Vector2());
  litterFrom = uniform(new Vector2());
  grassPatch = new Patch(swardNumber5, swardNumber6);
  litterPatch = new Patch(swardNumber7, swardNumber8);
  middle = new Vector2();
  constructor(ctx) {
    this.grass = this.mesh(ctx, swardOf2([4, 5, 9][ctx.quality.detail]), this.grassMaterial(ctx), 'green.grass');
    this.litter = this.mesh(ctx, swardOf3(), this.leafMaterial(), 'green.litter');
    this.thin(this.grass, this.grassPatch, this.grassFrom.value, isGrass);
    this.thin(this.litter, this.litterPatch, this.litterFrom.value, isLeafy);
  }
  /** Draws only the cells in view that have something in them, with the camera as it is when the picture is drawn. */
  thin(mesh, patch, from, has) {
    const { geometry } = mesh;
    const attribute = new InstancedBufferAttribute(patch.cells, 1);
    attribute.setUsage(DynamicDrawUsage);
    geometry.setAttribute('cell', attribute);
    geometry.instanceCount = 0;
    // The map has a value every half metre, and a blade reads the four round it: look one further each way.
    const grows = (x, z) => {
      const i = Math.round(x / swardNumber2 - 0.5);
      const j = Math.round(z / swardNumber2 - 0.5);
      for (let b = j - 1; b <= j + 1; b++) {
        for (let a = i - 1; a <= i + 1; a++) {
          if (has(4 * ((b & (swardNumber - 1)) * swardNumber + (a & (swardNumber - 1))))) {
            return true;
          }
        }
      }
      return false;
    };
    mesh.onBeforeRender = (renderer, scene, camera) => {
      sightOf(camera, sight);
      const { x, y: z } = this.middle;
      if (!patch.covers(x, z, sight)) {
        patch.pick(x, z, sight, grows);
        from.set(patch.atX, patch.atZ);
        attribute.clearUpdateRanges();
        attribute.addUpdateRange(0, patch.count);
        attribute.needsUpdate = patch.count > 0;
      }
      geometry.instanceCount = patch.count;
    };
  }
  mesh(ctx, t, n, name) {
    const mesh = new Mesh(t, n);
    n.name = mesh.name = name;
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    mesh.visible = false;
    ctx.scene.add(mesh);
    return mesh;
  }
  spot(shown) {
    const points = shown.div(swardNumber2).sub(0.5).toVar();
    const floor2 = floor(points).toVar();
    const points2 = points.sub(floor2).toVar();
    const fn = (e, t) => textureLoad(this.texture, ivec2(floor2.add(vec2(e, t)).mod(swardNumber))).toVar();
    const a = fn(0, 0);
    const o = fn(1, 0);
    const s = fn(0, 1);
    const c = fn(1, 1);
    const fn2 = (e, t, n, i) => mix(mix(e, t, points2.x), mix(n, i, points2.x), points2.y);
    const z = a.z;
    const floor3 = floor(z.div(65536));
    const floor4 = floor(z.sub(floor3.mul(65536)).div(256));
    return {
      level: fn2(a.x, o.x, s.x, c.x),
      inside: fn2(a.y, o.y, s.y, c.y),
      tint: tintOf(vec3(floor3, floor4, z.sub(floor3.mul(65536)).sub(floor4.mul(256))).div(255)),
      leaves: fn2(a.w, o.w, s.w, c.w),
    };
  }
  square(at, from) {
    const cell = attribute('cell', 'float');
    const z = floor(cell.div(256)).toVar();
    const own = vec2(cell.sub(z.mul(256)), z).sub(MIDDLE).add(from).toVar();
    return {
      here: own.sub(at).toVar(),
      own,
    };
  }
  grassMaterial(ctx) {
    const meshStandardMaterial = new MeshStandardNodeMaterial();
    const { time, wind } = ctx.sky.nodes;
    meshStandardMaterial.side = 2;
    const attribute2 = attribute('place', 'vec4');
    const attribute3 = attribute('position', 'vec3');
    const varying2 = varying(vec3(0), 'vSwardTint');
    const varying3 = varying(vec3(0), 'vSwardUp');
    const varying4 = varying(float(0), 'vSwardHigh');
    const l = (swardNumber5 / 2) * swardNumber6;
    meshStandardMaterial.positionNode = Fn(() => {
      const { here, own } = this.square(this.grassAt, this.grassFrom);
      const u = swardOf(own).toVar();
      const here2 = here.add(u.xy.sub(0.5).mul(0.9)).mul(swardNumber6).toVar();
      const f = own.add(u.xy.sub(0.5).mul(0.9)).mul(swardNumber6).add(attribute2.xy).toVar();
      const spot = this.spot(f);
      const m = here2.length().div(l).toVar();
      const h = mix(float(0.075), float(0.042), smoothstep(0.06, 0.4, spot.inside))
        .mul(attribute2.w)
        .mul(u.z.mul(0.5).add(0.75))
        .mul(smoothstep(-0.015, 0.03, spot.inside))
        .mul(smoothstep(1, 0.72, m))
        .toVar();
      const z = attribute2.z.add(u.x.mul(6.283)).toVar();
      const vec2_2 = vec2(cos(z), sin(z)).toVar();
      const v = sin(time.mul(2.3).add(f.x.mul(0.7)).add(f.y.mul(0.9)))
        .mul(0.5)
        .add(0.5)
        .mul(wind.length().min(6))
        .mul(0.035);
      const x = attribute3.x.mul(attribute3.x).mul(attribute3.z.add(v)).toVar();
      const b = m
        .mul(0.0045)
        .add(0.0028)
        .mul(attribute3.y)
        .mul(h.greaterThan(0.002).select(float(1), float(0)));
      varying3.assign(vec3(vec2_2.y.negate().mul(x), float(1), vec2_2.x.mul(x)).normalize());
      varying2.assign(spot.tint.mul(u.y.mul(0.35).add(0.85)));
      varying4.assign(attribute3.x);
      const vec3_2 = vec3(
        here2.x.add(attribute2.x).add(vec2_2.x.mul(b)).sub(vec2_2.y.mul(x).mul(h)),
        spot.level.add(attribute3.x.mul(h)),
        here2.y.add(attribute2.y).add(vec2_2.y.mul(b)).add(vec2_2.x.mul(x).mul(h)),
      ).toVar();
      positionPrevious.assign(vec3_2.sub(this.grassMoved));
      return vec3_2;
    })();
    const [u, d, f] = wallsTable['ground.grass'].rgb;
    meshStandardMaterial.colorNode = tintOf(vec3(u / 255, d / 255, f / 255))
      .mul(varying2)
      .mul(varying4.mul(1.05).add(0.5));
    meshStandardMaterial.aoNode = varying4.mul(0.6).add(0.4);
    meshStandardMaterial.roughnessNode = float(0.95);
    meshStandardMaterial.normalNode = cameraViewMatrix.transformDirection(varying3).normalize();
    return meshStandardMaterial;
  }
  leafMaterial() {
    const meshStandardMaterial = new MeshStandardNodeMaterial();
    meshStandardMaterial.side = 2;
    const attribute2 = attribute('position', 'vec3');
    const n = (swardNumber7 / 2) * swardNumber8;
    const colorNode = varying(vec3(0), 'vLitterHue');
    const varying2 = varying(vec3(0, 1, 0), 'vLitterUp');
    meshStandardMaterial.positionNode = Fn(() => {
      const { here, own } = this.square(this.litterAt, this.litterFrom);
      const o = swardOf(own).toVar();
      const frame = swardOf(own.add(71)).toVar();
      const here2 = here.add(o.xy.sub(0.5)).mul(swardNumber8).toVar();
      const spot = this.spot(own.add(o.xy.sub(0.5)).mul(swardNumber8));
      const u = here2.length().div(n);
      const smoothstep2 = smoothstep(o.z.mul(0.98), o.z.mul(0.98).add(0.02), spot.leaves).mul(smoothstep(1, 0.8, u));
      const f = frame.x.mul(0.045).add(0.035).mul(smoothstep2).toVar();
      const y = frame.y.mul(6.283);
      const cos2 = cos(y).toVar();
      const sin2 = sin(y).toVar();
      const zx = frame.zx.sub(0.5).mul(0.7).toVar();
      const z = frame.z.mul(1.3).sub(0.2);
      const vec3_2 = vec3(
        attribute2.x.mul(mix(float(0.42), float(1.05), smoothstep(0.3, 0.55, o.y))),
        attribute2.y.mul(z),
        attribute2.z,
      );
      const vec3_3 = vec3(
        vec3_2.x.mul(cos2).sub(vec3_2.z.mul(sin2)),
        vec3_2.y,
        vec3_2.x.mul(sin2).add(vec3_2.z.mul(cos2)),
      )
        .mul(f)
        .toVar();
      const level = spot.level
        .sub(smoothstep(0, 0.02, spot.inside).oneMinus().mul(groundNumber))
        .add(smoothstep(0, 0.1, spot.inside).mul(0.012))
        .add(0.008);
      varying2.assign(vec3(zx.x.negate(), 1, zx.y.negate()).normalize());
      const z2 = frame.z.mul(0.7).add(o.x.mul(0.3));
      colorNode.assign(
        mix(
          mix(vec3(0.16, 0.075, 0.025), vec3(0.36, 0.19, 0.045), smoothstep(0.25, 0.6, z2)),
          vec3(0.42, 0.3, 0.06),
          smoothstep(0.7, 0.95, z2),
        ).mul(o.y.mul(0.5).add(0.6)),
      );
      const vec3_4 = vec3(
        here2.x.add(vec3_3.x),
        level.add(vec3_3.y).add(vec3_3.x.mul(zx.x)).add(vec3_3.z.mul(zx.y)),
        here2.y.add(vec3_3.z),
      ).toVar();
      positionPrevious.assign(vec3_4.sub(this.litterMoved));
      return vec3_4;
    })();
    meshStandardMaterial.colorNode = colorNode;
    meshStandardMaterial.roughnessNode = float(0.95);
    meshStandardMaterial.normalNode = cameraViewMatrix.transformDirection(varying2).normalize();
    return meshStandardMaterial;
  }
  tile(e, t, n) {
    const r = e * 65536 + t;
    if (n) {
      this.fields.set(r, n);
    } else if (!this.fields.delete(r)) {
      return;
    }
    this.todo = 16384;
    swardValue2.fill(-2147483647);
  }
  fill(ctx, t, n, r) {
    let i = false;
    let a = 0;
    while (this.todo > 0 && a < r) {
      const scan = this.scan;
      this.scan = (scan + 1) % 16384;
      this.todo--;
      const scan2 = scan % swardNumber;
      const s = (scan / swardNumber) | 0;
      const c = t + ((((scan2 - t) % swardNumber) + swardNumber) % swardNumber);
      const l = n + ((((s - n) % swardNumber) + swardNumber) % swardNumber);
      if (swardValue2[2 * scan] === c && swardValue2[2 * scan + 1] === l) {
        continue;
      }
      swardValue2[2 * scan] = c;
      swardValue2[2 * scan + 1] = l;
      a++;
      if (Math.abs(c - t - swardNumber / 2) < NEAR && Math.abs(l - n - swardNumber / 2) < NEAR) {
        this.grassPatch.stale = this.litterPatch.stale = true;
      }
      const u = Math.floor(c / 256);
      const d = Math.floor(l / 256);
      const field = this.fields.get(u * 65536 + d);
      if (swardValue[4 * scan + 1] > -0.99 || swardValue[4 * scan + 3] > 0) {
        this.green--;
      }
      if (!field) {
        swardValue[4 * scan + 1] = swardNumber4;
        swardValue[4 * scan + 3] = 0;
        i = true;
        continue;
      }
      const p = c - u * 256;
      const m = l - d * 256;
      const h = ((m >> 2) * 64 + (p >> 2)) * 3;
      swardValue[4 * scan] =
        ctx.world.groundY((c + 0.5) * swardNumber2, (l + 0.5) * swardNumber2) +
        y +
        groundNumber +
        (field.wood?.[(m >> 1) * 128 + (p >> 1)] ? groundNumber : 0);
      swardValue[4 * scan + 1] = (field.edge[m * 256 + p] / 127.5 - 1) * bedsNumber;
      swardValue[4 * scan + 2] = field.tint[h] * 65536 + field.tint[h + 1] * 256 + field.tint[h + 2];
      swardValue[4 * scan + 3] = field.leaves[(m >> 1) * 128 + (p >> 1)] / 255;
      if (swardValue[4 * scan + 1] > -0.99 || swardValue[4 * scan + 3] > 0) {
        this.green++;
      }
      i = true;
    }
    return i;
  }
  frame(ctx, t) {
    const position = ctx.camera.position;
    if (!this.fields.size && !this.green) {
      this.grass.visible = this.litter.visible = false;
      return;
    }
    ctx.camera.getWorldDirection(this.look);
    const distance = Math.hypot(this.look.x, this.look.z) || 1;
    const x = position.x + (this.look.x / distance) * swardNumber9;
    const z = position.z + (this.look.z / distance) * swardNumber9;
    const cx = Math.round(x / swardNumber2);
    const cz = Math.round(z / swardNumber2);
    if (cx !== this.cx || cz !== this.cz) {
      this.cx = cx;
      this.cz = cz;
      this.todo = 16384;
    }
    if (this.todo && this.fill(ctx, cx - swardNumber / 2, cz - swardNumber / 2, t ? 16384 : swardNumber3)) {
      this.texture.needsUpdate = true;
    }
    const c = position.y - ctx.world.groundY(position.x, position.z) < 9;
    this.grass.visible = this.litter.visible = this.green > 0 && c;
    if (this.grass.visible) {
      this.middle.set(x, z);
      doSward(this.grass, x, z, swardNumber6, this.grassAt.value, this.grassMoved.value);
      doSward(this.litter, x, z, swardNumber8, this.litterAt.value, this.litterMoved.value);
    }
  }
  get whole() {
    return this.todo === 0;
  }
}
function getTexture() {
  const dataTexture = new DataTexture(swardValue, swardNumber, swardNumber, RGBAFormat, FloatType);
  dataTexture.name = 'green.map';
  dataTexture.wrapS = dataTexture.wrapT = RepeatWrapping;
  dataTexture.minFilter = dataTexture.magFilter = NearestFilter;
  dataTexture.needsUpdate = true;
  return dataTexture;
}
function swardOf2(list) {
  const instancedBufferGeometry = new InstancedBufferGeometry();
  const list2 = [];
  const list3 = [];
  const list4 = [];
  let a = 7;
  const fn = () => (a = (a * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < list; i++) {
    const e = fn() * 6.283;
    const t = Math.sqrt(fn()) * swardNumber6 * 0.75;
    const a = fn() * 6.283;
    const s = 0.55 + 0.6 * fn();
    const count = list2.length / 4;
    for (const [i, c] of [
      [0, -1],
      [0, 1],
      [0.55, -0.8],
      [0.55, 0.8],
      [1, 0],
    ]) {
      list2.push(Math.cos(e) * t, Math.sin(e) * t, a, s);
      list3.push(i, c, 0.35 + fn() * 0.5);
    }
    list4.push(count, count + 1, count + 3, count, count + 3, count + 2, count + 2, count + 3, count + 4);
  }
  instancedBufferGeometry.setAttribute('place', new BufferAttribute(new Float32Array(list2), 4));
  instancedBufferGeometry.setAttribute('position', new BufferAttribute(new Float32Array(list3), 3));
  instancedBufferGeometry.setIndex(list4);
  return instancedBufferGeometry;
}
function swardOf3() {
  const instancedBufferGeometry = new InstancedBufferGeometry();
  const list = [0, 0, 0];
  const list2 = [];
  const list3 = [
    [0, -0.62],
    [0.17, -0.27],
    [0.5, -0.2],
    [0.27, 0.1],
    [0.42, 0.42],
    [0, 0.6],
    [-0.42, 0.42],
    [-0.27, 0.1],
    [-0.5, -0.2],
    [-0.17, -0.27],
  ];
  for (const [e, n] of list3) {
    list.push(e, 0.5 * (e * e + n * n), n);
  }
  for (let i = 0; i < list3.length; i++) {
    list2.push(0, 1 + ((i + 1) % list3.length), 1 + i);
  }
  instancedBufferGeometry.setAttribute('position', new BufferAttribute(new Float32Array(list), 3));
  instancedBufferGeometry.setIndex(list2);
  return instancedBufferGeometry;
}
function doSward(grass, x, z, r, grassAt, grassMoved) {
  const o = Math.round(x / r);
  const s = Math.round(z / r);
  grassMoved.set((grassAt.x - o) * r, 0, (grassAt.y - s) * r);
  grassAt.set(o, s);
  grass.position.set(o * r, 0, s * r);
}
