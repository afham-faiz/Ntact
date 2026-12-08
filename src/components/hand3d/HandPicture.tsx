/**
 * The porcelain hand as a picture in the app. The hand is white, so it always
 * stands on a tinted stage of its own, never on a white card.
 */
import type { CSSProperties, ReactNode } from 'react';
import type { Finger, Hand } from '../../domain/types';
import { cx } from '../ui';
import { Hand3D } from './index';
import type { HandPose3D, PoseLike } from './poses';

export const STAGE_BACKGROUND = {
  light: 'linear-gradient(180deg, #EEF2F8 0%, #D5DDEA 100%)',
  dark: 'linear-gradient(180deg, #1C2C52 0%, #0E1A33 100%)',
} as const;

export type StageTone = keyof typeof STAGE_BACKGROUND;

export function HandStage({ tone = 'light', className, style, children }: { tone?: StageTone; className?: string; style?: CSSProperties; children: ReactNode }) {
  return (
    <div
      className={cx('relative overflow-hidden', className)}
      style={{
        background: STAGE_BACKGROUND[tone],
        boxShadow: tone === 'light' ? 'inset 0 0 0 1px rgba(20,33,61,0.06)' : 'inset 0 0 0 1px rgba(255,255,255,0.08)',
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/** A hand at rest, fingers a little curled: how a hand lies on a table. */
export const RESTING: HandPose3D = {
  fingers: {
    index: { mcp: 14, pip: 18, dip: 8, spread: 0.55 },
    middle: { mcp: 16, pip: 20, dip: 9, spread: 0.55 },
    ring: { mcp: 18, pip: 22, dip: 10, spread: 0.55 },
    little: { mcp: 20, pip: 24, dip: 10, spread: 0.55 },
  },
  thumb: { cmcFlex: 4, cmcAcross: 6, mcp: 8, ip: 8 },
};

/**
 * One hand, the patient's finger in gold. Still unless `sway` is set, so a picture
 * shown during a test never moves and so never hints at anything.
 */
export function HandPicture({
  hand,
  finger,
  pose = 'open',
  yaw = 0,
  sway = false,
  tone = 'light',
  label,
  className,
  children,
}: {
  hand: Hand;
  /** The digits in gold: one, several, all or none. */
  finger: Finger | readonly Finger[] | null;
  pose?: PoseLike;
  yaw?: number;
  sway?: boolean;
  tone?: StageTone;
  label: string;
  className?: string;
  /** Laid over the stage: a status, a caption. */
  children?: ReactNode;
}) {
  return (
    <HandStage tone={tone} className={className}>
      <Hand3D pose={pose} side={hand} yaw={yaw} highlight={finger} sway={sway} label={label} className="absolute inset-0" />
      {children}
    </HandStage>
  );
}
