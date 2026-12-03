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
  /** Carpometacarpal: forwards out of the palm. */
  cmcFlex: number;
  /** Carpometacarpal: across the palm towards the little finger. */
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
  fist: uniform({ mcp: 85, pip: 100, dip: 60, spread: 0 }, { cmcFlex: 18, cmcAcross: 34, mcp: 38, ip: 48 }),
  hook: uniform({ mcp: 0, pip: 95, dip: 65, spread: 0.3 }, { cmcFlex: 6, cmcAcross: 8, mcp: 10, ip: 10 }),
  tabletop: uniform({ mcp: 82, pip: 0, dip: 0, spread: 0.2 }, { cmcFlex: 8, cmcAcross: 12, mcp: 10, ip: 12 }),
  'straight-fist': uniform({ mcp: 85, pip: 95, dip: 0, spread: 0 }, { cmcFlex: 14, cmcAcross: 26, mcp: 30, ip: 30 }),
};

export function mixPoses(a: HandPose3D, b: HandPose3D, t: number): HandPose3D {
  const m = (x: number, y: number) => x + (y - x) * t;
  const fingers = {} as Record<LongFinger, FingerAngles>;
  for (const finger of LONG_FINGERS) {
    const p = a.fingers[finger];
    const q = b.fingers[finger];
    fingers[finger] = { mcp: m(p.mcp, q.mcp), pip: m(p.pip, q.pip), dip: m(p.dip, q.dip), spread: m(p.spread, q.spread) };
  }
  return {
    fingers,
    thumb: { cmcFlex: m(a.thumb.cmcFlex, b.thumb.cmcFlex), cmcAcross: m(a.thumb.cmcAcross, b.thumb.cmcAcross), mcp: m(a.thumb.mcp, b.thumb.mcp), ip: m(a.thumb.ip, b.thumb.ip) },
  };
}

/** One step of a looping animation: move to `pose`, then hold it. */
export interface PoseStep {
  pose: PoseName;
  /** Seconds to hold once there. */
  hold: number;
}

/** Seconds to move from one pose to the next. */
export const MOVE_SECONDS = 0.9;

const smooth = (k: number) => k * k * (3 - 2 * k);

/** The pose `seconds` into a looping sequence. */
export function poseAt(sequence: readonly PoseStep[], seconds: number): HandPose3D {
  if (sequence.length === 0) return POSES.open;
  if (sequence.length === 1) return POSES[sequence[0].pose];
  const total = sequence.reduce((sum, step) => sum + MOVE_SECONDS + step.hold, 0);
  let time = ((seconds % total) + total) % total;
  for (let index = 0; index < sequence.length; index += 1) {
    const step = sequence[index];
    const from = POSES[sequence[(index - 1 + sequence.length) % sequence.length].pose];
    const to = POSES[step.pose];
    if (time < MOVE_SECONDS) return mixPoses(from, to, smooth(time / MOVE_SECONDS));
    time -= MOVE_SECONDS;
    if (time < step.hold) return to;
    time -= step.hold;
  }
  return POSES[sequence[sequence.length - 1].pose];
}

/** Bone names of the model (WebXR hand joints) that belong to a digit, beyond its knuckle. */
export function digitBonePattern(finger: Finger): RegExp {
  if (finger === 'thumb') return /^thumb-(phalanx|tip)/;
  const name = finger === 'little' ? 'pinky' : finger;
  return new RegExp(`^${name}-finger-(phalanx|tip)`);
}
