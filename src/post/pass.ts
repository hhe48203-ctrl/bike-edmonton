// @ts-nocheck
import { NodeMaterial, QuadMesh } from 'three/webgpu';

export const same = (value) => value;
export const same2 = (value) => value;
export const same3 = (value) => value;
export const same4 = (value) => value;
const PASSES_MS = 40;
const MOST_SKIPS = 8;
const made = new WeakSet();
const sparing = {
  until: Infinity,
  skips: 0,
  held: false,
};
/** Under the cover a frame builds only so many new passes, so that the page goes on answering taps. */
export function sparePasses(on) {
  sparing.until = on ? performance.now() + PASSES_MS : Infinity;
  if (on) {
    sparing.held = false;
  }
}
/** Whether the last sparing frame left passes out. */
export const passesHeld = () => sparing.held;
/** Whether a pass may be drawn now: always once it is made, else while this frame has time or after a few without. */
export function mayDraw(pass) {
  if (made.has(pass)) {
    return true;
  }
  if (performance.now() > sparing.until) {
    // Only the first pass left out counts, whatever number follow it in the same frame.
    sparing.skips += sparing.held ? 0 : 1;
    sparing.held = true;
    if (sparing.skips <= MOST_SKIPS) {
      return false;
    }
  }
  sparing.skips = 0;
  made.add(pass);
  return true;
}
export class Pass {
  quad;
  material = new NodeMaterial();
  target;
  onto;
  constructor(name, fragmentNode, target = null, onto = false) {
    this.target = target;
    this.onto = onto;
    this.material.name = name;
    this.material.depthTest = this.material.depthWrite = false;
    this.material.fragmentNode = fragmentNode;
    if (onto) {
      this.material.transparent = true;
      this.material.blending = 5;
      this.material.blendSrc = 200;
      this.material.blendDst = 202;
    }
    const i = 'pass ' + this.material.uuid;
    this.material.customProgramCacheKey = () => i;
    this.quad = new QuadMesh(this.material);
    this.quad.name = name;
    this.quad.userData.waits = true;
  }
  make(renderer) {
    const renderTarget = renderer.getRenderTarget();
    let { vertexNode } = this.material;
    this.quad.render({
      render: () => {
        vertexNode = this.material.vertexNode;
      },
    });
    this.material.vertexNode = vertexNode;
    renderer.setRenderTarget(this.target);
    const { depth } = renderer;
    renderer.depth = this.target?.depthBuffer ?? depth;
    const compileAsync = renderer.compileAsync(this.quad, this.quad.camera);
    renderer.depth = depth;
    renderer.setRenderTarget(renderTarget);
    return compileAsync;
  }
  draw(renderer, t = this.target) {
    if (!mayDraw(this)) {
      return;
    }
    renderer.setRenderTarget(t);
    const autoClear = renderer.autoClear;
    renderer.autoClear = !this.onto;
    this.quad.render(renderer);
    renderer.autoClear = autoClear;
  }
}
