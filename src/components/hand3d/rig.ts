/**
 * Bends the WebXR generic hand model by joint angles.
 *
 * The model's 26 bones are siblings, each placed directly in hand space, the way a
 * VR headset drives it from tracked joints. A joint's own axes follow WebXR: -Z
 * runs along the bone towards the fingertip and +Y points out of the back of the
 * hand, so flexion is a turn about the joint's own X axis.
 */
import * as THREE from 'three';
import type { Finger } from '../../domain/types';
import { LONG_FINGERS, type LongFinger } from '../../tracking/geometry';
import { digitBonePattern, type HandPose3D } from './poses';

/** The digits drawn in gold: one, several, all five or none. */
export type Highlight = Finger | readonly Finger[] | null;

export function highlightedDigits(highlight: Highlight | undefined): Finger[] {
  if (!highlight) return [];
  return typeof highlight === 'string' ? [highlight] : [...highlight];
}

export interface Rig {
  bones: Record<string, THREE.Bone>;
  rest: Record<string, { position: THREE.Vector3; quaternion: THREE.Quaternion }>;
  mesh: THREE.SkinnedMesh;
}

const PARTS = ['metacarpal', 'phalanx-proximal', 'phalanx-intermediate', 'phalanx-distal', 'tip'];
const THUMB = ['thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip'];
const BONE_NAME: Record<LongFinger, string> = { index: 'index', middle: 'middle', ring: 'ring', little: 'pinky' };
/** Degrees each finger fans out at full spread; positive is towards the thumb. */
const FAN: Record<LongFinger, number> = { index: 5, middle: 0, ring: -4, little: -9 };
const X = new THREE.Vector3(1, 0, 0);
const Y = new THREE.Vector3(0, 1, 0);
const FLEX = -1;

export function rigOf(model: THREE.Object3D): Rig {
  const bones: Record<string, THREE.Bone> = {};
  let mesh: THREE.SkinnedMesh | null = null;
  model.traverse((object) => {
    if ((object as THREE.Bone).isBone) bones[object.name] = object as THREE.Bone;
    if ((object as THREE.SkinnedMesh).isSkinnedMesh) mesh = object as THREE.SkinnedMesh;
  });
  if (!mesh) throw new Error('The hand model has no skinned mesh.');
  const rest = Object.fromEntries(Object.entries(bones).map(([name, bone]) => [name, { position: bone.position.clone(), quaternion: bone.quaternion.clone() }]));
  return { bones, rest, mesh };
}

const pivot = new THREE.Vector3();
const axis = new THREE.Vector3();
const turnBy = new THREE.Quaternion();

/** Turn joint `index` of a chain, and everything beyond it, about one of that joint's own axes. */
function turn(chain: THREE.Bone[], index: number, degrees: number, localAxis: THREE.Vector3) {
  if (!degrees) return;
  pivot.copy(chain[index].position);
  axis.copy(localAxis).applyQuaternion(chain[index].quaternion).normalize();
  turnBy.setFromAxisAngle(axis, THREE.MathUtils.degToRad(degrees));
  for (let k = index; k < chain.length; k += 1) {
    const bone = chain[k];
    if (k > index) bone.position.sub(pivot).applyQuaternion(turnBy).add(pivot);
    bone.quaternion.premultiply(turnBy);
  }
}

export function applyPose(rig: Rig, pose: HandPose3D) {
  for (const [name, bone] of Object.entries(rig.bones)) {
    bone.position.copy(rig.rest[name].position);
    bone.quaternion.copy(rig.rest[name].quaternion);
  }
  for (const finger of LONG_FINGERS) {
    const chain = PARTS.map((part) => rig.bones[`${BONE_NAME[finger]}-finger-${part}`]);
    const angles = pose.fingers[finger];
    turn(chain, 1, FAN[finger] * angles.spread, Y);
    turn(chain, 1, FLEX * angles.mcp, X);
    turn(chain, 2, FLEX * angles.pip, X);
    turn(chain, 3, FLEX * angles.dip, X);
  }
  const thumb = THUMB.map((name) => rig.bones[name]);
  turn(thumb, 0, -pose.thumb.cmcAcross, Y);
  turn(thumb, 0, FLEX * pose.thumb.cmcFlex, X);
  turn(thumb, 1, FLEX * pose.thumb.mcp, X);
  turn(thumb, 2, FLEX * pose.thumb.ip, X);
}

