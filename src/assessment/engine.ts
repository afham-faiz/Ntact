/**
 * The assessment engine: an explicit state machine that turns tracked frames into
 * recorded repetitions.
 *
 *   searching -> positioning -> settling -> ready -> holding -> release -> ready ... -> complete
 *
 *   searching    no hand in the picture
 *   positioning  a hand, but something stops a measurement: framing, steadiness,
 *                the view, hidden joints, or not yet in the start position
 *   settling     in the start position; it must be kept for a moment
 *   ready        start position confirmed; waiting for the movement
 *   holding      target position reached; counting usable time towards the hold
 *   release      hold complete; waiting for the hand to come back to the start
 *   complete     the target number of valid repetitions has been recorded
 *
 * A repetition is recorded only for start -> target (held) -> start, with usable
 * tracking throughout. Reaching the target and then failing a requirement leaves a
 * REJECTED repetition, counted separately and never mixed into the results.
 *
 * Coaching, the way a hand therapist would: when a movement stops short of the
 * target and stays there, the person is asked once to go a little further, only if
 * it is comfortable. If it stops again, that is taken as their own end range today:
 * they are asked to hold it there, and the repetition is recorded as held at their
 * own limit. It is never pushed further. Encouragement is skipped when the person
 * is already as far as their usual (`Coaching.reference`), and once it has twice
 * brought no further movement. When the movements keep getting smaller, the state
 * advises a rest (`advice`); the person decides.
 *
 * Deterministic: it is given frames and their timestamps and nothing else. The
 * same frames always produce the same repetitions, which is what makes it testable
 * with replayed sequences. No model decides whether a movement was done; every
 * decision is a comparison of joint-angle estimates with configured thresholds.
 */
import type { Finger } from '../domain/types';
import {
  DIGIT_JOINTS,
  GRADE_RANK,
  type Grade,
  type HandView,
  type JointId,
  type LongFinger,
} from '../tracking/geometry';
import type { QualityReason, TrackedFrame } from '../tracking/tracker';
import { median } from '../tracking/vec';
import { viewAdvice, type ResolvedAssessment } from './definitions';
import type { Criterion, MetricId, RejectReason, RepJoint, RepRecord, SessionQuality } from './types';

export type EnginePhase = 'searching' | 'positioning' | 'settling' | 'ready' | 'holding' | 'release' | 'complete';

export interface EngineTiming {
  /** The start position must be kept this long before it is accepted. */
  settleMs: number;
  /** After a hold, the start position must be kept this long for the repetition to close. */
  returnMs: number;
  /** Unusable tracking shorter than this is ridden out; longer abandons what was in progress. */
  graceMs: number;
  /** A hold shorter than this that then breaks is ignored rather than recorded as a rejected attempt. */
  minAttemptMs: number;
}

export const DEFAULT_TIMING: EngineTiming = { settleMs: 600, returnMs: 250, graceMs: 500, minAttemptMs: 300 };

/** What the engine knows about the person, to coach them. */
export interface Coaching {
  /**
   * The primary quantity this person usually holds in this assessment (from their
   * own earlier camera sessions), or null. Only used to decide whether to encourage.
   */
  reference?: number | null;
}

/** A movement has stalled when it has stayed within this share of the way to the target... */
const STILL_BAND = 0.12;
/** ...for this long. */
const STALL_MS = 1000;
/** Once asked for a little more, the person is given this long to respond before where they are is taken as their range. */
const AFTER_ASKING_MS = 2200;
/** Asking for more helped when it brought at least this much further movement. */
const GAIN = 0.05;
/** And is resting within this share of the furthest it got. */
const NEAR_BEST = 0.15;
/** How long the request to go a little further stays on screen. */
const ENCOURAGE_SHOWN_MS = 3000;
/** After this many requests that brought no further movement, it stops asking for the session. */
const MAX_FRUITLESS = 2;
/** A rest is advised when the last two movements went less than this share of the session's furthest. */
const TIRING = 0.8;

/** How far past a threshold a position must fall back before it is treated as left. Stops flicker at the boundary. */
const HYSTERESIS: Record<'deg' | 'palm', number> = { deg: 10, palm: 0.06 };

export type EngineEventType =
  | 'tracking-ready'
  | 'tracking-lost'
  | 'start-detected'
  | 'target-detected'
  | 'hold-complete'
  | 'rep-recorded'
  | 'attempt-rejected'
  /** The movement stalled short of the target: asked to go a little further, if comfortable. */
  | 'encouraged'
  /** Stalled again: taken as the person's own end range today, to be held there. */
  | 'own-range'
  | 'complete';

export interface EngineEvent {
  type: EngineEventType;
  /** Milliseconds from the start of the session. */
  at: number;
  rep?: RepRecord;
  reason?: RejectReason;
}

/** What is stopping a measurement right now. Quality reasons come from the tracker; the last three are the engine's own. */
export type Blocker = QualityReason | 'view' | 'hidden' | 'not-at-start';

export type FeedbackTone = 'guide' | 'active' | 'good' | 'caution';

export interface Feedback {
  tone: FeedbackTone;
  text: string;
}

