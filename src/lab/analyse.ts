/**
 * Tracking lab: scores a tracker configuration on a recording of raw model output.
 *
 * The recording holds what the model reported for each video frame, before any
 * processing (see `extract.ts`). Running the same recording through two tracker
 * configurations shows what a change does to the same movement: how often the hand
 * is kept, how often a real movement is thrown away as a "jump", how steady the
 * still hand is, and how far the smoothed hand trails the raw one.
 *
 * There is no ground truth here. "Raw" is the model's own output, noise and all;
 * the figures compare configurations against each other, not against the real hand.
 *
 * Pure and clock-free, so it runs in the lab page, in the tests and from the command line.
 */
import { BONES, FINGERS, DIGIT_JOINTS, imagePalmSize, isHand } from '../tracking/geometry';
import { frameObservations, type LandmarkRecording } from '../tracking/recording';
import { DEFAULT_TRACKER, HandTracker, type QualityReason, type TrackedFrame, type TrackerConfig } from '../tracking/tracker';
import { median, type Vec3 } from '../tracking/vec';

export interface ConfigOverrides {
  stabiliser?: Partial<TrackerConfig['stabiliser']>;
  quality?: Partial<TrackerConfig['quality']>;
}

export function trackerConfig(overrides: ConfigOverrides = {}): TrackerConfig {
  return {
    stabiliser: { ...DEFAULT_TRACKER.stabiliser, ...overrides.stabiliser },
    quality: { ...DEFAULT_TRACKER.quality, ...overrides.quality },
  };
}

export interface LabFrame {
  t: number;
  /** The observation the tracker was given and chose, before smoothing. */
  raw: Vec3[] | null;
  tracked: TrackedFrame;
  /** Raw movement speed of the hand's landmarks, palm lengths per second, or null on the first frame of a run. */
  rawSpeed: number | null;
}

export interface LabMetrics {
  frames: number;
  durationS: number;
  /** Frames per second in the recording. */
  fps: number;
  /** Share of frames in which the model reported at least one hand. */
  detected: number;
  /** Share of frames in which the model reported two or more hands. */
  multiHand: number;
  status: { tracking: number; holding: number; lost: number };
  /** Frames the stabiliser threw away as implausible jumps. */
  rejected: number;
  /** Rejected frames that came while the raw hand was moving quickly: likely real movement thrown away. */
  rejectedWhileMoving: number;
  reacquired: number;
  /** Share of frames usable for measurement. */
  usable: number;
  /** Share of moving frames usable for measurement. */
  usableWhileMoving: number;
  /** Share of frames each reason applied to. */
  reasons: Partial<Record<QualityReason, number>>;
  /** Median frame-to-frame movement of the drawn (smoothed) landmarks while the hand is still, in thousandths of a palm length. */
  stillJitter: number | null;
  /** The same for the raw landmarks, for comparison. */
  rawStillJitter: number | null;
  /** How far the smoothed hand trails the raw one while moving, milliseconds. */
  lagMs: number | null;
  /** Mean distance between smoothed and raw landmarks while moving, in thousandths of a palm length. */
  trail: number | null;
  /** Median frame-to-frame change in composite flexion while the hand is still, degrees. */
  angleNoise: number | null;
  /** Share of joint estimates of each grade, on tracked frames. */
  grades: { direct: number; inferred: number; unavailable: number };
  /** Times the decided hand changed side while it stayed in view. */
  sideFlips: number;
}

/** Raw landmark speed below this (palm lengths per second) counts as still. */
export const STILL_SPEED = 0.6;
/** Above this counts as moving. */
export const MOVING_SPEED = 2.5;

function meanDisplacement(a: readonly Vec3[], b: readonly Vec3[], aspect: number): number {
  let sum = 0;
  for (let index = 0; index < a.length; index += 1) sum += Math.hypot((a[index].x - b[index].x) * aspect, a[index].y - b[index].y);
  return sum / a.length;
}

/** Runs every frame of the recording through a fresh tracker. */
export function runTracker(recording: LandmarkRecording, config: TrackerConfig = DEFAULT_TRACKER): LabFrame[] {
  const tracker = new HandTracker(config);
  const out: LabFrame[] = [];
  let previous: { raw: Vec3[]; t: number } | null = null;
  for (const frame of recording.frames) {
    const observations = frameObservations(frame);
    const tracked = tracker.update(observations, frame.t, { aspect: recording.aspect });
    const raw = tracked.raw && isHand(tracked.raw.image) ? tracked.raw.image : null;
    let rawSpeed: number | null = null;
    if (raw && previous && frame.t > previous.t) {
      const palm = imagePalmSize(raw, recording.aspect);
      rawSpeed = meanDisplacement(raw, previous.raw, recording.aspect) / palm / ((frame.t - previous.t) / 1000);
    }
    previous = raw ? { raw, t: frame.t } : null;
    out.push({ t: frame.t, raw, tracked, rawSpeed });
  }
  return out;
}

