/**
 * Instructional figures: a hand showing a movement, so that nobody has to read a
 * paragraph and guess.
 *
 *   MovementGuide   the movement, animated: start, move, hold, return, on a loop,
 *                   or following the stage a live session has reached
 *   HandDrawing     one still posture
 *
 * Both are the porcelain 3D hand, bent at its joints, in the view the person is
 * being asked for and mirrored the way a selfie view mirrors them. They are
 * illustrations: never a picture of a person, never a measurement.
 *
 * `HandSvg` and `posePoints` draw the older flat hand from the kinematic model; only
 * the design lab still uses them.
 */
import { type ReactNode } from 'react';
import { recommendedView, type ResolvedAssessment } from '../../assessment/definitions';
import type { CameraSetup } from '../../assessment/types';
import { usePrefersReducedMotion } from '../../app/hooks';
import { Hand3D } from '../../components/hand3d';
import { POSES, oneFingerPose, oppositionPose as oppositionPose3D, type HandPose3D, type PoseStep } from '../../components/hand3d/poses';
import { cx } from '../../components/ui';
import type { Finger, Hand } from '../../domain/types';
import type { HandView } from '../../tracking/geometry';
import { observePose, type HandPose } from '../../tracking/handModel';
import { colourOf, forearmEnd, handOps, type ArtPoint, type ArtStyle } from './handArt';

type FigureKey = ResolvedAssessment['definition']['figure']['start' | 'target'];

function project(pose: HandPose, camera: { yaw: number; pitch: number }, mirror: boolean): ArtPoint[] {
  // A long lens: the drawing is flat, like the app's other hand illustration, with no near-and-far distortion.
  const image = observePose(pose, { ...camera, aspect: 1, centreX: 0.5, centreY: 0.5, distance: 6, focal: 12 }).image;
  return image.map((point) => ({ x: mirror ? 1 - point.x : point.x, y: point.y, z: point.z }));
}

interface Box {
  minX: number;
  minY: number;
  span: number;
  offsetX: number;
  offsetY: number;
}

/** One frame for every posture of a movement, so the hand does not slide about as it moves. Leaves room for the forearm. */
function boxOf(sets: ArtPoint[][]): Box {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const points of sets) {
    for (const point of [...points, forearmEnd(points)]) {
      minX = Math.min(minX, point.x);
      maxX = Math.max(maxX, point.x);
      minY = Math.min(minY, point.y);
      maxY = Math.max(maxY, point.y);
    }
  }
  const span = Math.max(maxX - minX, maxY - minY) || 1;
  return { minX, minY, span, offsetX: (span - (maxX - minX)) / 2, offsetY: (span - (maxY - minY)) / 2 };
}

const SIZE = 100;
const MARGIN = 9;
/** The ink line, in the drawing's units: about the weight of the app's other hand illustration at the sizes these are shown. */
const LINE = 0.85;

const place = (points: ArtPoint[], box: Box): ArtPoint[] =>
  points.map((point) => ({
    x: MARGIN + ((point.x - box.minX + box.offsetX) / box.span) * (SIZE - MARGIN * 2),
    y: MARGIN + ((point.y - box.minY + box.offsetY) / box.span) * (SIZE - MARGIN * 2),
    // Depth is scaled with the rest, so "in front of the palm" means the same at any size.
    z: (point.z / box.span) * (SIZE - MARGIN * 2),
  }));

/** A single posture laid out in the drawing's 100 by 100 box, landmark by landmark, for figures that add their own labels. */
export function posePoints(pose: HandPose, camera: { yaw: number; pitch: number }, mirror = true): ArtPoint[] {
  const points = project(pose, camera, mirror);
  return place(points, boxOf([points]));
}