export interface EngineState {
  phase: EnginePhase;
  paused: boolean;
  validReps: number;
  rejectedReps: number;
  targetReps: number;
  /** 0 to 1: usable time held so far, as a share of the hold required. */
  holdProgress: number;
  /** 0 to 1: how far the primary quantity has moved from the start position towards the target threshold. */
  progress: number;
  /** How many attempts have been rejected so far, by reason. */
  rejectedBy: Partial<Record<RejectReason, number>>;
  /** The primary quantity right now, or null when it cannot be evaluated. */
  primary: number | null;
  /** Digits contributing to the primary quantity in this frame. */
  digits: Finger[];
  blockers: Blocker[];
  feedback: Feedback;
  /** Events raised by this frame. */
  events: EngineEvent[];
  /** The most recent event, kept so the screen can acknowledge it for a moment. */
  lastEvent: EngineEvent | null;
  elapsedMs: number;
  /** True while the hold is at the person's own end range rather than at the target. */
  ownRange: boolean;
  /** 'rest' when the movements have been getting smaller: finishing is suggested, never forced. */
  advice: 'rest' | null;
}

// ---------- Evaluating a quantity ----------

const usableGrade = (grade: Grade | undefined, minimum: Grade): boolean => grade !== undefined && GRADE_RANK[grade] >= GRADE_RANK[minimum] && grade !== 'unavailable';

const METRIC_JOINTS: Record<Exclude<MetricId, 'opposition'>, JointId[]> = {
  mcp: ['mcp'],
  pip: ['pip'],
  dip: ['dip'],
  'ip-sum': ['pip', 'dip'],
  composite: ['mcp', 'pip', 'dip'],
};

export interface MetricValue {
  /** Null when no assessed digit can be seen well enough. */
  value: number | null;
  digits: Finger[];
}

/**
 * One quantity for this frame: the mean over the assessed digits whose joints are
 * all seen at the required grade. A digit that cannot be seen is left out; it is
 * never filled in.
 */
export function evaluateMetric(
  frame: TrackedFrame,
  metric: MetricId,
  digits: readonly Finger[],
  focus: LongFinger,
  minGrade: Grade,
  /** When given, the result is the change from these start-position values, for the digits that have them. */
  baseline: Baseline | null = null,
): MetricValue {
  if (!frame.joints || !frame.measures) return { value: null, digits: [] };
  if (metric === 'opposition') {
    const hidden = frame.hidden;
    // Thumb tip is landmark 4; the fingertip is the last landmark of the finger's chain.
    const tip = { index: 8, middle: 12, ring: 16, little: 20 }[focus];
    if (hidden && (hidden[4] || hidden[tip])) return { value: null, digits: [] };
    return { value: frame.measures.opposition[focus], digits: ['thumb', focus] };
  }
  const joints = METRIC_JOINTS[metric];
  const used: Finger[] = [];
  let sum = 0;
  for (const digit of digits) {
    if (digit === 'thumb') continue;
    const estimates = frame.joints[digit];
    if (!joints.every((joint) => usableGrade(estimates[joint]?.grade, minGrade))) continue;
    if (baseline && !joints.every((joint) => baseline[digit]?.[joint] !== undefined)) continue;
    sum += joints.reduce((total, joint) => total + (estimates[joint]?.deg ?? 0) - (baseline?.[digit]?.[joint]?.deg ?? 0), 0);
    used.push(digit);
  }
  return used.length === 0 ? { value: null, digits: [] } : { value: sum / used.length, digits: used };
}

/** Start-position values, joint by joint. */
export type Baseline = Partial<Record<Finger, Partial<Record<JointId, { deg: number }>>>>;

type Posture = 'met' | 'unmet' | 'unknown';

interface PostureCheck {
  state: Posture;
  /** Criteria that are evaluable and not satisfied. */
  failing: Criterion[];
}

/** How many recent start-position samples the start values are taken from (about a second and a half at 30 frames a second). */
const REST_WINDOW = 45;
const MIN_REST_SAMPLES = 6;

const UNKNOWN: PostureCheck = { state: 'unknown', failing: [] };

/** Whether a view is one the definition accepts. Until the hand's shape has confirmed left or right, palm and back cannot be told apart, so either stands for the other. */
export function viewAccepted(acceptable: readonly HandView[], frame: TrackedFrame): boolean {
  const view = frame.view?.kind;
  if (!view) return false;
  if (acceptable.includes(view)) return true;
  if (!frame.sideConfirmed && (view === 'palmar' || view === 'dorsal')) return acceptable.includes('palmar') || acceptable.includes('dorsal');
  return false;
}

// ---------- The engine ----------

interface Sample {
  primary: number;
  joints: Partial<Record<Finger, Partial<Record<JointId, { deg: number; grade: Grade }>>>>;
}

interface Attempt {
  startedAt: number;
  leftStartAt: number | null;
  reachedAt: number | null;
  frames: number;
  usableFrames: number;
  holdMs: number;
  samples: Sample[];
  peak: Partial<Record<Finger, Partial<Record<JointId, number>>>>;
  digits: Set<Finger>;
  view: HandView | null;
  /** The furthest point reached towards the target, and the sample taken there. */
  bestProgress: number;
  best: Sample | null;
  /** True when this movement has already been recorded (as a hold that was let go), so coming back is not recorded again. */
  counted: boolean;
  /** Since when the movement has stayed within `STILL_BAND`, and the lowest and highest it has been since. */
  stillSince: number | null;
  stillLow: number;
  stillHigh: number;
  /** When the person was asked to go a little further, and how far they had got by then. */
  encouragedAt: number | null;
  encouragedLevel: number;
  /** Set once their own end range is accepted: the progress level to hold, and why it was accepted. */
  ownLevel: number | null;
  ownReason: 'stalled' | 'usual' | null;
  /** The target itself was met at some point of the hold. */
  metTarget: boolean;
}

/**
 * The hand has left the start position once the movement has come this share of the way to
 * the target, even if the start position's own test still passes. In a hook or a tabletop
 * only some joints move, so a hand can pass "fingers straight" on the sum of its joints
 * until it is nearly at the target; without this a movement that stopped short there would
 * never count as having left, and could not be coached.
 */
