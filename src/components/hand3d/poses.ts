/**
 * Poses for the 3D hand, as joint angles in degrees: the way a hand therapist
 * describes a hand, not as points in space. Bending a natural model by angles
 * keeps its own proportions, so a fist folds like a hand whatever the pose.
 *
 * These are illustrative positions for figures and animation. Nothing here was
 * measured from a person.
 */
import type { Finger } from '../../domain/types';
import { LONG_FINGERS, type LongFinger } from '../../tracking/geometry';

export interface FingerAngles {
  mcp: number;
  pip: number;
  dip: number;
  /** Spread in the plane of the palm, 0 together to 1 a relaxed fan. */
  spread: number;
}

export interface ThumbAngles {
  /** Carpometacarpal, about the metacarpal's own X axis: positive swings the thumb in across the palm. */
  cmcFlex: number;
  /** Carpometacarpal, about its own Y axis: positive draws the thumb back towards the palm, negative brings it out in front of bent fingers. */
  cmcAcross: number;
  mcp: number;
  ip: number;
}

export interface HandPose3D {
  fingers: Record<LongFinger, FingerAngles>;
  thumb: ThumbAngles;
}

export type PoseName = 'open' | 'fist' | 'hook' | 'tabletop' | 'straight-fist';

function uniform(finger: FingerAngles, thumb: ThumbAngles): HandPose3D {
  return { fingers: { index: { ...finger }, middle: { ...finger }, ring: { ...finger }, little: { ...finger } }, thumb: { ...thumb } };
}

/** The tendon-gliding positions, plus an open hand. */
export const POSES: Record<PoseName, HandPose3D> = {
  open: uniform({ mcp: 0, pip: 0, dip: 0, spread: 1 }, { cmcFlex: 0, cmcAcross: 0, mcp: 0, ip: 0 }),
  // The thumb wraps over the front of the index and middle fingers, as in a real fist, not into them.
  fist: uniform({ mcp: 85, pip: 100, dip: 60, spread: 0 }, { cmcFlex: 25, cmcAcross: -30, mcp: 40, ip: 30 }),
  hook: uniform({ mcp: 0, pip: 95, dip: 65, spread: 0.3 }, { cmcFlex: 6, cmcAcross: 8, mcp: 10, ip: 10 }),
  tabletop: uniform({ mcp: 82, pip: 0, dip: 0, spread: 0.2 }, { cmcFlex: 8, cmcAcross: 12, mcp: 10, ip: 12 }),
  'straight-fist': uniform({ mcp: 85, pip: 95, dip: 0, spread: 0 }, { cmcFlex: 14, cmcAcross: 26, mcp: 30, ip: 30 }),
};

/**
 * The thumb brought to one fingertip, that finger coming in to meet it: tip to tip,
 * pad to pad. Solved on the model itself so the thumb meets the finger without
 * passing through any other (local/scripts/solve-opposition.ts).
 */
const OPPOSITION: Record<LongFinger, { finger: FingerAngles; thumb: ThumbAngles }> = {
  index: { finger: { mcp: 50, pip: 55, dip: 25, spread: 0.6 }, thumb: { cmcFlex: 26, cmcAcross: -22, mcp: 22, ip: 22 } },
  middle: { finger: { mcp: 55, pip: 60, dip: 30, spread: 0.6 }, thumb: { cmcFlex: 36, cmcAcross: -10, mcp: 22, ip: 22 } },
  ring: { finger: { mcp: 62, pip: 68, dip: 34, spread: 0.6 }, thumb: { cmcFlex: 47, cmcAcross: -44, mcp: 22, ip: 22 } },
  little: { finger: { mcp: 70, pip: 72, dip: 38, spread: 0.6 }, thumb: { cmcFlex: 44, cmcAcross: -64, mcp: 40, ip: 34 } },
};

export function oppositionPose(toward: LongFinger): HandPose3D {
  const pose = uniform({ mcp: 0, pip: 0, dip: 0, spread: 0.6 }, OPPOSITION[toward].thumb);
  pose.fingers[toward] = { ...OPPOSITION[toward].finger };
  return pose;
}

/** One finger bent on its own, the others open. */
export function oneFingerPose(finger: LongFinger): HandPose3D {
  const pose = uniform({ mcp: 0, pip: 0, dip: 0, spread: 0.8 }, { cmcFlex: 0, cmcAcross: 0, mcp: 0, ip: 0 });
  pose.fingers[finger] = { mcp: 68, pip: 88, dip: 44, spread: 0.3 };
  return pose;
}

