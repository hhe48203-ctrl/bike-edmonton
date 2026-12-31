// @ts-nocheck
import {
  BRDF_GGX,
  Fn,
  If,
  abs,
  cameraPosition,
  cameraProjectionMatrixInverse,
  cameraWorldMatrix,
  cross,
  dFdx,
  dFdy,
  diffuseColor,
  diffuseContribution,
  exp2,
  float as float7,
  getViewPosition,
  ivec2,
  lights,
  max,
  metalness,
  mix,
  normalView,
  normalViewGeometry,
  normalWorldGeometry,
  overrideNodes,
  positionGeometry,
  positionView,
  positionViewDirection,
  positionWorld,
  property,
  roughness,
  screenCoordinate,
  screenUV,
  smoothstep,
  specularColorBlended,
  specularF90,
  step,
  texture,
  vec3 as vec3_4,
  vec4 as vec4_3,
} from 'three/tsl';
import {
  BufferGeometry,
  Float32BufferAttribute,
  LightingModel,
  Mesh,
  MeshStandardNodeMaterial,
  Scene,
} from 'three/webgpu';
import { packingOf3, packingOf4, packingOf6, packingOf8 } from './packing.ts';
import { fn, fn2 } from '../light/fog.ts';
import { out } from './layers.ts';
import { targetsTable } from './targets.ts';