const AWAY_PROGRESS = 0.5;
/** And is back at the start once it is below this share again. Lower than leaving, so a pause near the line does not flicker. */
const BACK_PROGRESS = 0.4;

/** A movement counts as an attempt that fell short once it has gone at least this far towards the target... */
const SHORTFALL_PROGRESS = 0.35;
/** ...and has been away from the start position for at least this long. */
const SHORTFALL_MS = 500;

/** What to say for each thing that stops a frame being used. Instructions, not diagnoses. */
/** What to say for each thing that stops a frame counting. Unsteady tracking has no line of its own: the frame is still left out, and the instruction carries on. */
export const QUALITY_GUIDANCE: Record<Exclude<Blocker, 'view' | 'hidden' | 'not-at-start' | 'unstable'>, string> = {
  'no-hand': 'Show your hand to the camera',
  'tracking-held': 'Hold still, finding your hand again',
  clipped: 'Keep your whole hand in view',
  'too-far': 'Bring your hand a little closer',
  'too-close': 'Move your hand slightly farther away',
  'device-moving': 'Hold the phone as still as you can',
  'moving-fast': 'Keep your hand in one place',
  settling: 'Hold still for a moment',
};

export class AssessmentEngine {
  readonly setup: ResolvedAssessment;
  readonly timing: EngineTiming;
  /** How to turn the hand, said when the view is not one this assessment accepts. Depends on how the camera is being used. */
  viewAdvice: string;
  private phase: EnginePhase = 'searching';
  private paused = false;
  private startedAt: number | null = null;
  private lastAt = 0;
  private lastUsableAt: number | null = null;
  private settleSince: number | null = null;
  private settleSamples: Sample[] = [];
  private returnSince: number | null = null;
  private returnSamples: Sample[] = [];
  /** Recent samples taken in the start position, from which the start values of the next repetition are read. */
  private restSamples: Sample[] = [];
  private interruptedSince: number | null = null;
  private startValues: Sample | null = null;
  private attempt: Attempt | null = null;
  private pending: RepRecord | null = null;
  private attempts = 0;
  private wasTracking = false;
  private lastEvent: EngineEvent | null = null;
  private pausedSince: number | null = null;
  private pausedMs = 0;
  private readonly reps: RepRecord[] = [];
  private readonly reference: number | null;
  /** Requests to go further that brought no further movement. */
  private fruitless = 0;
  /** How far each movement went, as a share of the way to the target (1 when it got there). */
  private readonly reaches: number[] = [];
  private readonly counts = { frames: 0, tracked: 0, usable: 0, jumps: 0 };
  private readonly reasonCounts: Partial<Record<QualityReason | 'view' | 'hidden', number>> = {};
  private readonly views: Partial<Record<HandView, number>> = {};

  constructor(setup: ResolvedAssessment, timing: Partial<EngineTiming> = {}, coaching: Coaching = {}) {
    this.viewAdvice = viewAdvice(setup.definition, setup.focus, 'laptop');
    this.setup = setup;
    this.timing = { ...DEFAULT_TIMING, ...timing };
    this.reference = coaching.reference ?? null;
  }

  get targetReps(): number {
    return Math.round(this.setup.params.reps ?? 3);
  }

  get holdMs(): number {
    return (this.setup.params.holdSeconds ?? 2) * 1000;
  }

  get records(): readonly RepRecord[] {
    return this.reps;
  }

  get validReps(): number {
    return this.reps.filter((rep) => rep.valid).length;
  }

  pause(): void {
    this.paused = true;
  }

  /** Resuming always goes back through the start position: nothing is carried across a pause. */
  resume(): void {
    if (!this.paused) return;
    this.paused = false;
    if (this.phase !== 'complete') this.abandon('searching');
  }

  /** Session-level quality: how much of the session was tracked and usable, and what got in the way. */
  quality(): SessionQuality {
    const { frames, tracked, usable, jumps } = this.counts;
    return {
      frames,
      tracked: frames === 0 ? 0 : tracked / frames,
      usable: frames === 0 ? 0 : usable / frames,
      jumps,
      reasons: { ...this.reasonCounts },
    };
  }

  /** The view the hand was in for most of the usable frames. */
  dominantView(): HandView | null {
    let best: HandView | null = null;
    let most = 0;
    for (const [view, count] of Object.entries(this.views) as [HandView, number][]) {
      if (count > most) {
        most = count;
        best = view;
      }
    }
    return best;
  }

  elapsedMs(): number {
    return this.startedAt === null ? 0 : Math.max(0, this.lastAt - this.startedAt - this.pausedMs);
  }

  /**
   * Closes the session. A repetition whose hold was completed but whose return was
   * not seen is kept: the measurement was taken. A hold still in progress is not.
   */
  finish(): RepRecord[] {
    if (this.pending) {
      this.reps.push({ ...this.pending, endedAt: this.relative(this.lastAt) });
      this.pending = null;
    }
    this.attempt = null;
    return [...this.reps];
  }