/** `t` of the way from `a` to `b`; the thumb goes `thumbT` of the way, `t` unless given. */
export function mixPoses(a: HandPose3D, b: HandPose3D, t: number, thumbT = t): HandPose3D {
  const m = (x: number, y: number) => x + (y - x) * t;
  const n = (x: number, y: number) => x + (y - x) * thumbT;
  const fingers = {} as Record<LongFinger, FingerAngles>;
  for (const finger of LONG_FINGERS) {
    const p = a.fingers[finger];
    const q = b.fingers[finger];
    fingers[finger] = { mcp: m(p.mcp, q.mcp), pip: m(p.pip, q.pip), dip: m(p.dip, q.dip), spread: m(p.spread, q.spread) };
  }
  return {
    fingers,
    thumb: { cmcFlex: n(a.thumb.cmcFlex, b.thumb.cmcFlex), cmcAcross: n(a.thumb.cmcAcross, b.thumb.cmcAcross), mcp: n(a.thumb.mcp, b.thumb.mcp), ip: n(a.thumb.ip, b.thumb.ip) },
  };
}

/** A named pose, or joint angles of its own. */
export type PoseLike = PoseName | HandPose3D;

export function resolvePose(pose: PoseLike): HandPose3D {
  return typeof pose === 'string' ? POSES[pose] : pose;
}

/** One step of a looping animation: move to `pose`, then hold it. */
export interface PoseStep {
  pose: PoseLike;
  /** Seconds to hold once there. */
  hold: number;
}

/** Seconds to move from one pose to the next. */
export const MOVE_SECONDS = 0.9;

const smooth = (k: number) => k * k * (3 - 2 * k);

/** How bent a hand is overall: the sum of every long finger's joint angles. */
export function flexion(pose: HandPose3D) {
  return LONG_FINGERS.reduce((sum, finger) => sum + pose.fingers[finger].mcp + pose.fingers[finger].pip + pose.fingers[finger].dip, 0);
}

/**
 * How far through a move, `k` from 0 to 1, the fingers and the thumb are. Closing, the
 * fingers curl first and the thumb wraps over them last; opening, the thumb lets go
 * first. A hand closes this way, and the thumb never passes through a half-bent finger.
 */
export function moveProgress(k: number, closing: boolean): { fingers: number; thumb: number } {
  const part = (from: number, to: number) => smooth(Math.min(1, Math.max(0, (k - from) / (to - from))));
  return closing ? { fingers: part(0, 0.75), thumb: part(0.5, 1) } : { fingers: part(0.25, 1), thumb: part(0, 0.5) };
}

/** The pose `seconds` into a looping sequence. */
export function poseAt(sequence: readonly PoseStep[], seconds: number): HandPose3D {
  if (sequence.length === 0) return POSES.open;
  if (sequence.length === 1) return resolvePose(sequence[0].pose);
  const total = sequence.reduce((sum, step) => sum + MOVE_SECONDS + step.hold, 0);
  let time = ((seconds % total) + total) % total;
  for (let index = 0; index < sequence.length; index += 1) {
    const step = sequence[index];
    const from = resolvePose(sequence[(index - 1 + sequence.length) % sequence.length].pose);
    const to = resolvePose(step.pose);
    if (time < MOVE_SECONDS) {
      const progress = moveProgress(time / MOVE_SECONDS, flexion(to) > flexion(from));
      return mixPoses(from, to, progress.fingers, progress.thumb);
    }
    time -= MOVE_SECONDS;
    if (time < step.hold) return to;
    time -= step.hold;
  }
  return resolvePose(sequence[sequence.length - 1].pose);
}

/** One moment of a synthetic performance: the hand is in `pose` at `at` seconds. */
export interface RigKey {
  at: number;
  pose: HandPose3D;
}

/**
 * A synthetic performance by the porcelain hand: the moves, and how it stands to
 * the camera. Played by the synthetic replay, which draws the hand and reads its
 * joints as landmarks. Nothing here was measured from a person.
 */
export interface RigScript {
  keys: RigKey[];
  side: 'left' | 'right';
  /** Degrees about the vertical axis, as for `Hand3D`: 0 palm to camera. */
  yaw: number;
  /** Small tilts, in degrees, so the hand is not held impossibly square to the lens. */
  pitch: number;
  roll: number;
  /** Starts again from the beginning when it reaches the end. */
  loop: boolean;
}

/** The pose `seconds` into a script. Between keys the fingers lead and the thumb follows, as in `moveProgress`. */
export function rigPoseAt(keys: readonly RigKey[], seconds: number): HandPose3D {
  if (keys.length === 0) return POSES.open;
  if (seconds <= keys[0].at) return keys[0].pose;
  for (let index = 1; index < keys.length; index += 1) {
    const to = keys[index];
    if (seconds > to.at) continue;
    const from = keys[index - 1];
    const span = to.at - from.at;
    if (span <= 0) return to.pose;
    const progress = moveProgress((seconds - from.at) / span, flexion(to.pose) > flexion(from.pose));
    return mixPoses(from.pose, to.pose, progress.fingers, progress.thumb);
  }
  return keys[keys.length - 1].pose;
}

/** Bone names of the model (WebXR hand joints) that belong to a digit, beyond its knuckle. */
export function digitBonePattern(finger: Finger): RegExp {
  if (finger === 'thumb') return /^thumb-(phalanx|tip)/;
  const name = finger === 'little' ? 'pinky' : finger;
  return new RegExp(`^${name}-finger-(phalanx|tip)`);
}
