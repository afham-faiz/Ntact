/**
 * The backup demonstration: a synthetic landmark sequence for an assessment.
 *
 * The porcelain hand performs the movement and its joints are read as landmarks
 * (components/hand3d/rigReplay.ts); where it cannot be drawn, the kinematic hand
 * model's landmarks, with a little noise, play instead. Either way the landmarks
 * go through the real tracker and engine. It
 * exists so the engine can be shown working when a camera cannot be used. It is
 * never a stand-in for a person: the screen says "Synthetic replay" while it
 * plays, and anything saved from it is stored as synthetic.
 */
import { recommendedView, type ResolvedAssessment } from '../../assessment/definitions';
import { POSES, mixPoses, oneFingerPose, oppositionPose as oppositionPose3D, type HandPose3D, type RigKey, type RigScript } from '../../components/hand3d/poses';
import type { Hand } from '../../domain/types';
import type { HandView } from '../../tracking/geometry';
import { blendPose, oppositionPose, postureOf, yawForView, type HandPose } from '../../tracking/handModel';
import { synthesise, type SequenceKey } from '../../tracking/recording';
import type { Replay } from './liveRun';

/**
 * The moments of a demonstration: how far towards the target the hand is at each, 0 to 1.
 *
 * One more repetition than is asked for: the second is quick and let go early, so a
 * rejected attempt is shown. With `ownRange` (how far along the target position is),
 * the last one stops short and rests, is asked for a little more, goes a little
 * further, rests again and is held there: the coaching, shown.
 */
function timeline(reps: number, holdSeconds: number, ownRange: number | null): { at: number; amount: number }[] {
  const moments = [
    { at: 0, amount: 0 },
    { at: 2.2, amount: 0 },
  ];
  let clock = 2.2;
  const to = (seconds: number, amount: number) => {
    clock += seconds;
    moments.push({ at: clock, amount });
  };
  for (let rep = 0; rep <= reps; rep += 1) {
    if (rep === reps && ownRange !== null) {
      to(1, ownRange * STALLS[0]);
      to(1.7, ownRange * STALLS[0]);
      to(0.6, ownRange * STALLS[1]);
      to(2.3 + holdSeconds + 0.6, ownRange * STALLS[1]);
    } else {
      const brief = rep === 1;
      const amount = rep === 0 ? 1 : rep === 2 ? 0.95 : 0.98;
      const move = brief ? 0.35 : 1;
      to(move, amount);
      to(brief ? 0.35 : holdSeconds + 0.5, amount);
    }
    to(rep === 1 ? 0.35 : 1, 0);
    to(1.6, 0);
  }
  return moments;
}

/** Where the coached repetition rests, as shares of the way to the target: first, and after being asked for a little more. */
const STALLS = [0.85, 0.93] as const;

/**
 * How far from the start pose to the target pose the movement is recognised, when the
 * coaching can be shown: a movement in combined flexion with room between the open
 * hand and the target. Otherwise null. (In the hook and the tabletop, anything short
 * of the target still reads as an open hand, so there is nowhere to stop part-way.)
 */
function recognisedAt(setup: ResolvedAssessment, from: HandPose, to: HandPose): number | null {
  const { definition, params, focus } = setup;
  if (definition.primary !== 'composite') return null;
  const goal = definition.target.find((criterion) => criterion.metric === 'composite');
  const open = definition.start.find((criterion) => criterion.metric === 'composite' && criterion.cmp === 'at-most');
  if (!goal || !open) return null;
  // Comfortably clear of the open hand, allowing for its margin.
  if (params[goal.param] * STALLS[0] < params[open.param] + 15) return null;
  const finger = (pose: HandPose) => pose.fingers[focus].mcp + pose.fingers[focus].pip + pose.fingers[focus].dip;
  const span = finger(to) - finger(from);
  return span > 0 ? Math.min(1, params[goal.param] / span) : null;
}