  update(frame: TrackedFrame): EngineState {
    const now = frame.t;
    if (this.startedAt === null) this.startedAt = now;
    const events: EngineEvent[] = [];
    const emit = (type: EngineEventType, extra: Partial<EngineEvent> = {}) => {
      const event: EngineEvent = { type, at: this.relative(now), ...extra };
      events.push(event);
      this.lastEvent = event;
    };

    if (this.paused) {
      // Time spent paused is not part of the session.
      if (this.pausedSince === null) this.pausedSince = now;
      return this.snapshot(frame, [], events, null, []);
    }
    if (this.pausedSince !== null) {
      this.pausedMs += now - this.pausedSince;
      this.pausedSince = null;
    }
    if (this.phase === 'complete') return this.snapshot(frame, [], events, null, []);
    this.lastAt = now;

    const { definition, params, digits, focus, minGrade } = this.setup;
    const tracking = frame.status !== 'lost';
    this.counts.frames += 1;
    if (tracking) this.counts.tracked += 1;
    if (frame.rejected) this.counts.jumps += 1;
    if (tracking && !this.wasTracking) emit('tracking-ready');
    if (!tracking && this.wasTracking) emit('tracking-lost');
    this.wasTracking = tracking;

    // What stops this frame from being used, most important first.
    const blockers: Blocker[] = [...frame.quality.reasons];
    const primary = evaluateMetric(frame, definition.primary, digits, focus, minGrade);
    if (tracking && blockers.length === 0) {
      if (!viewAccepted(definition.views.acceptable, frame)) blockers.push('view');
      else if (primary.value === null) blockers.push('hidden');
    }
    for (const blocker of blockers) {
      if (blocker !== 'not-at-start') this.reasonCounts[blocker] = (this.reasonCounts[blocker] ?? 0) + 1;
    }
    const usable = blockers.length === 0;
    if (usable) {
      this.counts.usable += 1;
      const view = frame.view?.kind;
      if (view) this.views[view] = (this.views[view] ?? 0) + 1;
    }

    const start = usable ? this.check(frame, definition.start, this.phase === 'settling' || this.phase === 'ready', false) : UNKNOWN;
    const target = usable ? this.check(frame, definition.target, this.phase === 'holding' || this.phase === 'release', true) : UNKNOWN;
    const sample = usable && primary.value !== null ? this.sample(frame, primary.value) : null;
    const step = this.lastUsableAt === null ? 0 : Math.min(120, now - this.lastUsableAt);

    if (this.attempt) {
      this.attempt.frames += 1;
      if (usable) this.attempt.usableFrames += 1;
    }

    // A break in usable tracking: ridden out if short, otherwise whatever was in progress is abandoned.
    if (!usable && this.phase !== 'searching' && this.phase !== 'positioning') {
      if (this.interruptedSince === null) this.interruptedSince = now;
      if (now - this.interruptedSince > this.timing.graceMs || this.phase === 'settling') {
        if (this.phase === 'holding' && this.attempt && this.attempt.holdMs >= this.timing.minAttemptMs) {
          const rejected = this.close(this.attempt, false, 'tracking-lost', now);
          this.reps.push(rejected);
          emit('attempt-rejected', { rep: rejected, reason: 'tracking-lost' });
        } else if (this.phase === 'release' && this.pending) {
          // The hold was complete and the measurement taken; only the return was not seen.
          const kept = { ...this.pending, endedAt: this.relative(now) };
          this.reps.push(kept);
          this.pending = null;
          emit('rep-recorded', { rep: kept });
        }
        this.abandon(tracking ? 'positioning' : 'searching');
        if (this.validReps >= this.targetReps) {
          this.phase = 'complete';
          emit('complete');
        }
      }
      return this.snapshot(frame, blockers, events, primary.value, primary.digits);
    }
    this.interruptedSince = null;

    switch (this.phase) {
      case 'searching':
      case 'positioning': {
        if (!tracking) {
          this.phase = 'searching';
          break;
        }
        this.phase = 'positioning';
        if (usable && start.state === 'met' && sample) {
          this.phase = 'settling';
          this.settleSince = now;
          this.settleSamples = [sample];
        } else if (usable && start.state !== 'met') {
          blockers.push('not-at-start');
        }
        break;
      }

      case 'settling': {
        if (start.state !== 'met' || !sample) {
          this.phase = 'positioning';
          this.settleSince = null;
          blockers.push('not-at-start');
          break;
        }
        this.settleSamples.push(sample);
        if (now - (this.settleSince ?? now) >= this.timing.settleMs) {
          this.startValues = combine(this.settleSamples);
          this.restSamples = [...this.settleSamples];
          this.phase = 'ready';
          this.attempt = this.open(now);
          emit('start-detected');
        }
        break;
      }

      case 'ready': {
        let attempt = this.attempt ?? (this.attempt = this.open(now));
        const reached = sample ? this.progressOf(frame, sample.primary) : 0;
        if (sample) {
          this.track(attempt, sample, frame);
          if (reached > attempt.bestProgress) {
            attempt.bestProgress = reached;
            attempt.best = sample;
          }
        }
        // At the start: its test passes and the movement is not yet well on its way to the target.
        const atStart = start.state === 'met' && reached < (attempt.leftStartAt === null ? AWAY_PROGRESS : BACK_PROGRESS);
        if (atStart && target.state !== 'met') {
          // Back at the start without having reached the target: a movement that fell short is recorded as that.
          if (
            attempt.leftStartAt !== null &&
            !attempt.counted &&
            attempt.best &&
            attempt.bestProgress >= SHORTFALL_PROGRESS &&
            now - attempt.leftStartAt >= SHORTFALL_MS
          ) {
            attempt.samples = [attempt.best];
            const shortfall = this.close(attempt, false, 'target-not-reached', now);
            this.reps.push(shortfall);
            this.reaches.push(attempt.bestProgress);
            if (attempt.encouragedAt !== null && attempt.bestProgress < attempt.encouragedLevel + GAIN) this.fruitless += 1;
            emit('attempt-rejected', { rep: shortfall, reason: 'target-not-reached' });
            attempt = this.attempt = this.open(now);
          }
          // Resting in the start position: its values are read from here, not from the moment it was reached.
          attempt.leftStartAt = null;
          attempt.bestProgress = 0;
          attempt.best = null;
          attempt.counted = false;
          attempt.stillSince = null;
          attempt.encouragedAt = null;
          attempt.encouragedLevel = 0;
          if (sample) {
            this.restSamples.push(sample);
            if (this.restSamples.length > REST_WINDOW) this.restSamples.shift();
          }
        } else if (attempt.leftStartAt === null) {
          attempt.leftStartAt = now;
          attempt.stillSince = null;
          if (this.restSamples.length >= MIN_REST_SAMPLES) this.startValues = combine(this.restSamples);
        }
        if (target.state === 'met' && sample) {
          attempt.reachedAt = now;
          attempt.holdMs = 0;
          attempt.samples = [sample];
          attempt.metTarget = true;
          this.phase = 'holding';
          emit('target-detected');
        } else if (sample && !atStart && attempt.leftStartAt !== null && !attempt.counted) {
          const coached = this.coach(attempt, frame, sample, target.failing, now);
          if (coached) emit(coached);
        }
        break;
      }

      case 'holding': {
        const attempt = this.attempt as Attempt;
        if (sample) this.track(attempt, sample, frame);
        // Held at their own range, the target counts as reached only when it is met itself, not merely within the
        // margin that keeps a reached target from flickering off.
        if (target.state === 'met' && (attempt.ownLevel === null || this.check(frame, definition.target, false, true).state === 'met')) {
          attempt.metTarget = true;
        }
        if (sample && this.holds(attempt, frame, sample, target)) {
          attempt.holdMs += step;
          attempt.samples.push(sample);
          if (attempt.holdMs >= this.holdMs) {
            emit('hold-complete');
            const steadyWithin = params.steadyWithin;
            const spread = robustSpread(attempt.samples.map((item) => item.primary));
            if (steadyWithin !== undefined && spread !== null && spread > steadyWithin) {
              const rejected = this.close(attempt, false, 'unsteady', now);
              this.reps.push(rejected);
              emit('attempt-rejected', { rep: rejected, reason: 'unsteady' });
              this.pending = null;
            } else {
              this.pending = this.close(attempt, true, null, now);
            }
            this.reaches.push(attempt.ownLevel !== null && !attempt.metTarget ? attempt.ownLevel : 1);
            this.phase = 'release';
            this.returnSince = null;
          }
        } else {
          // Left the target before the hold was complete.
          if (attempt.holdMs >= this.timing.minAttemptMs) {
            const rejected = this.close(attempt, false, 'hold-too-short', now);
            this.reps.push(rejected);
            this.reaches.push(attempt.ownLevel !== null && !attempt.metTarget ? attempt.ownLevel : 1);
            emit('attempt-rejected', { rep: rejected, reason: 'hold-too-short' });
          } else if (attempt.ownLevel !== null && !attempt.metTarget && attempt.best) {
            // Let go as soon as their own range was accepted: kept, as a movement that fell short, with how far it went.
            attempt.samples = [attempt.best];
            const shortfall = this.close(attempt, false, 'target-not-reached', now);
            this.reps.push(shortfall);
            this.reaches.push(attempt.bestProgress);
            emit('attempt-rejected', { rep: shortfall, reason: 'target-not-reached' });
          }
          this.attempt = this.open(now);
          this.attempt.leftStartAt = now;
          this.attempt.counted = true;
          this.phase = 'ready';
        }
        break;
      }

      case 'release': {
        const attempt = this.attempt;
        if (attempt && sample && this.pending && this.holds(attempt, frame, sample, target)) {
          // Still holding: the hold simply gets longer.
          attempt.holdMs += step;
          attempt.samples.push(sample);
          this.track(attempt, sample, frame);
          this.pending = this.close(attempt, true, null, now);
        }
        // Back at the start means the start position, no longer the target, and most of the way back: for a
        // movement like the tabletop, where only one joint moves, the start test alone passes near the target.
        if (sample && start.state === 'met' && target.state !== 'met' && this.progressOf(frame, sample.primary) < BACK_PROGRESS) {
          if (this.returnSince === null) {
            this.returnSince = now;
            this.returnSamples = [];
          }
          this.returnSamples.push(sample);
          if (now - this.returnSince >= this.timing.returnMs) {
            if (this.pending) {
              const rep: RepRecord = { ...this.pending, returned: true, endedAt: this.relative(now) };
              this.reps.push(rep);
              this.pending = null;
              emit('rep-recorded', { rep });
            }
            this.restSamples = [...this.returnSamples];
            this.returnSince = null;
            if (this.validReps >= this.targetReps) {
              this.phase = 'complete';
              this.attempt = null;
              emit('complete');
            } else {
              this.phase = 'ready';
              this.attempt = this.open(now);
            }
          }
        } else {
          this.returnSince = null;
        }
        break;
      }

      default:
        break;
    }

    if (usable) this.lastUsableAt = now;
    return this.snapshot(frame, blockers, events, primary.value, primary.digits, target.failing);
  }