/** Metres the wrist is stretched into a forearm. */
export const FOREARM = 0.1;

/**
 * The model stops about two centimetres past the wrist, cut off at a slant. This
 * stretches that stump into a short forearm, so a hand can rise from the edge of a
 * picture: the cut end moves `length` further out, out of view, and the skin just
 * past the wrist crease stretches to meet it, widening a little as a forearm does.
 * Only the wrist bone carries those vertices, so the forearm still moves with the hand.
 * Changes `geometry` in place.
 */
export function extendForearm(geometry: THREE.BufferGeometry, length = FOREARM) {
  const position = geometry.getAttribute('position');
  const normal = geometry.getAttribute('normal');
  // In the model's own space the fingers point along -Y, so the arm runs along +Y.
  const from = 0.05; // the wrist crease
  const to = 0.062; // just short of the slanted cut
  let cx = 0;
  let cz = 0;
  let count = 0;
  for (let v = 0; v < position.count; v += 1) {
    if (position.getY(v) < from) continue;
    cx += position.getX(v);
    cz += position.getZ(v);
    count += 1;
  }
  if (count === 0) return;
  cx /= count;
  cz /= count;
  const n = new THREE.Vector3();
  for (let v = 0; v < position.count; v += 1) {
    const y = position.getY(v);
    if (y <= from) continue;
    const k = Math.min(1, (y - from) / (to - from));
    const s = k * k * (3 - 2 * k);
    const slope = (6 * k * (1 - k)) / (to - from);
    const sx = 1 + 0.08 * s; // through the forearm, palm to back
    const sz = 1 + 0.2 * s; // across it
    position.setXYZ(v, cx + (position.getX(v) - cx) * sx, y + length * s, cz + (position.getZ(v) - cz) * sz);
    if (normal) {
      n.set(normal.getX(v) / sx, normal.getY(v) / (1 + length * slope), normal.getZ(v) / sz).normalize();
      normal.setXYZ(v, n.x, n.y, n.z);
    }
  }
  position.needsUpdate = true;
  if (normal) normal.needsUpdate = true;
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
}

/**
 * Vertex colours: `base` everywhere, `accent` on the highlighted digit, blended by how
 * much of each vertex that digit's bones carry so the edge is soft at the knuckle.
 */
export function tint(rig: Rig, base: string, accent: string, highlight: Highlight): THREE.BufferAttribute {
  const geometry = rig.mesh.geometry;
  const skinIndex = geometry.getAttribute('skinIndex');
  const skinWeight = geometry.getAttribute('skinWeight');
  const patterns = highlightedDigits(highlight).map(digitBonePattern);
  const lit = new Set<number>();
  rig.mesh.skeleton.bones.forEach((bone, index) => (patterns.some((pattern) => pattern.test(bone.name)) ? lit.add(index) : undefined));
  const from = new THREE.Color(base);
  const to = new THREE.Color(accent);
  const colour = new THREE.Color();
  const values = new Float32Array(skinIndex.count * 3);
  for (let v = 0; v < skinIndex.count; v += 1) {
    let weight = 0;
    for (let c = 0; c < 4; c += 1) if (lit.has(skinIndex.getComponent(v, c))) weight += skinWeight.getComponent(v, c);
    colour.copy(from).lerp(to, THREE.MathUtils.smoothstep(weight, 0.35, 0.7));
    values.set([colour.r, colour.g, colour.b], v * 3);
  }
  return new THREE.BufferAttribute(values, 3);
}