export function HandSvg({
  points,
  style,
  highlight,
  label,
  className,
  children,
}: {
  points: ArtPoint[];
  style: ArtStyle;
  highlight: readonly Finger[];
  label: string;
  className?: string;
  /** Drawn on top of the hand, in the same 100 by 100 units. */
  children?: ReactNode;
}) {
  const ops = handOps(points, highlight, LINE);
  const d = (path: { x: number; y: number }[], closed: boolean) => `${path.map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x.toFixed(2)} ${point.y.toFixed(2)}`).join(' ')}${closed ? ' Z' : ''}`;
  return (
    <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className={cx('block aspect-square w-full', className)} role="img" aria-label={`${label}. Illustration.`}>
      {ops.map((op, index) => {
        const colour = colourOf(op, style);
        return <path key={index} d={d(op.path, op.closed)} fill={op.closed ? colour : 'none'} stroke={colour} strokeWidth={op.width} strokeOpacity={op.alpha} strokeLinecap={op.cap} strokeLinejoin="round" />;
      })}
      {children}
    </svg>
  );
}

// ---------- The guide, on the porcelain 3D hand ----------

/** A posture of a movement as joint angles for the 3D hand. */
function guidePose(key: FigureKey, setup: ResolvedAssessment): HandPose3D {
  if (key === 'opposition-open') return POSES.open;
  if (key === 'opposition-touch') return oppositionPose3D(setup.focus);
  if (setup.definition.digits === 'one-finger' && key !== 'open') return oneFingerPose(setup.focus);
  return POSES[key];
}

/**
 * How the 3D hand is turned for the view being asked for, in degrees. Negative brings
 * the thumb side round to the camera, whichever hand is drawn.
 */
function guideYaw(view: HandView): number {
  if (view === 'radial') return -72;
  if (view === 'ulnar') return 72;
  if (view === 'oblique') return 38;
  if (view === 'dorsal') return 180;
  return 0;
}

/** The digit shown in gold: the one the movement is about, if there is one. */
function guideHighlight(setup: ResolvedAssessment): Finger | null {
  if (setup.definition.primary === 'opposition' || setup.definition.digits === 'one-finger') return setup.focus;
  return null;
}

/** A selfie view mirrors you, so a right hand is drawn as the left hand you see in a mirror. */
const mirrored = (hand: Hand): Hand => (hand === 'right' ? 'left' : 'right');

/** The porcelain hand is white, so it always stands on a tinted stage of its own, never on a white card. */
const STAGE = {
  light: 'linear-gradient(180deg, #EEF2F8 0%, #D5DDEA 100%)',
  dark: 'linear-gradient(180deg, #1C2C52 0%, #0E1A33 100%)',
} as const;

function Stage({ tone, children, className }: { tone: 'light' | 'dark'; children: ReactNode; className?: string }) {
  return (
    <div className={cx('relative aspect-square w-full overflow-hidden rounded-[20px]', className)} style={{ background: STAGE[tone], boxShadow: tone === 'light' ? 'inset 0 0 0 1px rgba(20,33,61,0.06)' : 'inset 0 0 0 1px rgba(255,255,255,0.08)' }}>
      {children}
    </div>
  );
}

/** One still posture of the movement. */
export function HandDrawing({ setup, hand, which, camera = 'laptop', tone = 'light', className }: { setup: ResolvedAssessment; hand: Hand; which: 'start' | 'target'; camera?: CameraSetup; tone?: 'light' | 'dark'; className?: string }) {
  const view = recommendedView(setup.definition, setup.focus, camera);
  return (
    <Stage tone={tone} className={className}>
      <Hand3D
        pose={guidePose(which === 'start' ? setup.definition.figure.start : setup.definition.figure.target, setup)}
        side={mirrored(hand)}
        yaw={guideYaw(view)}
        highlight={guideHighlight(setup)}
        label={which === 'start' ? 'Start position' : 'Target position'}
        className="absolute inset-0"
      />
    </Stage>
  );
}

export type GuideStage = 'start' | 'move' | 'hold' | 'return';

/**
 * The movement, shown on the porcelain hand.
 *
 * With no `stage`, it loops through the whole movement. With one, it shows what
 * to do at that stage of a live session: the start position, the movement into
 * the target (repeating), the held target, or the movement back.
 *
 * With reduced motion switched on it shows the start and target side by side.
 */
export function MovementGuide({
  setup,
  hand,
  camera = 'laptop',
  stage,
  tone = 'light',
  caption = true,
  className,
}: {
  setup: ResolvedAssessment;
  hand: Hand;
  camera?: CameraSetup;
  stage?: GuideStage;
  tone?: 'light' | 'dark';
  caption?: boolean;
  className?: string;
}) {
  const reduced = usePrefersReducedMotion();
  const view = recommendedView(setup.definition, setup.focus, camera);
  const from = guidePose(setup.definition.figure.start, setup);
  const to = guidePose(setup.definition.figure.target, setup);
  const soft = tone === 'dark' ? 'text-mist' : 'text-ink-soft';
  const strong = tone === 'dark' ? 'text-white' : 'text-ink';
  const common = { side: mirrored(hand), yaw: guideYaw(view), highlight: guideHighlight(setup) };

  if (reduced) {
    return (
      <div className={className}>
        <div className="flex items-center gap-2">
          <figure className="min-w-0 flex-1">
            <Stage tone={tone}>
              <Hand3D {...common} pose={from} label={`${setup.definition.title}: start position`} className="absolute inset-0" />
            </Stage>
            <figcaption className={cx('mt-1 text-center text-[12.5px] font-semibold', soft)}>Start</figcaption>
          </figure>
          <figure className="min-w-0 flex-1">
            <Stage tone={tone}>
              <Hand3D {...common} pose={to} label={`${setup.definition.title}: the position to hold`} className="absolute inset-0" />
            </Stage>
            <figcaption className={cx('mt-1 text-center text-[12.5px] font-semibold', soft)}>Hold</figcaption>
          </figure>
        </div>
      </div>
    );
  }

  // The start, into the target and held there; or, for the way back, the reverse.
  const sequence: PoseStep[] | undefined =
    stage === 'start' || stage === 'hold'
      ? undefined
      : stage === 'return'
        ? [
            { pose: to, hold: 0.5 },
            { pose: from, hold: 1 },
          ]
        : [
            { pose: from, hold: stage === 'move' ? 0.5 : 0.9 },
            { pose: to, hold: stage === 'move' ? 1 : 1.5 },
          ];
  const words = stage === 'start' ? 'the start position' : stage === 'hold' ? 'the position to hold' : stage === 'return' ? 'moving back to the start' : 'the movement, start to finish';

  return (
    <div className={className}>
      <Stage tone={tone}>
        <Hand3D {...common} pose={stage === 'hold' ? to : from} sequence={sequence} label={`${setup.definition.title}: ${words}`} className="absolute inset-0" />
      </Stage>
      {caption ? (
        <p className={cx('mt-1.5 text-center text-[11.5px] leading-4', soft)}>
          An illustration, shown as a mirror would show you. <span className={cx('sr-only-live', strong)}>Not a picture of your hand.</span>
        </p>
      ) : null}
    </div>
  );
}

/** The old name, kept for the places that only need the movement shown. */
export function MovementFigure({ setup, hand, tone = 'light', className }: { setup: ResolvedAssessment; hand: Hand; tone?: 'dark' | 'light'; className?: string }) {
  return <MovementGuide setup={setup} hand={hand} tone={tone} className={className} />;
}
