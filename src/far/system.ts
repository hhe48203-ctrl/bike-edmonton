// @ts-nocheck
import fileManifest from '../core/file-manifest.js';
import workerUrl from './places-worker.ts?worker&url';
import workerUrl2 from './plain-worker.ts?worker&url';
import {
  BufferAttribute,
  BufferGeometry,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  Sphere,
  Vector3,
} from 'three/webgpu';
import { workerOf } from '../core/worker-of.ts';
import { RoadClass, RoadFlag } from '../world/schema.ts';
import { loading } from '../core/loading.ts';
import { letGo } from '../core/let-go.ts';
import { isPhone, workerName } from '../core/quality.ts';
import { freeGeometryOf } from '../core/free-geometry.ts';
import { runOf, sightOf } from '../core/cull/bearings.ts';
import { farSpaceOf } from './far-space.ts';
import { inSlices } from '../core/work.ts';
import { reliefsOf2 } from './reliefs.ts';
import { listWallLists } from './wall-lists.ts';
import {
  doWallsMaterial,
  roadsOf as roadsOf2,
  wallsMaterialOf10,
  wallsMaterialOf12,
  wallsMaterialOf9,
} from './walls-material.ts';
import { doPhotos, photosValue } from './photos.ts';
import { readiness } from '../core/readiness.ts';
import {
  FAR_AREA,
  index,
  numbersList,
  numbersNumber,
  numbersNumber7,
  numbersTable2,
  numbersTable3,
} from './numbers.ts';
import { makeSectors } from './sectors.ts';
import { doBuffers } from './buffers.ts';
import { doAmbientNode, doAmbientNode2 } from '../light/ambient-node.ts';

