// @ts-nocheck
import {
  Fn,
  attribute,
  cos,
  float,
  floor,
  fract,
  mix,
  normalGeometry,
  normalLocal,
  positionGeometry,
  sRGBTransferEOTF,
  select,
  sign,
  sin,
  smoothstep,
  step,
  texture,
  uv,
  varying,
  vec2,
  vec3,
} from 'three/tsl';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { propNodesOf, vector3 } from '../core/props/prop-nodes.ts';
import { out } from '../core/shader-text.ts';
import { paintOf, paintOf2 } from './paint.ts';
import { PART_ROOF_SIGN, PICTURE, taxiParts } from './taxi.ts';

const materialNumber = 1;
const materialNumber2 = 2;
const materialNumber3 = 3;
const materialNumber4 = 4;
const materialNumber5 = 5;
const materialNumber6 = 6;
const materialNumber7 = 7;
const flat = (node) => node.setInterpolation('flat');
const materialOf = (z, t) => floor(z.div(t)).mod(2);
const materialOf2 = (x) => {
  const floor2 = floor(x.div(65536));
  const floor3 = floor(x.div(256)).sub(floor2.mul(256));
  const x2 = x.sub(floor(x.div(256)).mul(256));
  return sRGBTransferEOTF(vec3(floor2, floor3, x2).div(255));
};
export function materialOf3(ctx, t, taxis, n) {
  const meshStandardMaterial = new MeshStandardNodeMaterial();
  const { night, time, wet } = ctx.sky.nodes;
  const attribute2 = attribute('kind', 'vec4').mul(255);
  const attribute3 = attribute('axle', 'vec3');
  const attribute4 = attribute('iLook', 'vec4');
  const attribute5 = n ? null : attribute('iAt', 'vec4');
  const shown = attribute5 ? paintOf(attribute5.w) : null;
  const z = n ? propNodesOf().z : float(0);
  meshStandardMaterial.positionNode = Fn(() => {
    const vec3_2 = vec3(positionGeometry).toVar();
    const vec3_3 = vec3(normalLocal).toVar();
    if (n) {
      const step2 = step(0.01, attribute3.y).toVar();
      const r = propNodesOf().y.div(attribute3.y.max(0.05)).mul(step2);
      const i = floor(z.div(16)).mod(64).sub(32).div(40).mul(step2).mul(step(attribute3.z, 0));
      const sin2 = sin(r).toVar();
      const cos2 = cos(r).toVar();
      const sin3 = sin(i).toVar();
      const cos3 = cos(i).toVar();
      const fn = (e) => {
        const y = e.y.mul(cos2).add(e.z.mul(sin2));
        const z = e.z.mul(cos2).sub(e.y.mul(sin2));
        return vec3(e.x.mul(cos3).sub(z.mul(sin3)), y, e.x.mul(sin3).add(z.mul(cos3)));
      };
      vec3_2.assign(fn(vec3_2.sub(attribute3)).add(attribute3));
      vec3_3.assign(fn(vec3_3));
    } else {
      vec3_2.assign(paintOf2(vec3_2, attribute5.w));
      vec3_3.assign(paintOf2(vec3_3, attribute5.w));
    }
    normalLocal.assign(vec3_3);
    return vec3_2;
  })();
  const int = flat(varying(attribute2.x, 'vCarLayer')).add(0.5).toInt();
  const flat2 = flat(varying(attribute2.y, 'vCarPart'));
  const aoNode = varying(attribute2.z.div(255), 'vCarShade');
  const varying2 = varying(attribute2.w.div(60), 'vCarBelt');
  const varying3 = varying(materialOf2(n ? attribute4.x : attribute4.y), 'vCarPaint');
  const varying4 = varying(n ? floor(z.div(1024)).div(15) : floor(shown.div(out.steps)).div(15), 'vCarDirt');
  const varying5 = varying(positionGeometry, 'vCarHere');
  const varying6 = varying(normalGeometry.x.abs(), 'vCarFlank');
  const varying7 = varying(
    Fn(() => {
      if (!attribute5) {
        const fn = (e) => attribute('iRow' + e, 'vec4');
        const t = fn(0);
        const n = fn(1);
        const r = fn(2);
        const vector3_2 = vector3.sub(vec3(t.w, n.w, r.w));
        return vec3(
          t.x.mul(vector3_2.x).add(n.x.mul(vector3_2.y)).add(r.x.mul(vector3_2.z)),
          t.y.mul(vector3_2.x).add(n.y.mul(vector3_2.y)).add(r.y.mul(vector3_2.z)),
          t.z.mul(vector3_2.x).add(n.z.mul(vector3_2.y)).add(r.z.mul(vector3_2.z)),
        ).sub(positionGeometry);
      }
      const vector3_2 = vector3.sub(attribute5.xyz);
      const sin2 = sin(attribute5.w);
      const cos2 = cos(attribute5.w);
      return vec3(
        vector3_2.x.mul(cos2).add(vector3_2.z.mul(sin2)),
        vector3_2.y,
        vector3_2.z.mul(cos2).sub(vector3_2.x.mul(sin2)),
      ).sub(positionGeometry);
    })(),
    'vCarToEye',
  );
  const varying8 = varying(vec3(materialOf(z, 1), materialOf(z, 2), materialOf(z, 4)), 'vCarLamps');
  const varying9 = varying(materialOf(z, 8), 'vCarSiren');
  const fn = (e) => step(Math.abs(e) - 0.5, flat2).mul(step(flat2, e + 0.5));
  const depth = texture(t, uv()).depth(int);
  const a = depth.a
    .oneMinus()
    .mul(255 / 127)
    .clamp(0, 1);
  const D = fn(materialNumber);
  const O = fn(materialNumber2).add(fn(materialNumber3)).add(fn(materialNumber4));
  const k = fn(materialNumber5);
  const cab = taxiParts.reduce((sum, { part }) => sum.add(fn(part)), float(0));
  const seam = taxiParts.reduce((sum, { part, seam }) => sum.add(fn(part).mul(seam)), float(0));
  const roofSign = fn(PART_ROOF_SIGN);
  const coop = step(0.3, varying3.z);
  // One lookup does for both: a cab's side by where it is on the car, its roof sign by the sign's own corners.
  const taxi = Fn(() => {
    const right = step(0, varying5.x);
    const z = varying5.z.sub(seam);
    const along = select(right.greaterThan(0.5), float(PICTURE.long - PICTURE.ahead).sub(z), z.add(PICTURE.ahead));
    const down = varying2.sub(varying5.y).mul(PICTURE.wide / PICTURE.long);
    const strip = coop.mul(2).add(right).mul(PICTURE.strip);
    const side = vec2(
      along.div(PICTURE.long).clamp(0.002, 0.998),
      strip.add(down.clamp(3, PICTURE.strip - 3)).div(PICTURE.high),
    );
    const sign = uv().add(vec2(coop.mul(PICTURE.sign / PICTURE.wide), 0));
    return texture(taxis, mix(side, sign, roofSign)).rgb;
  })().toVar();
  const paint = mix(varying3, taxi, cab.mul(smoothstep(0.45, 0.6, varying6)));
  const A = Fn(() => {
    const e = varying7.negate().normalize().toVar();
    const t = sign(e.x)
      .mul(0.66)
      .sub(varying5.x)
      .div(select(e.x.abs().lessThan(0.001), float(0.001), e.x))
      .toVar();
    const varying = varying5.add(e.mul(t)).toVar();
    const varying3 = varying5.add(e.mul(t.mul(0.4))).toVar();
    const y = varying.y.sub(varying2);
    const a = smoothstep(0, 0.08, y)
      .mul(smoothstep(0.46, 0.34, y))
      .mul(smoothstep(1.5, 1.1, varying.z.sub(0.3).abs()))
      .mul(smoothstep(3.2, 2.2, t));
    const smoothstep2 = smoothstep(0.03, 0.09, varying.z.sub(0.25).abs());
    const s = fract(varying3.z.add(0.32).div(0.95)).sub(0.5).mul(0.95).add(varying3.y.sub(varying2).mul(-0.25)).abs();
    const y2 = varying3.y.sub(varying2);
    const deep = smoothstep(0.11, 0.07, s.add(y2.max(0).mul(0.3))).mul(smoothstep(0.16, 0.1, y2));
    const smoothstep3 = smoothstep(0.1, 0.06, vec2(s, y2.sub(0.22).mul(0.75)).length());
    return a
      .mul(smoothstep2)
      .mul(deep.max(smoothstep3).oneMinus())
      .mul(smoothstep(0.35, 0.75, varying6));
  })();
  const j = varying4
    .mul(0.75)
    .add(0.08)
    .mul(smoothstep(1, 0.25, varying5.y).mul(0.6).add(0.12))
    .mul(D.mul(0.5).oneMinus())
    .mul(fn(materialNumber6).mul(0.6).oneMinus());
  meshStandardMaterial.colorNode = Fn(() => {
    const mix2 = mix(depth.rgb, depth.rgb.mul(paint).div(0.75), a).toVar();
    mix2.assign(mix(mix2, mix(vec3(0.007, 0.008, 0.009), vec3(0.075, 0.083, 0.09), A), D));
    mix2.assign(mix(mix2, select(varying5.x.lessThan(0), vec3(0.35, 0.01, 0.01), vec3(0.01, 0.03, 0.4)), k));
    mix2.assign(mix(mix2, taxi, roofSign));
    mix2.assign(mix(mix2, vec3(0.2, 0.185, 0.16), j));
    return mix2.mul(aoNode.mul(0.55).add(0.45));
  })();
  const M = depth.r.max(depth.b);
  const mix2 = mix(mix(float(0.62), float(0.3), smoothstep(0.3, 0.6, M)), float(0.13), a.max(roofSign)).toVar();
  meshStandardMaterial.roughnessNode = mix(mix(mix2, float(0.05), D.add(O).clamp(0, 1)), float(0.8), j.mul(0.6)).mul(
    wet.mul(0.45).oneMinus(),
  );
  meshStandardMaterial.metalnessNode = smoothstep(0.42, 0.6, M).mul(a.oneMinus()).mul(fn(0).add(cab)).mul(0.55);
  meshStandardMaterial.aoNode = aoNode;
  meshStandardMaterial.maskNode = fn(materialNumber6).mul(a).lessThan(0.5);
  const step2 = step(0.5, fract(time.mul(1.45)));
  const step3 = step(0.5, fract(time.mul(3.1).add(step(0, varying5.x).mul(0.5)))).mul(step(0.3, fract(time.mul(12.4))));
  const float2 = float(+!!n);
  const step4 = step(varying5.x, 0);
  const x = varying8.x.mul(3).add(night.mul(0.7).mul(float2));
  const float3 = float2.mul(mix(float(0.5), float(5), night)).mul(step(varying5.z, 0));
  const mix3 = mix(varying8.z, varying8.y, step4).mul(step2).mul(5);
  meshStandardMaterial.emissiveNode = depth.rgb
    .mul(fn(materialNumber3).mul(x).add(fn(materialNumber2).mul(float3)).add(fn(materialNumber4).mul(mix3)))
    .add(depth.rgb.mul(fn(materialNumber7)).mul(mix(float(0.25), float(1.6), night)))
    .add(taxi.mul(roofSign).mul(mix(float(0.12), float(1.1), night)))
    .add(
      select(varying5.x.lessThan(0), vec3(1, 0.03, 0.02), vec3(0.03, 0.1, 1))
        .mul(k)
        .mul(varying9)
        .mul(step3)
        .mul(9),
    );
  meshStandardMaterial.shadowSide = 2;
  meshStandardMaterial.userData.untinted = true;
  meshStandardMaterial.userData.moves = 0;
  if (!n) {
    meshStandardMaterial.userData.tips = true;
  }
  meshStandardMaterial.name = n ? 'cars.moving' : 'cars.parked';
  return meshStandardMaterial;
}