const floatOf = (text, text2) => property(text, text2);
const vec3 = floatOf('vec3', 'litAt');
const vec3_2 = floatOf('vec3', 'litWorld');
const normalNode = floatOf('vec3', 'litNormal');
const vec3_3 = floatOf('vec3', 'litShape');
const vec4 = floatOf('vec4', 'litGlow');
const vec4_2 = floatOf('vec4', 'litPaint');
const float = floatOf('float', 'litSort');
const float2 = floatOf('float', 'litExtra');
const float3 = floatOf('float', 'litOwn');
const float4 = floatOf('float', 'litRough');
const float5 = floatOf('float', 'litMetal');
const float6 = floatOf('float', 'litOpen');
const farOf = (far) => step(abs(float.sub(far)), 0.5);
const litNumber = 0.1;
const litOf = () => farOf(out.coat).mul(float2);
const litOf2 = () => normalView.dot(positionViewDirection).clamp(0, 1);
class Lit extends LightingModel {
  direct(e) {
    const { lightDirection, lightColor, reflectedLight } = e;
    const i = normalView.dot(lightDirection).clamp(0, 1).mul(lightColor).toVar();
    reflectedLight.directDiffuse.addAssign(
      i
        .mul(diffuseContribution)
        .mul(0.96 / Math.PI)
        .mul(farOf(out.figure).oneMinus()),
    );
    reflectedLight.directSpecular.addAssign(
      i
        .mul(
          BRDF_GGX({
            lightDirection,
            f0: specularColorBlended,
            f90: specularF90,
            roughness,
          }),
        )
        .mul(farOf(out.leaf).mul(-0.7).add(1)),
    );
    If(litOf().greaterThan(0.01), () => {
      const e = i
        .mul(
          BRDF_GGX({
            lightDirection,
            f0: vec3_4(0.04),
            f90: float7(1),
            roughness: float7(litNumber),
          }),
        )
        .mul(litOf());
      reflectedLight.directSpecular.mulAssign(litOf().mul(-0.04).add(1));
      reflectedLight.directSpecular.addAssign(e);
    });
    If(farOf(out.figure).greaterThan(0.5), () => {
      const e = float2.mul(2).sub(1).clamp(0, 1).toVar();
      const i = float2.mul(-2).add(1).clamp(0, 1).toVar();
      const float = normalView.dot(lightDirection).toVar();
      const o = vec3_3.dot(lightDirection).toVar();
      const vec3 = vec3_4(0.34, 0.13, 0.06);
      const c = mix(vec3_4(float), vec3_4(o), vec3_4(0.75, 0.35, 0.15))
        .add(vec3)
        .div(vec3.add(1))
        .clamp(0, 1)
        .toVar();
      const mix2 = mix(vec3_4(float.clamp(0, 1)), c.mul(mix(vec3_4(1), c, 0.35)), e);
      const u = normalView.dot(lightDirection.add(positionViewDirection).normalize()).clamp(0, 1).oneMinus();
      const d = float.add(0.2).clamp(0, 1).mul(u.mul(u)).mul(i).mul(0.3);
      const smoothstep2 = smoothstep(0.6, 1, i).mul(0.58).oneMinus();
      reflectedLight.directDiffuse.addAssign(
        lightColor.mul(smoothstep2).mul(
          mix2
            .mul(1 / Math.PI)
            .mul(diffuseContribution)
            .add(diffuseContribution.add(0.003).mul(d)),
        ),
      );
      reflectedLight.directSpecular.mulAssign(i.mul(-0.75).add(1));
    });
    If(farOf(out.leaf).greaterThan(0.5), () => {
      const e = normalView.dot(lightDirection).negate().mul(0.6).add(0.4).clamp(0, 1);
      const i = positionViewDirection.dot(lightDirection.negate()).clamp(0, 1);
      const a = e.mul(0.4).add(i.mul(i).mul(i).mul(0.3));
      reflectedLight.directDiffuse.addAssign(
        diffuseContribution
          .mul(float2.mul(2))
          .mul(lightColor)
          .mul(a)
          .mul(1 / Math.PI),
      );
    });
  }
  indirect(e) {
    const { reflectedLight, irradiance, iblIrradiance, radiance, ambientOcclusion } = e.context;
    const roughness2 = roughness
      .mul(vec4_3(-1, -0.0275, -0.572, 0.022))
      .add(vec4_3(1, 0.0425, 1.04, -0.04))
      .toVar();
    const s = litOf2().toVar();
    const c = roughness2.x
      .mul(roughness2.x)
      .min(exp2(s.mul(-9.28)))
      .mul(roughness2.x)
      .add(roughness2.y)
      .toVar();
    const specularColorBlended2 = specularColorBlended
      .mul(c.mul(-1.04).add(roughness2.z))
      .add(c.mul(1.04).add(roughness2.w).mul(specularF90))
      .toVar();
    specularColorBlended2.addAssign(
      vec3_4(s.oneMinus().pow(5).mul(0.96).add(0.04)).mul(litOf()).mul(specularColorBlended2.oneMinus()),
    );
    const ambientOcclusion2 = ambientOcclusion.mul(float6).toVar();
    reflectedLight.indirectDiffuse.addAssign(
      irradiance
        .add(iblIrradiance)
        .mul(diffuseContribution)
        .mul(float7(1).sub(specularColorBlended2.x.max(specularColorBlended2.y).max(specularColorBlended2.z)))
        .mul(1 / Math.PI)
        .mul(ambientOcclusion2),
    );
    reflectedLight.indirectSpecular.addAssign(
      radiance
        .mul(farOf(out.glass).oneMinus())
        .mul(specularColorBlended2)
        .mul(
          s
            .add(ambientOcclusion2)
            .pow(exp2(roughness.mul(-16).sub(1)))
            .sub(1)
            .add(ambientOcclusion2)
            .clamp(0, 1),
        ),
    );
  }
}
class Material extends MeshStandardNodeMaterial {
  occlusion;
  mirrors;
  constructor(occlusion, mirrors) {
    super();
    this.occlusion = occlusion;
    this.mirrors = mirrors;
    this.name = 'post.lit';
    this.fog = false;
    this.depthTest = this.depthWrite = false;
    this.vertexNode = vec4_3(positionGeometry.xy, 0, 1);
    this.normalNode = normalNode;
    this.contextNode = overrideNodes([
      [positionView, vec3],
      [positionWorld, vec3_2],
      [normalViewGeometry, vec3_3],
      [normalWorldGeometry, vec3_3.transformDirection(cameraWorldMatrix)],
      [positionViewDirection, vec3.negate().normalize()],
    ]);
  }
  setupLightingModel() {
    return new Lit();
  }
  setupDiffuseColor() {
    const { colour, velocity, normal, paint, depth } = targetsTable;
    const ivec2_2 = ivec2(screenCoordinate.xy);
    const fn = (e) => texture(e).load(ivec2_2);
    const x = this.occlusion ? this.occlusion.x : float7(1);
    Fn(() => {
      const depth2 = fn(normal).toVar();
      vec4.assign(fn(colour));
      vec4_2.assign(fn(paint));
      vec3.assign(getViewPosition(screenUV, fn(depth).x, cameraProjectionMatrixInverse));
      vec3_2.assign(cameraWorldMatrix.mul(vec4_3(vec3, 1)).xyz);
      float.assign(packingOf3(depth2.w, 8).mul(7).add(0.5).floor());
      float2.assign(packingOf4(depth2.w, 8));
      float3.assign(step(out.own - 0.5, float));
      float4.assign(packingOf3(depth2.z, 64));
      float4.assign(float4.mul(float4).max(0.0525));
      float5.assign(packingOf4(depth2.z, 64));
      normalNode.assign(packingOf6(depth2.xy));
      const w = fn(velocity).w.toVar();
      vec3_3.assign(w.greaterThan(0.0001).select(packingOf8(w), normalNode));
      const cross2 = cross(dFdx(vec3), dFdy(vec3)).normalize().toVar();
      const out2 = cross2.dot(vec3_3).toVar();
      If(
        abs(out2)
          .greaterThan(0.995)
          .and(farOf(out.plain).add(farOf(out.far)).greaterThan(0.5)),
        () => {
          vec3_3.assign(cross2.mul(out2.sign()));
        },
      );
      float6.assign(vec4_2.a.oneMinus().mul(x));
    }, 'void')().toStack();
    diffuseColor.assign(vec4_3(vec4_2.rgb.mul(vec4_2.rgb), 1));
  }
  setupVariants() {
    metalness.assign(float5);
    roughness.assign(float4);
    this.setupSpecular();
    specularF90.assign(smoothstep(0.88, 0.96, float4).mul(0.85).oneMinus());
    diffuseContribution.assign(diffuseColor.rgb.mul(float5.oneMinus()));
  }
  setupLighting(e) {
    e.context.surface = {
      ...(this.mirrors && {
        mirrors: float7(1).sub(farOf(out.far)).sub(farOf(out.glass)),
      }),
      far: farOf(out.far),
      gloss: mix(roughness, float7(litNumber), litOf()),
    };
    const setupLighting = super.setupLighting(e);
    return Fn(() => {
      const vec3 = vec3_4(0).toVar();
      If(float3.lessThan(0.5), () => {
        vec3.assign(setupLighting);
      });
      const vec3_3 = vec3_2.sub(cameraPosition).toVar();
      const r = vec3_3.length().toVar();
      const vec3_5 = vec3_4(1).toVar();
      const vec3_6 = vec3_4(0).toVar();
      If(float3.lessThan(0.5), () => {
        vec3_5.assign(fn2(r, cameraPosition.y, vec3_2.y));
        vec3_6.assign(fn(vec3_3.div(max(r, 0.001))).mul(vec3_5.oneMinus()));
      });
      const a = vec4.a.oneMinus().clamp(0, 1);
      return vec4.rgb.mul(mix(vec3_5, vec3_4(1), vec4.a.clamp(0, 1))).add(vec3.mul(vec3_5).add(vec3_6).mul(a));
    })();
  }
}
import { mayDraw } from './pass.ts';

