/**
 * Three screens drawn in each design direction: the /demo front door, a /present
 * slide with the live camera, and the patient app's Today screen.
 *
 * These are mock-ups. Every figure on them is illustrative and is labelled so.
 */
import type { CSSProperties, ReactNode } from 'react';
import { useMemo } from 'react';
import { CaretRight, Check } from '@phosphor-icons/react';
import { BONES, CHAIN } from '../../tracking/geometry';
import { postureOf } from '../../tracking/handModel';
import { posePoints } from '../../features/movement/HandFigure';
import { BoardHand } from './BoardHand';
import type { Direction, Palette } from './directions';

export type Mode = 'light' | 'dark';

function usePoses() {
  return useMemo(
    () => ({
      open: posePoints(postureOf('open', 'right'), { yaw: 0, pitch: 0 }),
      fist: posePoints(postureOf('fist', 'right', 0.72), { yaw: 18, pitch: 0 }),
      
    }),
    [],
  );
}

const paletteOf = (direction: Direction, mode: Mode): Palette => (mode === 'dark' ? direction.dark : direction.light);

function rootStyle(direction: Direction, mode: Mode, width: number, height: number): CSSProperties {
  const p = paletteOf(direction, mode);
  return {
    width,
    height,
    background: p.ground,
    color: p.ink,
    fontFamily: direction.fonts.text,
    overflow: 'hidden',
    position: 'relative',
    fontFeatureSettings: '"tnum" 1',
  };
}

function Display({ direction, size, children, style }: { direction: Direction; size?: number; children: ReactNode; style?: CSSProperties }) {
  const d = direction.display;
  return (
    <h1 style={{ fontFamily: direction.fonts.display, fontWeight: d.weight, letterSpacing: d.tracking, fontSize: size ?? d.size, lineHeight: d.leading, margin: 0, ...style }}>
      {children}
    </h1>
  );
}

/** A container in the direction's own way: a solid panel, a ruled group, or a panel with one soft shadow. */
function Panel({ direction, mode, children, style, pad = 24 }: { direction: Direction; mode: Mode; children: ReactNode; style?: CSSProperties; pad?: number }) {
  const p = paletteOf(direction, mode);
  const [, r2] = direction.radius;
  const base: CSSProperties =
    direction.containers === 'rules'
      ? { borderTop: `1px solid ${p.rule}`, paddingTop: pad }
      : direction.containers === 'shadow'
        ? { background: p.surface, borderRadius: r2, padding: pad, boxShadow: mode === 'dark' ? '0 1px 2px rgba(0,0,0,.4)' : '0 1px 2px rgba(20,33,61,.06), 0 8px 24px rgba(20,33,61,.07)' }
        : { background: p.surface, borderRadius: r2, padding: pad, border: `1px solid ${p.rule}` };
  return <div style={{ ...base, ...style }}>{children}</div>;
}

function Button({ direction, kind, onBlock, children }: { direction: Direction; kind: 'primary' | 'secondary'; onBlock?: boolean; children: ReactNode }) {
  const [r1] = direction.radius;
  const navyText = '#14213D';
  if (kind === 'primary') {
    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', height: 48, padding: '0 22px', borderRadius: Math.max(r1, 4), background: onBlock ? '#ECB424' : '#14213D', color: onBlock ? navyText : '#FFFFFF', fontWeight: 600, fontSize: 16 }}>
        {children}
      </span>
    );
  }
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', height: 48, padding: '0 22px', borderRadius: Math.max(r1, 4), border: `1.5px solid ${onBlock ? 'rgba(255,255,255,.55)' : 'currentColor'}`, fontWeight: 600, fontSize: 16 }}>
      {children}
    </span>
  );
}

function Wordmark({ direction }: { direction: Direction }) {
  return <span style={{ fontFamily: direction.fonts.display, fontWeight: 700, fontSize: 22, letterSpacing: '-0.03em' }}>Ntact</span>;
}

// ---------- Front door ----------

const STEPS = [
  { title: 'Touch', line: 'The wearable tests sensation at the fingertip and turns pressure into feedback at the wrist.' },
  { title: 'Movement', line: 'The phone camera follows the finger joints through a set movement. Video never leaves the device.' },
  { title: 'Record', line: 'Every estimate keeps how the joint was seen and how well the camera could see it.' },
  { title: 'Review', line: 'Clinicians see who needs attention first, and the record behind it.' },
];

