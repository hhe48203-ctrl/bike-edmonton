// @ts-nocheck
import {
  Fn,
  float,
  fract,
  luminance,
  mix,
  screenCoordinate,
  screenSize,
  sin,
  texture,
  uniform,
  uv,
  vec2,
  vec4,
} from 'three/tsl';
import { Matrix4, Vector2 } from 'three/webgpu';
import { Develop } from './develop.ts';
import { doTone } from './tone.ts';
import { Glare } from './glare.ts';
import { Lit2 } from './lit.ts';
import { Value } from './meter.ts';
import { stream } from './motion.ts';
import { Pass, passesHeld, same, same2, same3, same4, sparePasses } from './pass.ts';
import { doTargets, outputsOf, renderTarget, renderTarget2, targetsTable, targetsTable2 } from './targets.ts';
import { swizzlesValue } from '../core/swizzles.ts';
import { doDerivatives } from './derivatives.ts';
import { pace } from '../core/pace.ts';
import { note } from '../core/late.ts';
import { Gather, phoneGatherOf2 } from './phone-gather.ts';

const phoneNumber = 0.5;
const phoneNumber2 = 0.055;
const phoneNumber3 = 0.1;
const phoneNumber4 = 0.012;
export class Phone {
  ctx;
  develop = new Develop();
  sceneTextures = {
    ...targetsTable,
    lit: renderTarget2.texture,
  };
  gather;
  meter;
  share;
  passes = 1;
  glare;
  lit = new Lit2(null, false);
  shows;
  outputs;
  picture;
  paced;
  tick = uniform(0);
  clean = new Matrix4();
  cleanInverse = new Matrix4();
  eye = new Matrix4();
  size2 = new Vector2();
  scaled = 1;
  cutting = true;
  holding = false;
  clock = -1;
  constructor(ctx) {
    this.ctx = ctx;
    const { renderer, camera, options, quality, webgpu } = ctx;
    this.share = Number(options.get('share')) || quality.share;
    doDerivatives(this.share);
    if (renderer.reversedDepthBuffer && !camera.reversedDepth) {
      camera._reversedDepth = true;
      camera.updateProjectionMatrix();
    }
    doTone(ctx);
    this.outputs = outputsOf(renderer);
    this.paced = !options.shot || options.get('ride') === '1';
    const o = {
      value: null,
    };
    const same5 = same(Fn(() => o.value.exposure)());
    this.gather = new Gather(
      {
        colour: renderTarget2.texture,
        velocity: targetsTable.velocity,
        depth: targetsTable.depth,
      },
      same5,
      webgpu,
    );
    this.glare = new Glare(this.gather.picture, same5, webgpu, (e, exposure) =>
      same4(vec4(phoneGatherOf2(same3(e.rgb), exposure), 1)),
    );
    this.meter = o.value = new Value(this.glare.small, same(this.develop.look.key));
    this.picture = texture(this.gather.picture);
    const texture2 = texture(this.glare.light);
    this.shows = new Pass(
      'phone.show',
      Fn(() => {
        const same = same2(uv()).toVar();
        const exposure = this.meter.exposure.toVar();
        const n = phoneGatherOf2(same3(same4(this.picture.sample(same)).rgb), exposure);
        const same5 = same3(same4(texture2.sample(same)).rgb).toVar();
        const shade = this.develop
          .shade(same3(mix(n, same5, phoneNumber2).mul(exposure)), same3(same5.mul(exposure)))
          .toVar();
        const same6 = same2(same.sub(0.5).mul(vec2(screenSize.x.div(screenSize.y), 1)));
        const shade2 = shade.mul(same6.dot(same6).mul(phoneNumber3).oneMinus()).toVar();
        const luminance2 = luminance(shade2);
        const fract2 = fract(
          sin(screenCoordinate.xy.dot(vec2(12.9898, 78.233)).add(this.tick.mul(7.13))).mul(43758.5453),
        ).sub(0.5);
        return vec4(
          shade2
            .add(
              fract2.mul(
                luminance2
                  .smoothstep(0.02, 0.25)
                  .mul(float(1.1).sub(luminance2))
                  .mul(phoneNumber4 * 1.4)
                  .add(1 / 255),
              ),
            )
            .clamp(0, 1),
          1,
        );
      })(),
    );
  }
  size() {
    const { x, y } = this.ctx.renderer.getDrawingBufferSize(this.size2);
    this.gather.resize(x, y);
    this.glare.resize(x, y);
    this.scale();
  }
  scale() {
    const { x, y } = this.size2;
    this.scaled = this.paced ? pace.share : 1;
    const share = Math.max(this.share * this.scaled, Math.min(this.share, phoneNumber));
    doTargets(Math.max(1, Math.round(x * share)), Math.max(1, Math.round(y * share)));
  }
  cut() {
    this.cutting = true;
  }
  sparing(on) {
    sparePasses(on);
  }
  held() {
    return passesHeld();
  }
  still(holding) {
    this.holding = holding;
  }
  balance() {
    const { sunColour, skyColour, sunDir, night } = this.ctx.sky;
    const i = Math.min(1, Math.max(0, sunDir.y) / 0.35);
    const a = 0.45 * i;
    const o = sunColour.r * a + skyColour.r * 0.8;
    const s = sunColour.g * a + skyColour.g * 0.8;
    const c = sunColour.b * a + skyColour.b * 0.8;
    const l = o > c ? 0.3 : 0.5;
    const u = (l + (0.85 - l) * i * i) * (1 - night) + 0.3 * night;
    this.develop.balance.value.set((s / o) ** u, 1, (s / c) ** u);
  }
  draw(e = false) {
    const { renderer, scene, camera, clock, world } = this.ctx;
    const o = this.clock < 0 ? 0 : Math.max(0, clock.now - this.clock);
    this.clock = clock.now;
    camera.updateMatrixWorld();
    this.clean.copy(camera.projectionMatrix);
    this.cleanInverse.copy(camera.projectionMatrixInverse);
    stream.begin(camera, this.cutting);
    this.cutting &&= (this.gather.forget(), this.meter.snap(), false);
    if (this.paced && pace.share !== this.scaled) {
      this.scale();
      note('share', pace.share * 100);
    }
    this.tick.value = clock.frame % 61;
    this.balance();
    const { x, y, z } = camera.position;
    this.develop.height(y - (world?.groundY(x, z) ?? 0));
    this.gather.hold(this.passes > 1 || this.holding || (clock.paused && this.eye.equals(stream.view)));
    this.eye.copy(stream.view);
    if (this.passes > 1) {
      this.gather.forget();
    }
    const { toneMapping, outputColorSpace } = renderer;
    for (let i = 0; i < this.passes; i++) {
      swizzlesValue.value = (clock.frame * this.passes + i) % (this.passes > 1 ? 509 : 16);
      this.gather.shake(camera, renderTarget.width, renderTarget.height);
      renderer.toneMapping = toneMapping;
      renderer.outputColorSpace = outputColorSpace;
      renderer.setMRT(this.outputs);
      renderer.setRenderTarget(renderTarget);
      try {
        renderer.render(scene, camera);
        renderer.setMRT(null);
        renderer.toneMapping = 0;
        renderer.outputColorSpace = 'srgb-linear';
        renderer.setRenderTarget(renderTarget2);
        this.lit.draw(renderer, scene, camera);
      } finally {
        renderer.setMRT(null);
        camera.projectionMatrix.copy(this.clean);
        camera.projectionMatrixInverse.copy(this.cleanInverse);
      }
      this.gather.draw(renderer, camera, stream.view, stream.lastView);
    }
    this.glare.draw(renderer, this.gather.picture);
    targetsTable2.view.value.copy(stream.view);
    this.meter.draw(renderer, clock.paused ? 1 / 60 : o);
    this.picture.value = this.gather.picture;
    if (!e) {
      this.shows.draw(renderer);
    }
    renderer.toneMapping = toneMapping;
    renderer.outputColorSpace = outputColorSpace;
  }
  show() {
    const { renderer } = this.ctx;
    const { toneMapping, outputColorSpace } = renderer;
    renderer.toneMapping = 0;
    renderer.outputColorSpace = 'srgb-linear';
    this.shows.draw(renderer);
    renderer.toneMapping = toneMapping;
    renderer.outputColorSpace = outputColorSpace;
  }
}