export class Lit2 {
  scene = new Scene();
  quad;
  material;
  known = '';
  constructor(screenOcclusion, mirrors = true) {
    this.material = new Material(screenOcclusion, mirrors);
    const bufferGeometry = new BufferGeometry();
    bufferGeometry.setAttribute('position', new Float32BufferAttribute([-1, 3, 0, -1, -1, 0, 3, -1, 0], 3));
    bufferGeometry.setAttribute('normal', new Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
    bufferGeometry.setAttribute('uv', new Float32BufferAttribute([0, -1, 0, 1, 2, 1], 2));
    this.quad = new Mesh(bufferGeometry, this.material);
    this.quad.frustumCulled = false;
    this.quad.receiveShadow = true;
    this.quad.matrixAutoUpdate = false;
    this.scene.add(this.quad);
    this.scene.name = 'light';
    this.scene.userData.waits = true;
  }
  take(e) {
    const list = [];
    e.traverseVisible((e) => {
      if (e.isLight) {
        list.push(e);
      }
    });
    const known = list.map((buildings) => buildings.id).join();
    if (known !== this.known) {
      this.known = known;
      this.material.lightsNode = lights(list);
      this.material.needsUpdate = true;
    }
  }
  count = 0;
  draw(renderer, t, n) {
    if (!mayDraw(this)) {
      return;
    }
    if (this.count++ % 120 == 0) {
      this.take(t);
    }
    renderer.render(this.scene, n);
  }
}