/** The view the demonstration is seen in: the one a person at a laptop is asked for. A single bending finger is always shown palm-on. */
function shownView(setup: ResolvedAssessment): HandView {
  const view = recommendedView(setup.definition, setup.focus, 'laptop');
  return setup.definition.id === 'digit-flexion' || view === 'oblique' ? 'palmar' : view;
}

/** Degrees the porcelain hand turns for a view: negative brings the thumb side round to the camera. */
function rigYaw(view: HandView): number {
  if (view === 'radial') return -72;
  if (view === 'ulnar') return 72;
  if (view === 'dorsal') return 180;
  return 0;
}

/** An open hand, the fingers fanned `spread` of the way (0 together, 1 a relaxed fan). */
function openHand(spread: number): HandPose3D {
  const finger = { mcp: 0, pip: 0, dip: 0, spread };
  return { fingers: { index: { ...finger }, middle: { ...finger }, ring: { ...finger }, little: { ...finger } }, thumb: { ...POSES.open.thumb } };
}

export function syntheticRecordingFor(setup: ResolvedAssessment, hand: Hand): Replay {
  const { definition, focus, params } = setup;
  const drawn = shownView(setup);
  const yaw = drawn === 'palmar' || drawn === 'radial' || drawn === 'ulnar' ? yawForView(drawn, hand) : 0;

  let from: HandPose = postureOf('open', hand);
  let to: HandPose;
  let from3: HandPose3D = POSES.open;
  let to3: HandPose3D;
  if (definition.id === 'thumb-opposition') {
    from = oppositionPose(hand, focus, 0);
    to = oppositionPose(hand, focus, 1);
    from3 = openHand(0.6);
    to3 = oppositionPose3D(focus);
  } else if (definition.id === 'digit-flexion') {
    to = postureOf('open', hand);
    to.fingers[focus] = { mcp: 68, pip: 88, dip: 44 };
    from3 = openHand(0.8);
    to3 = oneFingerPose(focus);
  } else {
    const posture = definition.id === 'hook-fist' ? 'hook' : definition.id === 'tabletop' ? 'tabletop' : 'fist';
    to = postureOf(posture, hand);
    to3 = POSES[posture];
  }

  const moments = timeline(Math.round(params.reps), params.holdSeconds, recognisedAt(setup, from, to));
  const keys: SequenceKey[] = moments.map(({ at, amount }) => ({ at, pose: blendPose(from, to, amount) }));
  const rigKeys: RigKey[] = moments.map(({ at, amount }) => ({ at, pose: mixPoses(from3, to3, amount) }));

  const recording = synthesise(keys, {
    // Nearer than a real session would be, so the drawn hand fills the stage.
    camera: { yaw, pitch: 6, roll: -4, distance: 0.34 },
    noise: 0.006,
    seed: 17,
    label: `${definition.title}: synthetic replay`,
  });
  const rig: RigScript = { keys: rigKeys, side: hand, yaw: rigYaw(drawn), pitch: 6, roll: -4, loop: false };
  return { ...recording, rig };
}

/** A slow open-and-close with the wrist turning, for showing free tracking without a camera. */
export function syntheticFreeTracking(hand: Hand): Replay {
  const open = postureOf('open', hand);
  const moves: [number, 'open' | 'hook' | 'tabletop' | 'fist'][] = [
    [0, 'open'],
    [1.5, 'open'],
    [3, 'hook'],
    [4.5, 'open'],
    [6, 'tabletop'],
    [7.5, 'open'],
    [9, 'fist'],
    [10.5, 'open'],
    [12, 'open'],
  ];
  const keys = moves.map(([at, posture]) => ({ at, pose: posture === 'open' ? open : postureOf(posture, hand) }));
  const recording = synthesise(keys, { camera: { yaw: yawForView('ulnar', hand) * 0.45, pitch: 4, distance: 0.34 }, noise: 0.006, seed: 23, label: 'Free tracking: synthetic replay' });
  const rig: RigScript = { keys: moves.map(([at, posture]) => ({ at, pose: POSES[posture] })), side: hand, yaw: rigYaw('ulnar') * 0.45, pitch: 4, roll: 0, loop: true };
  return { ...recording, rig };
}