  // ---------- Internals ----------

  private relative(now: number): number {
    return Math.round(now - (this.startedAt ?? now));
  }

  private abandon(phase: 'searching' | 'positioning'): void {
    this.phase = phase;
    this.attempt = null;
    this.pending = null;
    this.settleSince = null;
    this.returnSince = null;
    this.interruptedSince = null;
    this.lastUsableAt = null;
  }

  private open(now: number): Attempt {
    return {
      startedAt: now,
      leftStartAt: null,
      reachedAt: null,
      frames: 0,
      usableFrames: 0,
      holdMs: 0,
      samples: [],
      peak: {},
      digits: new Set(),
      view: null,
      bestProgress: 0,
      best: null,
      counted: false,
      stillSince: null,
      stillLow: 0,
      stillHigh: 0,
      encouragedAt: null,
      encouragedLevel: 0,
      ownLevel: null,
      ownReason: null,
      metTarget: false,
    };
  }

  /**
   * A movement on its way to the target: whether it has stalled short of it, and if so
   * what to do. Asks once for a little more, unless that has not helped before or the
   * person is already as far as usual; otherwise takes where they are as their own end
   * range and moves to holding it. Returns the event to raise, if any.
   */
  private coach(attempt: Attempt, frame: TrackedFrame, sample: Sample, failing: readonly Criterion[], now: number): 'encouraged' | 'own-range' | null {
    const reached = this.progressOf(frame, sample.primary);
    const low = Math.min(attempt.stillLow, reached);
    const high = Math.max(attempt.stillHigh, reached);
    if (attempt.stillSince === null || high - low > STILL_BAND) {
      // Moving on, or coming back: not resting, so the clock starts again from here.
      attempt.stillSince = now;
      attempt.stillLow = reached;
      attempt.stillHigh = reached;
      return null;
    }
    attempt.stillLow = low;
    attempt.stillHigh = high;
    // Still on the way, coming back, not far enough to count as a movement, or the form is wrong (that has its own hint).
    if (now - attempt.stillSince < (attempt.encouragedAt === null ? STALL_MS : AFTER_ASKING_MS)) return null;
    if (attempt.bestProgress < SHORTFALL_PROGRESS || reached < attempt.bestProgress - NEAR_BEST) return null;
    const primary = this.setup.definition.primary;
    if (failing.some((criterion) => criterion.metric !== primary)) return null;

    const usual = this.reachesUsual(sample.primary);
    if (attempt.encouragedAt === null && !usual && this.fruitless < MAX_FRUITLESS) {
      attempt.encouragedAt = now;
      attempt.encouragedLevel = attempt.bestProgress;
      attempt.stillSince = null;
      return 'encouraged';
    }
    if (attempt.encouragedAt !== null && attempt.bestProgress < attempt.encouragedLevel + GAIN) this.fruitless += 1;
    // The middle of where it has been resting, not one noisy frame.
    attempt.ownLevel = (attempt.stillLow + attempt.stillHigh) / 2;
    attempt.ownReason = usual ? 'usual' : 'stalled';
    attempt.reachedAt = now;
    attempt.holdMs = 0;
    attempt.samples = [sample];
    this.phase = 'holding';
    return 'own-range';
  }

