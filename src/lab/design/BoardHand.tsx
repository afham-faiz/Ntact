/**
 * The four hand drawings compared on the design board. All four are drawn from the
 * same landmarks as the app's kinematic hand, so each bends where the tracked skeleton bends.
 */
import { useId } from 'react';
import type { Finger } from '../../domain/types';
import { BONES, CHAIN } from '../../tracking/geometry';
import { HandSvg } from '../../features/movement/HandFigure';
import type { ArtPoint, ArtStyle } from '../../features/movement/handArt';
import { GOLD, NAVY, type HandStyle } from './directions';

export function BoardHand({
  points,
  style,
  dark = false,
  highlight = ['index'],
  className,
}: {
  points: ArtPoint[];
  style: HandStyle;
  dark?: boolean;
  highlight?: Finger[];
  className?: string;
}) {
  const id = useId().replace(/:/g, '');
  if (style === 'diagram') return <JointDiagram points={points} dark={dark} highlight={highlight} className={className} />;

  let art: ArtStyle;
  let defs = null;
  if (style === 'line') {
    art = dark ? { skin: '#1E2C4C', outline: '#FFFFFF', accent: GOLD, crease: 'rgba(255,255,255,0.35)' } : { skin: '#FFFFFF', outline: NAVY, accent: GOLD, crease: 'rgba(20,33,61,0.28)' };
  } else if (style === 'solid') {
    art = dark ? { skin: '#FFFFFF', outline: '#FFFFFF', accent: GOLD, crease: 'rgba(20,33,61,0.25)' } : { skin: NAVY, outline: NAVY, accent: GOLD, crease: 'rgba(255,255,255,0.3)' };
  } else {
    defs = (
      <defs>
        <linearGradient id={`skin-${id}`} x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0" stopColor={dark ? '#5A6B8E' : '#F4F6FA'} />
          <stop offset="1" stopColor={dark ? '#34436A' : '#C9D2E1'} />
        </linearGradient>
      </defs>
    );
    art = { skin: `url(#skin-${id})`, outline: dark ? '#8C9BBB' : '#8E9AB2', accent: GOLD, crease: dark ? 'rgba(255,255,255,0.25)' : 'rgba(20,33,61,0.2)' };
  }
  return (
    <HandSvg points={points} style={art} highlight={highlight} label="A drawn hand" className={className}>
      {defs}
    </HandSvg>
  );
}

/** Bones as rounded strokes, joints as rings: where the hand bends, and nothing else. */
function JointDiagram({ points, dark, highlight, className }: { points: ArtPoint[]; dark: boolean; highlight: Finger[]; className?: string }) {
  const ink = dark ? '#FFFFFF' : NAVY;
  const paper = dark ? '#111B30' : '#FFFFFF';
  const lit = new Set<number>();
  for (const finger of highlight) for (const index of CHAIN[finger]) lit.add(index);
  const palm = [0, 1, 5, 9, 13, 17].map((index) => `${points[index].x.toFixed(2)},${points[index].y.toFixed(2)}`).join(' ');
  return (
    <svg viewBox="0 0 100 100" className={className ?? 'block aspect-square w-full'} role="img" aria-label="A joint diagram of a hand. Illustration.">
      <polygon points={palm} fill={dark ? 'rgba(255,255,255,0.08)' : 'rgba(20,33,61,0.07)'} stroke="none" />
      {BONES.map(([a, b]) => {
        const on = lit.has(a) && lit.has(b);
        return <line key={`${a}-${b}`} x1={points[a].x} y1={points[a].y} x2={points[b].x} y2={points[b].y} stroke={on ? GOLD : ink} strokeWidth={on ? 2.6 : 2.1} strokeLinecap="round" />;
      })}
      {points.map((point, index) => (
        <circle key={index} cx={point.x} cy={point.y} r={index % 4 === 0 && index > 0 ? 1.25 : 1.7} fill={paper} stroke={lit.has(index) ? GOLD : ink} strokeWidth="0.9" />
      ))}
    </svg>
  );
}
