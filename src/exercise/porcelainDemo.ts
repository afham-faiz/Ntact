/**
 * The physio demonstration, performed by the porcelain hand.
 *
 * The same open-and-close as the drawn demonstration (`DemoHandSource`), with the
 * patient's finger stiffer than the rest, played as a script by the synthetic
 * replay: the 3D hand is drawn on the stage and its joints are read off as
 * landmarks. So the overlay sits on the hand that is drawn, and the counter counts
 * this hand. A model, never the patient.
 *
 * The three.js part is loaded only when a demonstration starts.
 */
import { POSES, type FingerAngles, type HandPose3D, type RigKey, type RigScript } from '../components/hand3d/poses';
import type { ExerciseMetric, FingerValues, HandFrame } from '../domain/exercise';
import type { Finger, Hand } from '../domain/types';

/** Seconds with the hand open before the first repetition, as in `DemoHandSource`. */
const FIRST_PAUSE = 1.2;
/** One repetition, as in `demoClosure`: open, close, hold, open again, rest. */
const CYCLE: readonly (readonly [number, number])[] = [
  [0.7, 0],
  [1.6, 1],
  [2.2, 1],
  [3.1, 0],
];
const CYCLE_SECONDS = 3.4;
/** Enough repetitions for any exercise; the script then starts again. */
const REPETITIONS = 12;

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** How far each digit curls when the hand as a whole is `closure` of the way closed. */
function curlOf(closure: number, injured: Finger): FingerValues {
  const curl: FingerValues = { thumb: closure * 0.85, index: closure, middle: closure, ring: closure, little: closure * 0.97 };
  // The patient's finger: a little bent at rest and it goes less far.
  curl[injured] = 0.07 + closure * 0.68;
  return curl;
}

/** The open hand, each digit bent towards the exercise's closed shape by its own amount. */
function poseOf(curl: FingerValues, pattern: ExerciseMetric): HandPose3D {
  const open = POSES.open;
  const closed = POSES[pattern === 'hook' ? 'hook' : 'fist'];
  const fingers = {} as Record<keyof HandPose3D['fingers'], FingerAngles>;
  for (const finger of ['index', 'middle', 'ring', 'little'] as const) {
    const from = open.fingers[finger];
    const to = closed.fingers[finger];
    const t = curl[finger];
    fingers[finger] = { mcp: mix(from.mcp, to.mcp, t), pip: mix(from.pip, to.pip, t), dip: mix(from.dip, to.dip, t), spread: mix(from.spread, to.spread, t) };
  }
  const t = curl.thumb;
  const thumb = {
    cmcFlex: mix(open.thumb.cmcFlex, closed.thumb.cmcFlex, t),
    cmcAcross: mix(open.thumb.cmcAcross, closed.thumb.cmcAcross, t),
    mcp: mix(open.thumb.mcp, closed.thumb.mcp, t),
    ip: mix(open.thumb.ip, closed.thumb.ip, t),
  };
  return { fingers, thumb };
}

/** The demonstration as a script for the porcelain hand. `reach` scales the movement: a squeeze is smaller than a fist. */
export function physioScript(injured: Finger, hand: Hand, pattern: ExerciseMetric, reach = 1): RigScript {
  const at = (closure: number) => poseOf(curlOf(closure * reach, injured), pattern);
  const keys: RigKey[] = [{ at: 0, pose: at(0) }];
  for (let rep = 0; rep < REPETITIONS; rep += 1) {
    const start = FIRST_PAUSE + rep * CYCLE_SECONDS;
    for (const [offset, closure] of CYCLE) keys.push({ at: start + offset, pose: at(closure) });
  }
  keys.push({ at: FIRST_PAUSE + REPETITIONS * CYCLE_SECONDS, pose: at(0) });
  return { keys, side: hand, yaw: 0, pitch: 4, roll: 0, loop: true };
}

export interface PorcelainDemo {
  /** The hand's landmarks now, as the camera's would be: in the picture, and in metres about the hand. */
  read(now: number): HandFrame | null;
  close(): void;
}

/**
 * Starts the porcelain hand in `host`, beneath what is already there, in a picture
 * `aspect` wide for each unit tall, as tall as the host and centred. Null when it
 * cannot be drawn (no WebGL, or the model did not load): then use the drawn hand.
 */
export async function startPorcelainDemo(script: RigScript, host: HTMLElement, aspect: number): Promise<PorcelainDemo | null> {
  try {
    const { RigReplaySource } = await import('../components/hand3d/rigReplay');
    const source = await RigReplaySource.create(script, host, aspect);
    return {
      read(now) {
        const seen = source.poll(now)?.observations[0];
        return seen ? { image: seen.image, world: seen.world } : null;
      },
      close: () => source.close(),
    };
  } catch {
    return null;
  }
}