  /** Whether the person is already as far as they usually get in this assessment. */
  private reachesUsual(primary: number): boolean {
    if (this.reference === null) return false;
    const goal = this.setup.definition.target.find((criterion) => criterion.metric === this.setup.definition.primary);
    if (!goal) return false;
    const margin = HYSTERESIS[goal.metric === 'opposition' ? 'palm' : 'deg'] / 2;
    return goal.cmp === 'at-least' ? primary >= this.reference - margin : primary <= this.reference + margin;
  }

  /** Whether the position being held is still held: the target, or the person's own end range with the form still right. */
  private holds(attempt: Attempt, frame: TrackedFrame, sample: Sample, target: PostureCheck): boolean {
    if (target.state === 'met') return true;
    if (attempt.ownLevel === null || target.state === 'unknown') return false;
    const primary = this.setup.definition.primary;
    if (target.failing.some((criterion) => criterion.metric !== primary)) return false;
    return this.progressOf(frame, sample.primary) >= attempt.ownLevel - this.marginOf();
  }

  /** The hysteresis margin as a share of the way from the start to the target. */
  private marginOf(): number {
    const { definition, params } = this.setup;
    const goal = definition.target.find((criterion) => criterion.metric === definition.primary);
    if (!goal) return 0;
    const limit = params[goal.param];
    if (definition.primary === 'opposition') {
      const span = Math.abs(limit - (this.startValues?.primary ?? limit));
      return span < 1e-9 ? 0 : HYSTERESIS.palm / span;
    }
    return limit <= 0 ? 0 : HYSTERESIS.deg / limit;
  }

  /** The movements have been getting smaller: the last two went well short of the session's furthest. */
  private restAdvised(): boolean {
    if (this.reaches.length < 3) return false;
    const furthest = Math.max(...this.reaches);
    return furthest >= 0.5 && this.reaches.slice(-2).every((reach) => reach < furthest * TIRING);
  }

  private threshold(criterion: Criterion): number {
    return this.setup.params[criterion.param];
  }

  /**
   * `inside` widens the test by the hysteresis margin, for a position that is already held.
   * `fromStart` compares joint angles as a change from the start position (target criteria) instead of as they are.
   */
  private check(frame: TrackedFrame, criteria: readonly Criterion[], inside: boolean, fromStart: boolean): PostureCheck {
    const { digits, focus, minGrade } = this.setup;
    const failing: Criterion[] = [];
    let unknown = false;
    if (fromStart && !this.startValues) return UNKNOWN;
    const baseline = fromStart ? (this.startValues?.joints ?? null) : null;
    for (const criterion of criteria) {
      const { value } = evaluateMetric(frame, criterion.metric, digits, focus, minGrade, baseline);
      if (value === null) {
        unknown = true;
        continue;
      }
      const margin = inside ? HYSTERESIS[criterion.metric === 'opposition' ? 'palm' : 'deg'] : 0;
      const limit = this.threshold(criterion);
      const met = criterion.cmp === 'at-least' ? value >= limit - margin : value <= limit + margin;
      if (!met) failing.push(criterion);
    }
    return { state: unknown ? 'unknown' : failing.length === 0 ? 'met' : 'unmet', failing };
  }

