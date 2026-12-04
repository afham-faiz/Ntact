/**
 * The synthetic replay, performed by the porcelain hand.
 *
 * Each frame the 3D hand is posed from its script and drawn behind the tracking
 * overlay, and its own joints are read off as the 21 landmarks a hand-tracking
 * model reports. Those landmarks then go through the real tracker and engine, like
 * a camera's. So the overlay sits on the hand that is drawn, and what the engine
 * measures is this hand: a model, never a person, and never a measurement.
 *
 * Loaded only when a replay starts, so pages without one never download three.js.
 */
import * as THREE from 'three';
import type { FrameSource, SourceFrame } from '../../camera/trackingLoop';
import type { HandObservation } from '../../tracking/stabiliser';
import { v3, type Vec3 } from '../../tracking/vec';
import { rigPoseAt, type RigScript } from './poses';
import { applyPose, type Rig } from './rig';
import { lightScene, loadModel, mountHand, placeHand } from './scene';

/** The model's joints in the order hand-tracking landmarks are numbered, wrist first. */
const LANDMARK_BONES = [
  'wrist',
  'thumb-metacarpal',
  'thumb-phalanx-proximal',
  'thumb-phalanx-distal',
  'thumb-tip',
  ...['index', 'middle', 'ring', 'pinky'].flatMap((finger) =>
    ['phalanx-proximal', 'phalanx-intermediate', 'phalanx-distal', 'tip'].map((part) => `${finger}-finger-${part}`),
  ),
];

/** Vertical field of view, degrees: a long lens, so near fingers are not swollen. */
const FOV = 24;
/** Metres of the scene the picture is tall: the hand fills a little over half of it. */
const VIEW_HEIGHT = 0.27;
/** Metres the picture is at least wide, so a tall picture (a phone) still holds the spread thumb. */
const VIEW_WIDTH = 0.27;
/** The picture's middle sits this far below the middle of the hand, so the forearm runs to the bottom edge. */
const VIEW_DROP = 0.012;

export class RigReplaySource implements FrameSource {
  readonly kind = 'replay' as const;
  private startedAt: number | null = null;
  private done = false;
  private closed = false;
  private readonly duration: number;
  private readonly bones: THREE.Bone[];
  private readonly point = new THREE.Vector3();
  private shown = { width: 0, height: 0 };

  private constructor(
    private readonly script: RigScript,
    private readonly ratio: number,
    private readonly host: HTMLElement,
    private readonly renderer: THREE.WebGLRenderer,
    private readonly scene: THREE.Scene,
    private readonly camera: THREE.PerspectiveCamera,
    private readonly rig: Rig,
    private readonly turner: THREE.Group,
    private readonly cleanUp: () => void,
  ) {
    this.duration = script.keys.length > 0 ? script.keys[script.keys.length - 1].at : 0;
    this.bones = LANDMARK_BONES.map((name) => {
      const bone = rig.bones[name];
      if (!bone) throw new Error(`The hand model has no ${name} joint.`);
      return bone;
    });
  }

  /**
   * Draws into `host`, beneath what is already there. `aspect` is the picture's width over
   * its height, as for a recording. Throws when there is no WebGL or the model cannot load.
   */
  static async create(script: RigScript, host: HTMLElement, aspect: number): Promise<RigReplaySource> {
    // The renderer first: without WebGL this throws at once, before anything is downloaded.
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    let source: THREE.Object3D;
    try {
      source = await loadModel();
    } catch (error) {
      renderer.dispose();
      throw error;
    }
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.toneMapping = THREE.NeutralToneMapping;
    const canvas = renderer.domElement;
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = 'position:absolute;top:0;display:block;pointer-events:none';
    host.insertBefore(canvas, host.firstChild);

    const scene = new THREE.Scene();
    const unlight = lightScene(scene, renderer);
    const { turner, upright } = mountHand(scene, script.side);
    const placed = placeHand(source, upright, null);

    const camera = new THREE.PerspectiveCamera(FOV, aspect, 0.01, 10);
    const viewHeight = Math.max(VIEW_HEIGHT, VIEW_WIDTH / aspect);
    const distance = viewHeight / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    camera.position.set(0, -VIEW_DROP, distance);
    camera.lookAt(0, -VIEW_DROP, 0);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);

    return new RigReplaySource(script, aspect, host, renderer, scene, camera, placed.rig, turner, () => {
      placed.dispose();
      unlight();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    });
  }

  get ended(): boolean {
    return this.done;
  }

  aspect(): number {
    return this.ratio;
  }

  poll(now: number): SourceFrame | null {
    if (this.done) return null;
    if (this.startedAt === null) this.startedAt = now;
    let seconds = (now - this.startedAt) / 1000;
    if (seconds > this.duration) {
      if (!this.script.loop || this.duration <= 0) {
        this.done = true;
        return null;
      }
      seconds %= this.duration;
    }

    applyPose(this.rig, rigPoseAt(this.script.keys, seconds));
    const degrees = THREE.MathUtils.degToRad;
    this.turner.rotation.set(degrees(this.script.pitch), degrees(this.script.yaw), degrees(this.script.roll));
    this.scene.updateMatrixWorld(true);
    this.fit();
    this.renderer.render(this.scene, this.camera);
    return { observations: [this.observe()], inferenceMs: null, t: now };
  }

  /**
   * Places the picture where the overlay lays out a recording: as tall as the stage,
   * as wide as its shape makes it, centred. Done whenever the stage changes size.
   */
  private fit(): void {
    const height = this.host.clientHeight;
    const width = this.host.clientWidth;
    if (height === 0 || width === 0) return;
    const pictureWidth = height * this.ratio;
    const canvas = this.renderer.domElement;
    canvas.style.left = `${(width - pictureWidth) / 2}px`;
    if (this.shown.width === pictureWidth && this.shown.height === height) return;
    this.shown = { width: pictureWidth, height };
    this.renderer.setSize(pictureWidth, height);
  }

  /** The joints as a hand-tracking model reports them: in the picture, and in metres about the hand. */
  private observe(): HandObservation {
    const camera = this.camera;
    const inCamera: Vec3[] = [];
    const image: Vec3[] = [];
    for (const bone of this.bones) {
      bone.getWorldPosition(this.point);
      const local = this.point.clone().applyMatrix4(camera.matrixWorldInverse);
      // Hand-tracking axes: x to the right, y down, z away from the lens.
      inCamera.push(v3(local.x, -local.y, -local.z));
      const projected = this.point.project(camera);
      image.push(v3((projected.x + 1) / 2, (1 - projected.y) / 2, 0));
    }
    // Depth in the picture is given relative to the wrist, on the same scale as x.
    const wristDepth = inCamera[0].z;
    const pictureWidthAtWrist = 2 * wristDepth * Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * this.ratio;
    for (let index = 0; index < image.length; index += 1) image[index].z = (inCamera[index].z - wristDepth) / pictureWidthAtWrist;
    // In metres, about the middle of the hand.
    const centre = inCamera.reduce((sum, point) => v3(sum.x + point.x / inCamera.length, sum.y + point.y / inCamera.length, sum.z + point.z / inCamera.length), v3(0, 0, 0));
    const world = inCamera.map((point) => v3(point.x - centre.x, point.y - centre.y, point.z - centre.z));
    return { image, world, label: this.script.side === 'right' ? 'Right' : 'Left', score: 0.98 };
  }

  close(): void {
    if (this.closed) return;
    this.closed = true;
    this.done = true;
    this.cleanUp();
  }
}
