/**
 * What every porcelain hand shares: the model, its material, the light, and the
 * groups that stand it upright. Used by the hand figures (HandCanvas) and by the
 * synthetic replay (rigReplay), so both draw the same hand.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { Hand } from '../../domain/types';
import { extendForearm, rigOf, tint, type Highlight, type Rig } from './rig';

const MODEL_URL = `${import.meta.env.BASE_URL}models/hand/right.glb`;
const PORCELAIN = '#F2F3F6';
const GOLD = '#ECB424';

let modelPromise: Promise<THREE.Object3D> | null = null;
export function loadModel(): Promise<THREE.Object3D> {
  modelPromise ??= new GLTFLoader()
    .loadAsync(MODEL_URL)
    .then((gltf) => {
      // Once, before any copies: every hand shares this geometry until it takes its own.
      gltf.scene.traverse((object) => {
        if ((object as THREE.SkinnedMesh).isSkinnedMesh) extendForearm((object as THREE.SkinnedMesh).geometry);
      });
      return gltf.scene;
    })
    .catch((error: unknown) => {
      modelPromise = null;
      throw error;
    });
  return modelPromise;
}

/** A light room reflected in the porcelain, a key light and a cool rim. Returns what to dispose. */
export function lightScene(scene: THREE.Scene, renderer: THREE.WebGLRenderer): () => void {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = environment.texture;
  const key = new THREE.DirectionalLight('#FFFFFF', 1.4);
  key.position.set(0.5, 0.8, 1.2);
  const rim = new THREE.DirectionalLight('#BFD0FF', 0.9);
  rim.position.set(-1, 0.4, -0.8);
  scene.add(key, rim);
  return () => {
    environment.dispose();
    pmrem.dispose();
  };
}

export interface Mount {
  /** Scaled -1 across for a left hand: the model is a right hand. */
  mirror: THREE.Group;
  /** Turned to face the view asked for. 0 is palm to camera. */
  turner: THREE.Group;
  /** Palm to camera, fingers up. */
  upright: THREE.Group;
}

/** Mirror (for a left hand) > turn > upright (palm to camera, fingers up) > model. */
export function mountHand(scene: THREE.Scene, side: Hand): Mount {
  const mirror = new THREE.Group();
  const turner = new THREE.Group();
  const upright = new THREE.Group();
  mirror.scale.x = side === 'left' ? -1 : 1;
  upright.quaternion
    .setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI)
    .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2));
  mirror.add(turner);
  turner.add(upright);
  scene.add(mirror);
  return { mirror, turner, upright };
}

/**
 * A copy of the model with its own geometry and porcelain material, the `highlight`
 * digit in gold, centred on the middle of the hand and added to `upright`.
 */
export function placeHand(source: THREE.Object3D, upright: THREE.Group, highlight: Highlight): { model: THREE.Object3D; rig: Rig; dispose: () => void } {
  const model = cloneSkinned(source);
  const rig = rigOf(model);
  rig.mesh.frustumCulled = false;
  // Each hand gets its own copy of the geometry, so each can light a different digit.
  rig.mesh.geometry = rig.mesh.geometry.clone();
  rig.mesh.geometry.setAttribute('color', tint(rig, PORCELAIN, GOLD, highlight));
  rig.mesh.material = new THREE.MeshPhysicalMaterial({
    color: '#FFFFFF',
    vertexColors: true,
    roughness: 0.42,
    clearcoat: 0.3,
    clearcoatRoughness: 0.35,
    sheen: 0.4,
    sheenColor: new THREE.Color('#FFFFFF'),
  });
  const centre = rig.rest['middle-finger-metacarpal'].position.clone().lerp(rig.rest['middle-finger-tip'].position, 0.35);
  model.position.copy(centre).negate();
  upright.add(model);
  return {
    model,
    rig,
    dispose: () => {
      rig.mesh.geometry.dispose();
      (rig.mesh.material as THREE.Material).dispose();
    },
  };
}