  private sample(frame: TrackedFrame, primary: number): Sample {
    const joints: Sample['joints'] = {};
    if (frame.joints) {
      const wanted: Finger[] = this.setup.definition.primary === 'opposition' ? ['thumb', this.setup.focus] : this.setup.digits;
      for (const digit of wanted) {
        const entry: Partial<Record<JointId, { deg: number; grade: Grade }>> = {};
        for (const joint of DIGIT_JOINTS[digit]) {
          const estimate = frame.joints[digit][joint];
          if (estimate && usableGrade(estimate.grade, this.setup.minGrade)) entry[joint] = { deg: estimate.deg, grade: estimate.grade };
        }
        if (Object.keys(entry).length > 0) joints[digit] = entry;
      }
    }
    return { primary, joints };
  }

  private track(attempt: Attempt, sample: Sample, frame: TrackedFrame): void {
    attempt.view = frame.view?.kind ?? attempt.view;
    for (const [digit, joints] of Object.entries(sample.joints) as [Finger, Sample['joints'][Finger]][]) {
      attempt.digits.add(digit);
      const peaks = attempt.peak[digit] ?? (attempt.peak[digit] = {});
      for (const [joint, estimate] of Object.entries(joints ?? {}) as [JointId, { deg: number }][]) {
        peaks[joint] = Math.max(peaks[joint] ?? -Infinity, estimate.deg);
      }
    }
  }

  private close(attempt: Attempt, valid: boolean, rejectReason: RejectReason | null, now: number): RepRecord {
    const held = combine(attempt.samples);
    const joints: RepRecord['joints'] = {};
    for (const [digit, entries] of Object.entries(held.joints) as [Finger, Sample['joints'][Finger]][]) {
      const out: Partial<Record<JointId, RepJoint>> = {};
      for (const [joint, estimate] of Object.entries(entries ?? {}) as [JointId, { deg: number; grade: Grade }][]) {
        out[joint] = {
          held: round(estimate.deg),
          peak: round(attempt.peak[digit]?.[joint] ?? estimate.deg),
          start: this.startValues?.joints[digit]?.[joint] ? round(this.startValues.joints[digit]?.[joint]?.deg as number) : null,
          grade: estimate.grade,
        };
      }
      joints[digit] = out;
    }
    const opposition = this.setup.definition.primary === 'opposition';
    // Numbered when first closed; closing the same attempt again (a hold that carries on) keeps its number.
    const existing = this.pending && this.pending.startedAt === this.relative(attempt.startedAt) ? this.pending.attempt : null;
    if (existing === null) this.attempts += 1;
    return {
      attempt: existing ?? this.attempts,
      valid,
      rejectReason,
      startedAt: this.relative(attempt.startedAt),
      endedAt: this.relative(now),
      holdMs: Math.round(attempt.holdMs),
      timeToTargetMs: attempt.reachedAt !== null && attempt.leftStartAt !== null ? Math.max(0, Math.round(attempt.reachedAt - attempt.leftStartAt)) : null,
      primary: opposition ? Math.round(held.primary * 1000) / 1000 : round(held.primary),
      holdSd: (() => {
        const spread = robustSpread(attempt.samples.map((item) => item.primary));
        return spread === null ? null : opposition ? Math.round(spread * 1000) / 1000 : round(spread);
      })(),
      joints,
      digits: [...attempt.digits],
      returned: false,
      view: attempt.view,
      usable: attempt.frames === 0 ? 1 : Math.round((attempt.usableFrames / attempt.frames) * 100) / 100,
      ...(attempt.ownLevel !== null && !attempt.metTarget && rejectReason !== 'target-not-reached' ? { ownLimit: true } : {}),
    };
  }

  private snapshot(
    frame: TrackedFrame,
    blockers: Blocker[],
    events: EngineEvent[],
    primary: number | null,
    digits: Finger[],
    failing: Criterion[] = [],
  ): EngineState {
    const valid = this.validReps;
    const rejected = this.reps.length - valid;
    const holdProgress = this.phase === 'holding' && this.attempt ? Math.min(1, this.attempt.holdMs / this.holdMs) : this.phase === 'release' ? 1 : 0;
    return {
      phase: this.phase,
      paused: this.paused,
      validReps: valid,
      rejectedReps: rejected,
      targetReps: this.targetReps,
      holdProgress,
      progress: this.progressOf(frame, primary),
      rejectedBy: this.rejectedBy(),
      primary,
      digits,
      blockers,
      feedback: this.feedback(frame, blockers, failing),
      events,
      lastEvent: this.lastEvent,
      elapsedMs: this.elapsedMs(),
      ownRange: (this.phase === 'holding' || this.phase === 'release') && this.attempt?.ownLevel != null && !this.attempt.metTarget,
      advice: this.phase !== 'complete' && this.restAdvised() ? 'rest' : null,
    };
  }