class System {
  constructor(e) {
    return workerOf(workerUrl, {
      type: 'module',
      ...e,
    });
  }
}
class System2 {
  constructor(e) {
    return workerOf(workerUrl2, {
      type: 'module',
      ...e,
    });
  }
}
const far = 60000;
const cos = Math.cos(0.004);
const systemNumber = 70;
const systemNumber2 = 85;
const systemNumber3 = 74;
const systemNumber4 = 4000;
const systemNumber5 = 400;
const systemNumber6 = 10;
const systemNumber7 = 300;
const systemNumber8 = 20;
const systemValue = (navigator.hardwareConcurrency || 4) > 5 ? 3 : 1;
const systemText = 'far/landmarks.bin.gz';
const systemNumber9 = systemText in fileManifest;
const systemNumber10 = 3 + (systemNumber9 ? 1 : systemValue);
const doSystem = (geometry, instanceCount) => {
  if (geometry instanceof InstancedBufferGeometry) {
    geometry.instanceCount = instanceCount;
  } else {
    geometry.setDrawRange(0, instanceCount);
  }
};
const boundingSphere = new Sphere(new Vector3(), 100000);
export const system = (() => {
  const list = [];
  const squaresHeld = list;
  const vector3 = new Vector3();
  const vector3_2 = new Vector3(0, -1, 0);
  const vector3_3 = new Vector3();
  const vector3_4 = new Vector3(Infinity, 0, 0);
  const vector3_5 = new Vector3(Infinity, 0, 0);
  const vector3_6 = new Vector3(Infinity, 0, 0);
  const vector3_7 = new Vector3(Infinity, 0, 0);
  let c = 0;
  const fn = () => {
    c ||= performance.now();
    return isPhone() && !m && performance.now() - c > systemNumber11;
  };
  let worker = null;
  let d = 0;
  let f = false;
  let p = false;
  let m = false;
  let stands = false;
  let v = false;
  let y = false;
  let b = false;
  let visible = false;
  let S = 1;
  let stand = 0;
  let w;
  let T;
  let list2 = [];
  let from = [];
  let O = 0;
  function fn2(ctx, t, n, name, i = 0, a = 0, renderOrder = 0.3) {
    const mesh = new Mesh(t, n);
    mesh.name = name;
    mesh.renderOrder = renderOrder;
    mesh.position.set(i, 0, a);
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    mesh.updateMatrixWorld(true);
    mesh.receiveShadow = true;
    mesh.castShadow = false;
    ctx.scene.add(mesh);
    return mesh;
  }
  function fn3(mesh, instanceCount, fn) {
    if (instanceCount) {
      mesh.castShadow = true;
      mesh.layers.enable(4);
      mesh.onBeforeShadow = (e, n, r, i, geometry) => doSystem(geometry, instanceCount);
      mesh.onAfterShadow = (e, t, r, i, geometry) => doSystem(geometry, fn());
    }
  }
  let j = false;
  let text = 'there';
  let P = 0;
  let now = 0;
  let F = 0;
  let I = true;
  let L = false;
  const packed = [];
  const list3 = [];
  function fn4(ctx, t) {
    const sphere = new Sphere(
      new Vector3(0, t.top / 2, 0),
      Math.hypot((t.side ?? numbersNumber) * 0.75, t.top / 2 + 60),
    );
    const instancedBufferGeometry = new InstancedBufferGeometry();
    const geometry = new BufferGeometry();
    const a = {
      square:
        isPhone() || ctx.webgpu
          ? {
              ...t,
              walls: {
                cuts: t.walls.cuts,
              },
              faces: {
                cuts: t.faces.cuts,
              },
            }
          : t,
      cut: 0,
    };
    instancedBufferGeometry.setAttribute('position', new InstancedBufferAttribute(t.walls.ends, 4, true));
    for (const e of ['rise', 'paint', 'bays', 'pane']) {
      instancedBufferGeometry.setAttribute(e, new InstancedBufferAttribute(t.walls[e], 4, true));
    }
    instancedBufferGeometry.setIndex(bufferAttribute);
    geometry.setAttribute('position', new BufferAttribute(t.faces.place, 4, true));
    for (const e of ['facing', 'paint', 'bays']) {
      geometry.setAttribute(e, new BufferAttribute(t.faces[e], 4, true));
    }
    geometry.setIndex(new BufferAttribute(t.faces.index, 1, isPhone()));
    instancedBufferGeometry.instanceCount = t.walls.cuts[0];
    instancedBufferGeometry.boundingSphere = geometry.boundingSphere = sphere;
    if (t.walls.cuts[0]) {
      fn3(
        (a.walls = fn2(ctx, instancedBufferGeometry, w, 'far walls', t.x, t.z)),
        t.walls.cuts[index],
        () => a.square.walls.cuts[a.cut],
      );
    }
    if (isPhone()) {
      const level = freeGeometryOf(ctx.renderer);
      if (t.walls.cuts[0]) {
        level.upload(instancedBufferGeometry);
      }
      if (t.faces.cuts[0]) {
        level.upload(geometry);
      }
      const { cuts, ...o } = t.walls;
      const { cuts: cuts2, ...c } = t.faces;
      letGo(...Object.values(o), ...Object.values(c));
    }
    if (t.faces.cuts[0]) {
      fn3(
        (a.faces = fn2(ctx, geometry, T, 'far roofs', t.x, t.z)),
        t.faces.cuts[index],
        () => a.square.faces.cuts[a.cut],
      );
    }
    if (ctx.webgpu && !isPhone()) {
      for (const mesh of [a.walls, a.faces]) {
        if (mesh) mesh.onAfterRender = releaseFarAttributes;
      }
    }
    return a;
  }
  function releaseFarAttributes(renderer, scene, camera, geometry) {
    const drop = (attribute) => {
      if (attribute && renderer.backend.has(attribute) && renderer.backend.get(attribute).buffer) {
        attribute.array = new attribute.array.constructor(0);
      }
    };
    for (const attribute of Object.values(geometry.attributes)) drop(attribute);
    if (geometry.index !== bufferAttribute) drop(geometry.index);
    delete this.onAfterRender;
  }
  function fn5(t, n, r) {
    for (const r of n) {
      list.push(fn4(t, r));
    }
    vector3_4.x = Infinity;
    I = true;
    if (r) {
      loading.version++;
    }
  }
  function* fn6(ctx, middles) {
    for (const [index, middle] of middles.entries()) {
      const { geometry } = list2[index];
      const count = middle.length;
      freeGeometryOf(ctx.renderer).corners(geometry, new BufferAttribute(middle, 1));
      geometry.setDrawRange(0, count);
      yield;
    }
    F--;
    fn7();
  }
  function fn7() {
    if (!F && text === 'coming' && L) {
      text = 'there';
      readiness.stands = I = true;
      now = performance.now();
      fn9();
      loading.version++;
      performance.mark('far lists back');
    }
  }
  function* fn8(t, n) {
    F++;
    for (const r of n) {
      const n = fn4(t, r);
      list.push(n);
      for (const mesh of [n.walls, n.faces]) {
        if (mesh && visible) {
          mesh.layers.disable(0);
        }
      }
      vector3_4.x = Infinity;
      I = true;
      yield;
    }
    F--;
  }
  function fn9() {
    for (const { walls, faces } of list3) {
      for (const mesh of [walls, faces]) {
        if (mesh) {
          mesh.visible = text !== 'there';
        }
      }
    }
  }
  function fn10(ctx, list) {
    const extra = freeGeometryOf(ctx.renderer);
    if (list.length) {
      loading.left++;
    }
    for (const { walls, faces } of list.splice(0)) {
      for (const mesh of [walls, faces]) {
        if (mesh) {
          ctx.scene.remove(mesh);
          if (mesh === walls) {
            mesh.geometry.setIndex(null);
          }
          extra.free(mesh);
        }
      }
    }
  }
  const freeSquares = fn10;
  function fn11(ctx) {
    fn10(ctx, list);
    for (const mesh of list2) {
      freeGeometryOf(ctx.renderer).corners(mesh.geometry, new BufferAttribute(new Uint32Array(3), 1));
      mesh.geometry.setDrawRange(0, 0);
    }
    text = 'gone';
    readiness.stands = false;
    fn9();
  }
  function fn12(ctx, t) {
    doWallsMaterial('roads', roadsOf2(t.roads, numbersTable3.w, numbersTable3.h, true));
    doWallsMaterial('near', roadsOf2(t.near, FAR_AREA.w, FAR_AREA.h, false));
    doWallsMaterial('wide', roadsOf2(t.wide, numbersTable2.w, numbersTable2.h, false));
    const bufferAttribute = new BufferAttribute(t.ground.position, 4, isPhone());
    list2.forEach((mesh, index) => {
      for (const { geometry } of [mesh, ...from.map((e) => e.land[index])]) {
        geometry.setAttribute('position', bufferAttribute);
      }
      if (text === 'gone') {
        mesh.geometry.setDrawRange(0, 0);
      } else {
        mesh.geometry.setIndex(new BufferAttribute(index ? t.ground.coast : t.ground.dry, 1));
      }
      mesh.visible = true;
      if (isPhone()) {
        freeGeometryOf(ctx.renderer).upload(mesh.geometry);
      }
    });
    if (isPhone()) {
      letGo(t.ground.position, t.ground.dry, t.ground.coast);
    }
    f = true;
  }
  function fn13(ctx) {
    const paint = new Uint8Array(4);
    const index = new Uint32Array(3);
    from = [0, 1].map(() => {
      const instancedBufferGeometry = new InstancedBufferGeometry();
      const bufferGeometry = new BufferGeometry();
      instancedBufferGeometry.setIndex(bufferAttribute);
      instancedBufferGeometry.boundingSphere = bufferGeometry.boundingSphere = boundingSphere;
      return {
        walls: fn2(ctx, instancedBufferGeometry, w, 'far walls seen'),
        faces: fn2(ctx, bufferGeometry, T, 'far roofs seen'),
        land: [],
      };
    });
    const r = {
      walls: {
        ends: new Float32Array(4),
        rise: new Uint16Array(4),
        paint,
        bays: paint,
        pane: paint,
      },
      faces: {
        place: new Float32Array(12),
        facing: new Int8Array(12),
        paint: new Uint8Array(12),
        bays: new Uint8Array(12),
        index,
      },
    };
    for (const t of from) {
      for (const n of fn14(ctx, t, r)) {
      }
      t.walls.visible = t.faces.visible = false;
    }
    const cuts = new Uint32Array(numbersList.length).fill(1);
    const a = fn4(ctx, {
      x: 0,
      z: 0,
      top: 0,
      walls: {
        ends: new Int16Array(4),
        rise: new Uint16Array(4),
        paint,
        bays: paint,
        pane: paint,
        cuts,
      },
      faces: {
        place: new Int16Array(12),
        facing: new Int8Array(12),
        paint: new Uint8Array(12),
        bays: new Uint8Array(12),
        index: new Uint32Array(3),
        cuts: cuts.map((cut) => cut * 3),
      },
    });
    a.walls.visible = a.faces.visible = false;
    list2 = [false, true].map((t) => {
      const n = wallsMaterialOf12(ctx, t);
      const fn = (t) => {
        const geometry = new BufferGeometry();
        geometry.setAttribute(
          'position',
          new BufferAttribute(isPhone() ? new Int16Array(12) : new Float32Array(12), 4, isPhone()),
        );
        geometry.setIndex(new BufferAttribute(new Uint32Array(3), 1));
        geometry.boundingSphere = boundingSphere;
        const mesh = fn2(ctx, geometry, n, t, 0, 0, 0.6);
        mesh.visible = false;
        return mesh;
      };
      for (const e of from) {
        e.land.push(fn(n.name + ' seen'));
      }
      return fn(n.name);
    });
  }
  function* fn14(e, t, n) {
    const { renderer } = e;
    const geometry = t.walls.geometry;
    const geometry2 = t.faces.geometry;
    yield* doBuffers(renderer, geometry, 'position', n.walls.ends, true);
    for (const e of ['rise', 'paint', 'bays', 'pane']) {
      yield* doBuffers(renderer, geometry, e, n.walls[e], true);
    }
    geometry.instanceCount = n.walls.ends.length / 4;
    yield* doBuffers(renderer, geometry2, 'position', n.faces.place);
    for (const e of ['facing', 'paint', 'bays']) {
      yield* doBuffers(renderer, geometry2, e, n.faces[e]);
    }
    yield* doBuffers(renderer, geometry2, null, n.faces.index);
    geometry2.setDrawRange(0, n.faces.index.length);
  }
  function* fn15(ctx, t) {
    const from2 = from[1 - O];
    yield* fn14(ctx, from2, t);
    for (const [index, { index: ends, ...order }] of [t.dry, t.coast].entries()) {
      const { geometry } = from2.land[index];
      yield* doBuffers(ctx.renderer, geometry, null, ends);
      geometry.setDrawRange(0, ends.length);
      from2.land[index].onBeforeRender = (renderer, scene, camera) => {
        runOf(order, sightOf(camera, sight), run);
        geometry.setDrawRange(run.start, run.count);
      };
    }
    if (t.cast) {
      const list = [];
      for (const r of t.cast) {
        const t = fn4(ctx, r);
        for (const mesh of [t.walls, t.faces]) {
          if (mesh) {
            mesh.layers.set(4);
            mesh.visible = false;
          }
        }
        list.push(t);
        yield;
      }
      fn10(ctx, list3);
      list3.push(...list);
      fn9();
      if (!(vector3_7.distanceToSquared(vector3_3) < systemNumber5 * systemNumber5)) {
        loading.version++;
      }
      vector3_7.set(...t.eye);
    }
    if (isPhone()) {
      letGo(...Object.values(t.walls), ...Object.values(t.faces), t.dry.index, t.coast.index);
    }
    O = 1 - O;
    vector3_5.set(...t.eye);
    if (visible) {
      fn17();
    }
  }
  function fn16() {
    vector3_4.copy(vector3_3);
    const t = numbersNumber7 * S;
    for (const n of list) {
      const { square } = n;
      const half = (square.side ?? numbersNumber) / 2;
      const i = Math.max(Math.abs(square.x - vector3_3.x) - half, 0);
      const a = Math.max(Math.abs(square.z - vector3_3.z) - half, 0);
      const distance = Math.hypot(i, a, vector3_3.y * 0.7) * t;
      let cut = 0;
      while (cut + 1 < numbersList.length && numbersList[cut + 1] <= distance) {
        cut++;
      }
      n.cut = cut;
      if (n.walls) {
        doSystem(n.walls.geometry, square.walls.cuts[cut]);
      }
      if (n.faces) {
        doSystem(n.faces.geometry, square.faces.cuts[cut]);
      }
    }
  }
  function fn17() {
    const fn = (mesh, t) => {
      if (mesh) {
        if (t) {
          mesh.layers.enable(0);
        } else {
          mesh.layers.disable(0);
        }
      }
    };
    for (const n of list) {
      fn(n.walls, !visible);
      fn(n.faces, !visible);
    }
    for (const mesh of list2) {
      mesh.visible = !visible;
    }
    from.forEach((e, index) => {
      for (const mesh of [e.walls, e.faces, ...e.land]) {
        mesh.visible = visible && index === O;
      }
    });
  }
  let fn18 = () => undefined;
  let sectors = null;
  return {
    name: 'far',
    needs: systemNumber9 ? [...photosValue, systemText] : photosValue,
    start(ctx) {
      const { manifest, city } = ctx.world.data;
      const { t } = city;
      S = ctx.quality.tier === 'phone' ? 1.8 : 1;
      ctx.camera.far = far;
      ctx.camera.updateProjectionMatrix();
      doPhotos(ctx.files)
        .catch((error) => console.error('the aerial photo did not load', error))
        .finally(() => {
          p = true;
          performance.mark('far photos');
        });
      if (!manifest.shore.length || !manifest.far.length) {
        d = systemNumber10;
        f = m = true;
        return;
      }
      w = wallsMaterialOf9(ctx);
      T = wallsMaterialOf10(ctx);
      fn13(ctx);
      if (isPhone()) {
        const option = ctx.options.get('ride');
        j = ctx.options.shot === null && option !== '1' && option !== 'back';
        if (!j) {
          text = 'gone';
          readiness.stands = false;
        }
        ctx.bus.on('map.fly', ({ phase }) => {
          j = phase !== 'street';
        });
        fn18 = () => {
          text = 'coming';
          L = false;
          F++;
          worker.postMessage({
            job: 'again',
          });
          fn3(System2, 'far lists', {
            job: 'back',
            packed,
          });
        };
      }
      const fn = (e) => {
        console.error('the far city failed', e);
        stands = readiness.stands = true;
      };
      const coast = Array.from(
        {
          length: t.coast.rows,
        },
        (_, index) =>
          Float32Array.from(
            t.coastPoints.xz.subarray(t.coast.point[index] * 2, t.coast.point[index + 1] * 2),
            (e) => e / 100,
          ),
      );
      const terrain = {
        reliefs: reliefsOf2(t.relief, t.reliefY.y),
        coast,
      };
      const s = {};
      let bare = null;
      function fn2(bare2) {
        if (worker) {
          worker.postMessage(
            {
              job: 'bare',
              bare: bare2,
            },
            [bare2.position, bare2.dry, bare2.coast].flatMap((e) => ('buffer' in e ? [e.buffer] : [])),
          );
        } else {
          bare = bare2;
        }
      }
      function fn3(t, text2, r, a = 3) {
        const worker2 = new t({
          name: workerName(text2),
        });
        const c = r.job !== 'whole' && r.job !== 'look';
        let f = false;
        worker2.onerror = (error) => {
          if (f || !a) {
            fn(error.message);
          } else {
            worker2.terminate();
            setTimeout(() => {
              const e = fn3(t, text2, r, a - 1);
              if (!c) {
                worker = e;
              }
            }, 500);
          }
        };
        worker2.onmessage = ({ data }) => {
          if (!f && r.job === 'look') {
            letGo(r.map);
          }
          f = true;
          if ('squares' in data) {
            for (const error of data.errors) {
              console.error(error);
            }
            if (!isPhone()) {
              fn4(data.squares);
            }
            if (text === 'there') {
              fn5(ctx, data.squares, !data.more);
            } else if (isPhone()) {
              letGo(...listWallLists(data.squares));
            }
            if (data.more) {
              return;
            }
            d++;
            performance.mark('far ' + text2 + ' ' + d);
            if (!isPhone()) {
              worker2.terminate();
            }
          } else if ('packed' in data) {
            packed.push({
              all: new Blob(data.packed),
              lengths: data.packed.map((e) => e.byteLength),
            });
            P++;
            letGo(...data.packed);
            worker2.terminate();
            s[r.job]?.();
            delete s[r.job];
            s.look?.();
          } else if ('back' in data) {
            if (!data.left) {
              worker2.terminate();
            }
            inSlices(fn8(ctx, data.back)).then(() => {
              if (data.left) {
                worker2.postMessage({
                  job: 'next',
                });
              } else {
                L = true;
                fn7();
              }
            }, fn);
          } else if ('map' in data) {
            worker2.terminate();
            s.look = () => {
              if (!(P < systemNumber10)) {
                delete s.look;
                fn9({
                  job: 'look',
                  map: data.map,
                  packed,
                });
              }
            };
            s.look();
          } else if ('ground' in data) {
            fn12(ctx, data);
            performance.mark('far ground');
            fn2(data.bare);
          } else if ('dry' in data) {
            inSlices(fn6(ctx, [data.dry, data.coast])).catch(fn);
          } else if ('soft' in data) {
            doAmbientNode2(data.soft);
          } else if ('shade' in data) {
            doAmbientNode(data.shade);
            v = false;
            m = true;
            performance.mark('far shade');
          } else if ('seen' in data) {
            inSlices(fn15(ctx, data.seen)).then(() => {
              y = false;
            }, fn);
          } else {
            fn(data.error);
          }
        };
        worker2.postMessage(r);
        return worker2;
      }
      const list = [];
      const fn4 = (squares) => {
        if (worker) {
          worker.postMessage({
            job: 'keep',
            squares,
          });
        } else {
          list.push(squares);
        }
      };
      const fn9 = (e) => {
        worker = fn3(System2, 'far city', e);
        for (const e of list.splice(0)) {
          fn4(e);
        }
        if (bare) {
          fn2(bare);
        }
      };
      if (manifest.sectors && !isPhone()) {
        sectors = makeSectors({
          sectors: manifest.sectors,
          bytes: ctx.files.bytes,
          terrain,
          worker: new System2({ name: workerName('far sectors') }),
          failed: (e) => console.error('houses on the horizon failed', e),
          add(sector, squares) {
            fn4(squares);
            const count = squaresHeld.length;
            fn5(ctx, squares, true);
            const added = squaresHeld.slice(count);
            for (const { walls, faces } of added) {
              for (const mesh of [walls, faces]) {
                if (mesh && visible) {
                  mesh.layers.disable(0);
                }
              }
            }
            return added;
          },
          remove(sector, squares) {
            worker?.postMessage({ job: 'drop', sector });
            for (const e of squares) {
              squaresHeld.splice(squaresHeld.indexOf(e), 1);
            }
            freeSquares(ctx, squares);
          },
        });
      }
      if (systemNumber9) {
        ctx.files.bytes(systemText).then((file) => {
          fn3(System2, 'far landmarks', {
            job: 'opened',
            file,
          });
        }, fn);
      } else {
        for (let i = 0; i < systemValue; i++) {
          fn3(System, 'far landmarks', {
            job: 'landmarks',
            terrain,
            share: [i, systemValue],
          });
        }
      }
      const fn10 = (list) => Promise.all(list.map((t) => ctx.files.bytes('world/' + t.file)));
      Promise.all([fn10(manifest.far), fn10(manifest.shore)])
        .then(([far, shore]) => {
          const fn = () => {
            fn3(System, 'far island', {
              job: 'island',
              terrain,
              far,
            });
          };
          const island = () => {
            fn3(System2, 'far shores', {
              job: 'shore',
              terrain,
              shore,
            });
          };
          const fn2 = () => {
            fn3(System2, 'far ground', {
              job: 'ground',
              terrain,
              shore,
              roads: roadsOf(city),
            });
          };
          if (isPhone()) {
            s.island = island;
            s.shore = () => {
              fn3(System2, 'far heights', {
                job: 'survey',
                terrain,
                far,
                shore,
              });
            };
            fn();
            fn2();
          } else {
            fn();
            island();
            fn2();
            fn9({
              job: 'whole',
              terrain,
              far,
              shore,
            });
          }
        })
        .catch(fn);
    },
    frame(e, ctx) {
      vector3_3.copy(ctx.camera.position);
      vector3.copy(ctx.sky.sunDir);
      sectors?.look(vector3_3.x, vector3_3.y - ctx.world.groundY(vector3_3.x, vector3_3.z), vector3_3.z);
      if (
        !worker ||
        stands ||
        (!v &&
          vector3.y > 0.02 &&
          vector3.dot(vector3_2) < cos &&
          (vector3_2.copy(vector3),
          (v = true),
          worker.postMessage({
            job: 'sun',
            sun: [vector3.x, vector3.y, vector3.z],
          })),
        d < systemNumber10 || !f)
      ) {
        return;
      }
      const y2 = vector3_3.y - ctx.world.groundY(vector3_3.x, vector3_3.z);
      b = y2 < (b ? systemNumber2 : systemNumber);
      const l = Math.min(systemNumber7, farSpaceOf() - systemNumber8);
      if (isPhone() && P === systemNumber10) {
        const now2 = performance.now();
        if (j || y2 > systemNumber3 || !visible) {
          now = now2;
          if (text === 'gone' && (j || y2 > systemNumber3)) {
            fn18();
          }
        } else if (text === 'there' && now2 - now > systemNumber4) {
          fn11(ctx);
        }
      }
      if (
        (b || (text !== 'there' && y2 < systemNumber2 * 1.5)) &&
        !y &&
        (vector3_6.distanceToSquared(vector3_3) > 100 || Math.abs(l - stand) > systemNumber6)
      ) {
        stand = l;
        vector3_6.copy(vector3_3);
        y = true;
        worker.postMessage({
          job: 'eye',
          eye: [vector3_3.x, vector3_3.y, vector3_3.z],
          ahead: Math.atan2(-ctx.camera.matrixWorld.elements[10], -ctx.camera.matrixWorld.elements[8]),
          stand,
        });
      }
      const p = text === 'there' ? b && vector3_5.distanceToSquared(vector3_3) < 2025 : vector3_5.x < Infinity;
      if (p !== visible || I) {
        visible = p;
        I = false;
        fn17();
      }
      if (!visible && vector3_4.distanceToSquared(vector3_3) > 600) {
        fn16();
      }
    },
    ready: () =>
      stands ||
      (d === systemNumber10 &&
        (!sectors || sectors.settled()) &&
        f &&
        p &&
        (((m || vector3.y <= 0.02) && !v) || fn()) &&
        (b ? visible && !y : text === 'there' && !F)),
  };
})();
const systemNumber11 = 2000;
const sight = { x: 0, z: 0, all: true, from: 0, to: 0 };
const run = { start: 0, count: 0 };
const bufferAttribute = new BufferAttribute(Uint16Array.of(0, 1, 2, 0, 2, 3), 1);
function roadsOf({ t }) {
  const { edges, edgePoints } = t;
  const list = [];
  for (let i = 0; i < edges.rows; i++) {
    if (edges.cls[i] >= RoadClass.Pedestrian || edges.flags[i] & (RoadFlag.Bridge | RoadFlag.Tunnel)) {
      continue;
    }
    const point = edges.point[i];
    const point2 = edges.point[i + 1];
    list.push(edges.width[i] / 100, point2 - point);
    for (let point3 = point; point3 < point2; point3++) {
      list.push(edgePoints.xyz[point3 * 3] / 100, edgePoints.xyz[point3 * 3 + 2] / 100);
    }
  }
  return Float32Array.from(list);
}
