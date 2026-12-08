/**
 * A porcelain 3D hand, bent at its real joints, with the assessed digit in gold.
 *
 * The model is the WebXR generic hand (MIT, see public/models/hand/LICENSE.md).
 * three.js loads only when a page shows one of these. Without WebGL the space
 * stays empty and the label still describes the figure. With reduced motion the
 * hand holds its first pose.
 */
import { lazy, Suspense } from 'react';
import type { Finger, Hand } from '../../domain/types';
import { cx } from '../ui';
import type { PoseLike, PoseStep } from './poses';

export interface Hand3DOptions {
  /** A still pose, named or as joint angles. Ignored when `sequence` is given. */
  pose?: PoseLike;
  /** A looping animation through these poses. */
  sequence?: readonly PoseStep[];
  /** The digits drawn in gold: one, a list (any number, all five) or `null` / `[]` for none. */
  highlight?: Finger | readonly Finger[] | null;
  side?: Hand;
  /** Degrees about the vertical axis: 0 palm to camera, -80 a right hand's little-finger side. */
  yaw?: number;
  /** A slow, small drift, so a still hand feels alive. */
  sway?: boolean;
  /** Turns side-on by this many degrees and back, slowly. */
  turn?: number;
  /** Turns a little towards the mouse pointer, on a screen at least 1024 px wide. Off with reduced motion, on touch screens and on phones. */
  follow?: boolean;
  /** `hand` (the default) shows the hand to just past the wrist; `arm` shows a little forearm too. */
  frame?: 'hand' | 'arm';
}

const HandCanvas = lazy(() => import('./HandCanvas').then((module) => ({ default: module.HandCanvas })));

export function Hand3D({ label, className, ...options }: Hand3DOptions & { label: string; className?: string }) {
  return (
    <div role="img" aria-label={`${label}. Illustration.`} className={cx(/\b(absolute|fixed|sticky)\b/.test(className ?? '') ? null : 'relative', className)}>
      <Suspense fallback={null}>
        <HandCanvas {...options} />
      </Suspense>
    </div>
  );
}

export type { HandPose3D, PoseLike, PoseName, PoseStep } from './poses';