export function FrontDoor({ direction, mode }: { direction: Direction; mode: Mode }) {
  const poses = usePoses();
  const p = paletteOf(direction, mode);
  const blockHero = direction.hero === 'block';
  const heroText = blockHero ? p.onBlock : p.ink;
  const heroSoft = blockHero ? p.onBlockSoft : p.soft;
  const handDark = blockHero || mode === 'dark';

  const nav = (
    <div style={{ display: 'flex', alignItems: 'center', height: 76, padding: '0 64px', gap: 36, color: blockHero ? p.onBlock : p.ink }}>
      <Wordmark direction={direction} />
      <span style={{ display: 'flex', gap: 28, fontSize: 15, fontWeight: 500, marginLeft: 24, color: blockHero ? p.onBlockSoft : p.soft }}>
        <span>How it works</span>
        <span>Patient app</span>
        <span>Clinician portal</span>
      </span>
      <span style={{ marginLeft: 'auto', fontSize: 13.5, color: blockHero ? p.onBlockSoft : p.soft }}>Research prototype. Fictional data.</span>
    </div>
  );

  const headline = 'Recovery after a fingertip nerve injury, followed at home and reviewed in clinic.';
  const sub = 'Ntact pairs a wearable that tests and assists touch with a phone app for daily sensation tests and camera-guided hand exercises, and a portal where clinicians see what changed.';

  let hero: ReactNode;
  if (direction.hero === 'poster') {
    hero = (
      <div style={{ padding: '24px 64px 0' }}>
        <Display direction={direction} style={{ maxWidth: 1120 }}>
          {headline}
        </Display>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 260px', gap: 40, marginTop: 36, alignItems: 'start' }}>
          <p style={{ fontSize: 18, lineHeight: 1.5, color: p.soft, margin: 0 }}>{sub}</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'flex-start' }}>
            <Button direction={direction} kind="primary">See the patient app</Button>
            <Button direction={direction} kind="secondary">See the clinician portal</Button>
          </div>
          <div style={{ background: p.accent, height: 220, display: 'grid', placeItems: 'center' }}>
            <BoardHand points={poses.open} style={direction.hand} className="block aspect-square w-[200px]" />
          </div>
        </div>
      </div>
    );
  } else {
    hero = (
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: 56, padding: blockHero ? '16px 64px 40px' : '28px 64px 28px', alignItems: 'center', color: heroText }}>
        <div>
          <Display direction={direction}>{headline}</Display>
          <p style={{ fontSize: 19, lineHeight: 1.5, color: heroSoft, margin: '24px 0 0', maxWidth: 620 }}>{sub}</p>
          <div style={{ display: 'flex', gap: 12, marginTop: 28 }}>
            <Button direction={direction} kind="primary" onBlock={blockHero}>See the patient app</Button>
            <Button direction={direction} kind="secondary" onBlock={blockHero}>See the clinician portal</Button>
          </div>
        </div>
        <div style={{ position: 'relative' }}>
          {blockHero ? (
            <BoardHand points={poses.open} style={direction.hand} dark className="block aspect-square w-full" />
          ) : (
            <Panel direction={direction} mode={mode} pad={20} style={{ background: direction.containers === 'rules' ? 'transparent' : p.surface }}>
              <BoardHand points={poses.open} style={direction.hand} dark={handDark} className="block aspect-square w-full" />
              <p style={{ margin: '4px 0 0', fontSize: 13, color: p.soft, textAlign: 'center' }}>Drawn from the tracking model, not a photograph.</p>
            </Panel>
          )}
        </div>
      </div>
    );
  }

  return (
    <div style={{ ...rootStyle(direction, mode, 1280, 800), display: 'flex', flexDirection: 'column' }}>
      <div style={{ background: blockHero ? p.block : 'transparent' }}>
        {nav}
        {hero}
      </div>
      <div style={{ padding: '0 64px 44px', marginTop: 'auto' }}>
        <Panel direction={direction} mode={mode} pad={24}>
          <div style={{ display: 'grid', gridTemplateColumns: '1.35fr 1fr 1fr 1fr', gap: 32 }}>
            {STEPS.map((step, index) => (
              <div key={step.title} style={{ borderLeft: index === 0 ? 'none' : `1px solid ${p.rule}`, paddingLeft: index === 0 ? 0 : 24 }}>
                <span style={{ fontFamily: direction.numbers === 'mono' ? direction.fonts.mono : direction.fonts.text, fontSize: 14, color: index === 1 ? (mode === 'dark' ? p.accent : p.ink) : p.soft, fontWeight: 600 }}>
                  {String(index + 1).padStart(2, '0')}
                  {index === 1 ? <span style={{ display: 'inline-block', width: 22, height: 3, background: p.accent, margin: '0 0 4px 10px', verticalAlign: 'middle' }} /> : null}
                </span>
                <h3 style={{ margin: '6px 0 4px', fontFamily: direction.fonts.display, fontSize: index === 0 ? 24 : 20, fontWeight: direction.display.weight, letterSpacing: '-0.015em' }}>{step.title}</h3>
                <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.45, color: p.soft }}>{step.line}</p>
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}

// ---------- The /present slide ----------

function Arc({ value, seen, colour, track }: { value: number; seen: 'direct' | 'inferred'; colour: string; track: string }) {
  const f = Math.max(0, Math.min(1, (value + 20) / 140));
  const x = 22 - 18 * Math.cos(Math.PI * f);
  const y = 22 - 18 * Math.sin(Math.PI * f);
  return (
    <svg viewBox="0 0 44 26" width="60" height="36" aria-hidden="true">
      <path d="M4 22 A18 18 0 0 1 40 22" fill="none" stroke={track} strokeWidth="3" strokeLinecap="round" />
      <path d={`M4 22 A18 18 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)}`} fill="none" stroke={colour} strokeWidth="3" strokeLinecap="round" strokeDasharray={seen === 'inferred' ? '1 5' : undefined} />
      <circle cx={x} cy={y} r="3.2" fill="#ECB424" stroke={colour} strokeWidth="1" />
    </svg>
  );
}

function CameraPicture({ direction, height, poses }: { direction: Direction; height: number; poses: ReturnType<typeof usePoses> }) {
  const points = poses.fist;
  const lit = new Set(CHAIN.index);
  return (
    <div style={{ position: 'relative', height, background: 'radial-gradient(120% 90% at 50% 40%, #2A2E36 0%, #15181E 70%)', overflow: 'hidden', borderRadius: direction.slide === 'light' ? direction.radius[1] : 0 }}>
      {/* A stand-in for the camera picture: a blurred hand where the person's hand would be. */}
      <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', filter: 'blur(5px)', opacity: 0.55 }}>
        <BoardHand points={points} style="soft" dark className="block aspect-square h-[80%]" />
      </div>
      <svg viewBox="0 0 100 100" style={{ position: 'absolute', left: '50%', top: '50%', height: '80%', transform: 'translate(-50%, -50%)' }} aria-hidden="true">
        {BONES.map(([a, b]) => (
          <line key={`${a}-${b}`} x1={points[a].x} y1={points[a].y} x2={points[b].x} y2={points[b].y} stroke={lit.has(a) && lit.has(b) ? '#ECB424' : '#FFFFFF'} strokeWidth={lit.has(a) && lit.has(b) ? 1.5 : 0.9} strokeLinecap="round" opacity={0.95} />
        ))}
        {points.map((point, index) => (
          <circle key={index} cx={point.x} cy={point.y} r={lit.has(index) ? 1.4 : 1} fill={lit.has(index) ? '#ECB424' : '#FFFFFF'} />
        ))}
      </svg>
      <span style={{ position: 'absolute', left: 20, top: 18, fontSize: 13, fontWeight: 600, color: '#FFFFFF', background: 'rgba(10,14,22,.55)', padding: '6px 10px', borderRadius: 4 }}>Camera picture stand-in</span>
    </div>
  );
}

const SECTIONS = ['Overview', 'Sensory test', 'Physio', 'The data', 'Clinician'];

export function PresentSlide({ direction, mode }: { direction: Direction; mode: Mode }) {
  const poses = usePoses();
  const p = paletteOf(direction, mode);
  const dark = direction.slide === 'dark' || mode === 'dark';
  const railBg = direction.slide === 'dark' ? (mode === 'dark' ? p.surface : '#14213D') : p.ground;
  const railInk = dark ? '#FFFFFF' : p.ink;
  const railSoft = dark ? (mode === 'dark' ? p.soft : '#B7C1D4') : p.soft;
  const track = dark ? 'rgba(255,255,255,.16)' : 'rgba(20,33,61,.12)';
  const num = direction.numbers === 'mono' ? direction.fonts.mono : direction.fonts.text;
  const joints = [
    { name: 'Knuckle', clinical: 'MCP', value: 71, seen: 'direct' as const },
    { name: 'Middle joint', clinical: 'PIP', value: 88, seen: 'inferred' as const },
    { name: 'End joint', clinical: 'DIP', value: 43, seen: 'inferred' as const },
  ];

  const rail = (
    <div style={{ background: railBg, color: railInk, padding: direction.slide === 'dark' ? '36px 36px 28px' : '8px 8px 0 36px', display: 'flex', flexDirection: 'column', height: '100%' }}>
      <span style={{ fontSize: 14, color: railSoft, fontWeight: 600 }}>Physio · Composite fist</span>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginTop: 14 }}>
        <span style={{ fontFamily: num, fontSize: 64, fontWeight: 600, lineHeight: 1, letterSpacing: '-0.03em' }}>2</span>
        <span style={{ fontSize: 18, color: railSoft }}>of 3 repetitions</span>
      </div>
      <p style={{ fontFamily: direction.fonts.display, fontSize: 28, lineHeight: 1.2, fontWeight: direction.display.weight, letterSpacing: '-0.015em', margin: '26px 0 0' }}>
        Hold it there gently.
        <span style={{ display: 'block', fontFamily: direction.fonts.text, fontWeight: 400, fontSize: 17, lineHeight: 1.45, color: railSoft, letterSpacing: 0, marginTop: 8 }}>Only as far as is comfortable. The ring fills while the camera can see your fingers.</span>
      </p>
      <div style={{ height: 6, background: track, borderRadius: 3, marginTop: 20, overflow: 'hidden' }}>
        <div style={{ width: '62%', height: '100%', background: '#ECB424' }} />
      </div>
      <div style={{ marginTop: 'auto' }}>
        <span style={{ fontSize: 13, color: railSoft }}>Index finger, estimates</span>
        {joints.map((joint) => (
          <div key={joint.clinical} style={{ display: 'flex', alignItems: 'center', gap: 14, borderTop: `1px solid ${track}`, padding: '10px 0' }}>
            <Arc value={joint.value} seen={joint.seen} colour={railInk} track={track} />
            <span style={{ flex: 1 }}>
              <span style={{ display: 'block', fontSize: 16, fontWeight: 600 }}>{joint.clinical}</span>
              <span style={{ fontSize: 13, color: railSoft }}>{joint.seen === 'direct' ? 'In view' : 'Depth-inferred'}</span>
            </span>
            <span style={{ fontFamily: num, fontSize: 30, fontWeight: 600, letterSpacing: '-0.02em' }}>{joint.value}°</span>
          </div>
        ))}
        <span style={{ fontSize: 12, color: railSoft }}>Values on this board are illustrative.</span>
      </div>
    </div>
  );

  return (
    <div style={{ ...rootStyle(direction, mode, 1280, 720), background: direction.slide === 'dark' ? (mode === 'dark' ? p.ground : '#0B1222') : p.ground }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 420px', height: 664, padding: direction.slide === 'light' ? '28px 36px 0' : 0, gap: 0 }}>
        <CameraPicture direction={direction} height={direction.slide === 'light' ? 636 : 664} poses={poses} />
        {rail}
      </div>
      <div style={{ height: 56, display: 'flex', alignItems: 'center', gap: 6, padding: '0 36px', color: dark ? '#B7C1D4' : p.soft, fontSize: 13.5 }}>
        {SECTIONS.map((section, index) => (
          <span key={section} style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span style={{ height: 3, background: index < 2 ? (dark ? 'rgba(255,255,255,.55)' : p.ink) : index === 2 ? '#ECB424' : dark ? 'rgba(255,255,255,.15)' : p.rule, borderRadius: 2 }} />
            <span style={{ fontWeight: index === 2 ? 700 : 500, color: index === 2 ? (dark ? '#FFFFFF' : p.ink) : undefined }}>{section}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

// ---------- Patient phone: Today ----------

export function PhoneToday({ direction, mode }: { direction: Direction; mode: Mode }) {
  const poses = usePoses();
  const p = paletteOf(direction, mode);
  const [r1, r2] = direction.radius;
  const num = direction.numbers === 'mono' ? direction.fonts.mono : direction.fonts.text;
  const tasks = [
    { title: 'Sensation test', line: 'About 2 minutes, with the wearable', done: true },
    { title: 'Hand exercises', line: 'Open and close, 10 times', done: false },
    { title: 'Check-in', line: 'Four quick questions', done: false },
  ];
  const navyTop = direction.hero === 'block';
  return (
    <div style={{ ...rootStyle(direction, mode, 390, 844), display: 'flex', flexDirection: 'column' }}>
      <div style={{ background: navyTop ? p.block : 'transparent', color: navyTop ? p.onBlock : p.ink, padding: '14px 24px 26px', borderRadius: navyTop ? `0 0 ${r2}px ${r2}px` : 0 }}>
        <div style={{ fontSize: 14, fontWeight: 600 }}>9:41</div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 22 }}>
          <Wordmark direction={direction} />
          <span style={{ fontSize: 13.5, color: navyTop ? p.onBlockSoft : p.soft }}>Thursday 3 December</span>
        </div>
        <Display direction={direction} size={34} style={{ marginTop: 22 }}>
          Good morning.
        </Display>
        <p style={{ margin: '8px 0 0', fontSize: 16, lineHeight: 1.45, color: navyTop ? p.onBlockSoft : p.soft }}>Two things left today. Each takes a few minutes.</p>
      </div>

      <div style={{ padding: '22px 20px 0', display: 'flex', flexDirection: 'column', gap: direction.containers === 'rules' ? 0 : 10 }}>
        {tasks.map((task, index) => {
          const lead = index === 1;
          const style: CSSProperties =
            direction.containers === 'rules'
              ? { borderTop: `1px solid ${p.rule}`, padding: '16px 4px' }
              : { background: lead && !navyTop ? p.block : p.surface, color: lead && !navyTop ? p.onBlock : p.ink, borderRadius: r2, padding: '16px 18px', border: direction.containers === 'solid' ? `1px solid ${p.rule}` : 'none', boxShadow: direction.containers === 'shadow' ? '0 1px 2px rgba(20,33,61,.06), 0 8px 20px rgba(20,33,61,.06)' : 'none' };
          const soft = lead && !navyTop && direction.containers !== 'rules' ? p.onBlockSoft : p.soft;
          return (
            <div key={task.title} style={{ ...style, display: 'flex', alignItems: 'center', gap: 14 }}>
              <span style={{ width: 44, height: 44, borderRadius: r1, background: lead ? '#ECB424' : direction.containers === 'rules' ? 'transparent' : p.surfaceAlt, display: 'grid', placeItems: 'center', flexShrink: 0, border: direction.containers === 'rules' && !lead ? `1px solid ${p.rule}` : 'none' }}>
                {index === 1 ? <BoardHand points={poses.open} style={direction.hand === 'diagram' ? 'diagram' : 'solid'} className="block size-[36px]" /> : <span style={{ fontSize: 16, fontWeight: 700, color: lead ? '#14213D' : soft }}>{task.done ? <Check size={18} weight="bold" /> : index + 1}</span>}
              </span>
              <span style={{ flex: 1 }}>
                <span style={{ display: 'block', fontSize: 17, fontWeight: 600, textDecoration: task.done ? 'line-through' : 'none', opacity: task.done ? 0.6 : 1 }}>{task.title}</span>
                <span style={{ fontSize: 14, color: soft }}>{task.done ? 'Done at 8:12' : task.line}</span>
              </span>
              <CaretRight size={18} weight="bold" color={soft} />
            </div>
          );
        })}
      </div>

      <div style={{ margin: '20px 20px 0' }}>
        <Panel direction={direction} mode={mode} pad={18}>
          <span style={{ fontSize: 13.5, color: p.soft }}>Last sensation test</span>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 4 }}>
            <span style={{ fontFamily: num, fontSize: 40, fontWeight: 600, letterSpacing: '-0.03em', lineHeight: 1 }}>4</span>
            <span style={{ fontSize: 15, color: p.soft }}>felt at level 4 of 10, yesterday</span>
          </div>
          <span style={{ display: 'block', fontSize: 12, color: p.soft, marginTop: 8 }}>Illustrative value on this board.</span>
        </Panel>
      </div>

      <div style={{ marginTop: 'auto', display: 'flex', justifyContent: 'space-around', padding: '12px 0 26px', borderTop: `1px solid ${p.rule}`, background: p.surface, fontSize: 13, fontWeight: 600, color: p.soft }}>
        {['Today', 'Test', 'Physio', 'Recovery', 'Settings'].map((tab, index) => (
          <span key={tab} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5, color: index === 0 ? p.ink : undefined }}>
            <span style={{ width: 22, height: 3, borderRadius: 2, background: index === 0 ? '#ECB424' : 'transparent' }} />
            {tab}
          </span>
        ))}
      </div>
    </div>
  );
}

export { usePoses };