  /** How far the primary quantity has come from the start position towards its target threshold, 0 to 1. */
  private progressOf(frame: TrackedFrame, primary: number | null): number {
    if (primary === null || !this.startValues) return 0;
    const { definition, params, digits, focus, minGrade } = this.setup;
    const goal = definition.target.find((criterion) => criterion.metric === definition.primary);
    if (!goal) return 0;
    const limit = params[goal.param];
    if (definition.primary === 'opposition') {
      const span = limit - this.startValues.primary;
      return Math.abs(span) < 1e-9 ? 0 : Math.min(1, Math.max(0, (primary - this.startValues.primary) / span));
    }
    const change = evaluateMetric(frame, definition.primary, digits, focus, minGrade, this.startValues.joints).value;
    return change === null || limit <= 0 ? 0 : Math.min(1, Math.max(0, change / limit));
  }

  private rejectedBy(): Partial<Record<RejectReason, number>> {
    const counts: Partial<Record<RejectReason, number>> = {};
    for (const rep of this.reps) if (rep.rejectReason) counts[rep.rejectReason] = (counts[rep.rejectReason] ?? 0) + 1;
    return counts;
  }

  private feedback(frame: TrackedFrame, blockers: Blocker[], failing: Criterion[]): Feedback {
    const { cues } = this.setup.definition;
    const viewAdvice = this.viewAdvice;
    if (this.phase === 'complete') return { tone: 'good', text: 'All repetitions recorded' };
    if (this.paused) return { tone: 'guide', text: 'Paused' };
    if (frame.status === 'lost') return { tone: 'guide', text: QUALITY_GUIDANCE['no-hand'] };

    // Unsteady tracking is passed over: anything else in the way is still said.
    const first = blockers.find((blocker) => blocker !== 'unstable');
    if (first === 'view') return { tone: 'guide', text: viewAdvice };
    if (first === 'hidden') return { tone: 'guide', text: `The joints being assessed are hidden. ${viewAdvice}` };
    if (first && first !== 'not-at-start') {
      // Settling is only worth saying before a session is under way.
      if (first === 'settling' && this.phase !== 'searching' && this.phase !== 'positioning') return this.phaseCue(failing);
      return { tone: first === 'device-moving' ? 'caution' : 'guide', text: QUALITY_GUIDANCE[first] };
    }
    if (this.phase === 'positioning') return { tone: 'guide', text: cues.start };
    return this.phaseCue(failing);
  }

  private phaseCue(failing: Criterion[]): Feedback {
    const { cues } = this.setup.definition;
    switch (this.phase) {
      case 'settling':
        return { tone: 'good', text: 'Starting position found. Hold it' };
      case 'ready': {
        // A specific correction only when it is the one thing missing and the data shows it.
        const hinted = failing.length === 1 && failing[0].hint ? failing[0].hint : null;
        const others = this.setup.definition.target.length - failing.length;
        if (hinted && others > 0) return { tone: 'active', text: hinted };
        const asked = this.attempt?.encouragedAt;
        if (asked != null && this.lastAt - asked < ENCOURAGE_SHOWN_MS) return { tone: 'active', text: COACHING.further };
        return { tone: 'active', text: cues.move };
      }
      case 'holding': {
        const attempt = this.attempt;
        if (attempt?.ownLevel != null && !attempt.metTarget) return { tone: 'good', text: attempt.ownReason === 'usual' ? COACHING.usual : COACHING.own };
        return { tone: 'good', text: cues.hold };
      }
      case 'release':
        return { tone: 'good', text: this.pending ? `Recorded. ${cues.release}` : cues.release };
      default:
        return { tone: 'guide', text: cues.start };
    }
  }
}

/** What is said while coaching. Never "push", never "force". */
export const COACHING = {
  further: 'A little further, only if it’s comfortable',
  own: 'That’s your range today. Hold it there',
  usual: 'As far as last time. Hold it there',
} as const;

// ---------- Small statistics ----------

const round = (value: number): number => Math.round(value * 10) / 10;

/** Sample standard deviation. Null with fewer than two values. */
export function deviation(values: readonly number[]): number | null {
  if (values.length < 2) return null;
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  return Math.sqrt(values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (values.length - 1));
}

/**
 * How much a held value wandered: the median absolute deviation, scaled to read
 * like a standard deviation for well-behaved data. The first moments of a hold
 * are still the tail of the movement into it; unlike a plain standard deviation,
 * this is not thrown by them.
 */
export function robustSpread(values: readonly number[]): number | null {
  if (values.length < 3) return null;
  const centre = median(values) as number;
  return 1.4826 * (median(values.map((value) => Math.abs(value - centre))) as number);
}

const GRADES: Grade[] = ['unavailable', 'inferred', 'direct'];

/** The median of each quantity across samples; a joint's grade is the weakest it was seen at. */
function combine(samples: readonly Sample[]): Sample {
  const joints: Sample['joints'] = {};
  const seen = new Map<string, { digit: Finger; joint: JointId; values: number[]; grade: number }>();
  for (const sample of samples) {
    for (const [digit, entries] of Object.entries(sample.joints) as [Finger, Sample['joints'][Finger]][]) {
      for (const [joint, estimate] of Object.entries(entries ?? {}) as [JointId, { deg: number; grade: Grade }][]) {
        const key = `${digit}.${joint}`;
        const entry = seen.get(key) ?? { digit, joint, values: [], grade: GRADE_RANK.direct };
        entry.values.push(estimate.deg);
        entry.grade = Math.min(entry.grade, GRADE_RANK[estimate.grade]);
        seen.set(key, entry);
      }
    }
  }
  for (const { digit, joint, values, grade } of seen.values()) {
    // A joint seen in under half the samples was not really held in view.
    if (values.length < samples.length / 2) continue;
    (joints[digit] ?? (joints[digit] = {}))[joint] = { deg: median(values) as number, grade: GRADES[grade] };
  }
  return { primary: median(samples.map((sample) => sample.primary)) ?? 0, joints };
}