/** How far `drawn` trails `raw`, by the shift (in frames, with sub-frame interpolation) that best lines them up. */
function estimateLag(frames: readonly LabFrame[], aspect: number, frameMs: number): { lagMs: number | null; trail: number | null } {
  const maxShift = 8;
  const errors: number[] = [];
  let trailSum = 0;
  let trailCount = 0;
  for (let shift = 0; shift <= maxShift; shift += 1) {
    let sum = 0;
    let count = 0;
    for (let index = shift; index < frames.length; index += 1) {
      const now = frames[index];
      const before = frames[index - shift];
      if (now.tracked.status !== 'tracking' || !now.tracked.image || !before.raw || !now.raw) continue;
      if ((now.rawSpeed ?? 0) < MOVING_SPEED) continue;
      // Every frame between must be tracked, or the comparison crosses a gap.
      let continuous = true;
      for (let between = index - shift; between <= index; between += 1) if (frames[between].tracked.status !== 'tracking') continuous = false;
      if (!continuous) continue;
      const palm = imagePalmSize(now.raw, aspect);
      const error = meanDisplacement(now.tracked.image, before.raw, aspect) / palm;
      sum += error;
      count += 1;
      if (shift === 0) {
        trailSum += error;
        trailCount += 1;
      }
    }
    errors.push(count > 10 ? sum / count : Number.NaN);
  }
  if (errors.some((value) => Number.isNaN(value))) return { lagMs: null, trail: trailCount > 0 ? (trailSum / trailCount) * 1000 : null };
  let best = 0;
  for (let shift = 1; shift <= maxShift; shift += 1) if (errors[shift] < errors[best]) best = shift;
  let offset = 0;
  if (best > 0 && best < maxShift) {
    const [a, b, c] = [errors[best - 1], errors[best], errors[best + 1]];
    const denominator = a - 2 * b + c;
    if (denominator > 0) offset = (0.5 * (a - c)) / denominator;
  }
  return { lagMs: (best + offset) * frameMs, trail: trailCount > 0 ? (trailSum / trailCount) * 1000 : null };
}

export function scoreFrames(frames: readonly LabFrame[], recording: LandmarkRecording): LabMetrics {
  const count = frames.length;
  const share = (value: number, of = count) => (of > 0 ? value / of : 0);
  const durationS = count > 1 ? (frames[count - 1].t - frames[0].t) / 1000 : 0;
  const frameMs = count > 1 ? (frames[count - 1].t - frames[0].t) / (count - 1) : 1000 / 30;

  const status = { tracking: 0, holding: 0, lost: 0 };
  const reasons: Partial<Record<QualityReason, number>> = {};
  const grades = { direct: 0, inferred: 0, unavailable: 0 };
  let detected = 0;
  let multiHand = 0;
  let rejected = 0;
  let rejectedWhileMoving = 0;
  let reacquired = 0;
  let usable = 0;
  let moving = 0;
  let usableMoving = 0;
  let sideFlips = 0;
  let lastSide: string | null = null;
  const stillDrawn: number[] = [];
  const stillRaw: number[] = [];
  const angleSteps: number[] = [];

  frames.forEach((frame, index) => {
    const hands = recording.frames[index].hands.filter((hand) => hand.image.length === 63).length;
    if (hands > 0) detected += 1;
    if (hands > 1) multiHand += 1;
    const tracked = frame.tracked;
    status[tracked.status] += 1;
    if (tracked.rejected) {
      rejected += 1;
      if ((frame.rawSpeed ?? previousSpeed(frames, index)) >= MOVING_SPEED) rejectedWhileMoving += 1;
    }
    if (tracked.quality.ok) usable += 1;
    for (const reason of tracked.quality.reasons) reasons[reason] = (reasons[reason] ?? 0) + 1;
    if ((frame.rawSpeed ?? 0) >= MOVING_SPEED) {
      moving += 1;
      if (tracked.quality.ok) usableMoving += 1;
    }
    if (tracked.status === 'lost') lastSide = null;
    else if (tracked.side) {
      if (lastSide && lastSide !== tracked.side) sideFlips += 1;
      lastSide = tracked.side;
    }
    if (tracked.status === 'tracking' && tracked.joints) {
      for (const finger of FINGERS) {
        for (const joint of DIGIT_JOINTS[finger]) {
          const estimate = tracked.joints[finger][joint];
          if (estimate) grades[estimate.grade] += 1;
        }
      }
    }
    const before = index > 0 ? frames[index - 1] : null;
    if (
      before &&
      tracked.status === 'tracking' &&
      before.tracked.status === 'tracking' &&
      frame.raw &&
      before.raw &&
      tracked.image &&
      before.tracked.image &&
      frame.rawSpeed !== null &&
      frame.rawSpeed < STILL_SPEED
    ) {
      const palm = imagePalmSize(frame.raw, recording.aspect);
      stillDrawn.push((meanDisplacement(tracked.image, before.tracked.image, recording.aspect) / palm) * 1000);
      stillRaw.push((meanDisplacement(frame.raw, before.raw, recording.aspect) / palm) * 1000);
      const now = tracked.measures?.composite;
      const then = before.tracked.measures?.composite;
      if (now && then) for (const finger of FINGERS) angleSteps.push(Math.abs(now[finger] - then[finger]));
    }
  });

  for (const key of Object.keys(reasons) as QualityReason[]) reasons[key] = share(reasons[key] ?? 0);
  const gradeTotal = grades.direct + grades.inferred + grades.unavailable;
  const { lagMs, trail } = estimateLag(frames, recording.aspect, frameMs);

  return {
    frames: count,
    durationS,
    fps: frameMs > 0 ? 1000 / frameMs : 0,
    detected: share(detected),
    multiHand: share(multiHand),
    status: { tracking: share(status.tracking), holding: share(status.holding), lost: share(status.lost) },
    rejected,
    rejectedWhileMoving,
    reacquired,
    usable: share(usable),
    usableWhileMoving: share(usableMoving, moving),
    reasons,
    stillJitter: median(stillDrawn),
    rawStillJitter: median(stillRaw),
    lagMs,
    trail,
    angleNoise: median(angleSteps),
    grades: {
      direct: share(grades.direct, gradeTotal),
      inferred: share(grades.inferred, gradeTotal),
      unavailable: share(grades.unavailable, gradeTotal),
    },
    sideFlips,
  };
}

/** A rejected frame has no speed of its own against the accepted track; use the last known one. */
function previousSpeed(frames: readonly LabFrame[], index: number): number {
  for (let back = index - 1; back >= 0 && back >= index - 5; back -= 1) {
    const speed = frames[back].rawSpeed;
    if (speed !== null) return speed;
  }
  return 0;
}

export function analyse(recording: LandmarkRecording, overrides: ConfigOverrides = {}): { frames: LabFrame[]; metrics: LabMetrics } {
  const frames = runTracker(recording, trackerConfig(overrides));
  return { frames, metrics: scoreFrames(frames, recording) };
}

/** One line per metric, for the command line and for copying into notes. */
export function formatMetrics(metrics: LabMetrics): string[] {
  const pct = (value: number) => `${(value * 100).toFixed(1)}%`;
  const num = (value: number | null, digits = 1) => (value === null ? 'n/a' : value.toFixed(digits));
  return [
    `frames ${metrics.frames} over ${metrics.durationS.toFixed(1)} s at ${metrics.fps.toFixed(1)} fps`,
    `model saw a hand ${pct(metrics.detected)}, two hands ${pct(metrics.multiHand)}`,
    `status tracking ${pct(metrics.status.tracking)}, holding ${pct(metrics.status.holding)}, lost ${pct(metrics.status.lost)}`,
    `rejected jumps ${metrics.rejected} (${metrics.rejectedWhileMoving} while moving fast), side flips ${metrics.sideFlips}`,
    `usable ${pct(metrics.usable)}, usable while moving ${pct(metrics.usableWhileMoving)}`,
    `reasons ${Object.entries(metrics.reasons).map(([key, value]) => `${key} ${pct(value ?? 0)}`).join(', ') || 'none'}`,
    `still jitter drawn ${num(metrics.stillJitter, 2)} vs raw ${num(metrics.rawStillJitter, 2)} (thousandths of a palm per frame)`,
    `lag ${num(metrics.lagMs)} ms, trail ${num(metrics.trail)} (thousandths of a palm)`,
    `angle noise when still ${num(metrics.angleNoise, 2)} degrees per frame`,
    `grades direct ${pct(metrics.grades.direct)}, inferred ${pct(metrics.grades.inferred)}, not seen ${pct(metrics.grades.unavailable)}`,
  ];
}

export { BONES };
