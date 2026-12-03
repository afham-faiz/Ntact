/**
 * /lab/design: a board of design directions to choose from. Development only.
 *
 * Each direction is drawn on the same three screens, in light and dark. Click a
 * screen to see it at full size. `?d=<id>&s=front|slide|phone&mode=light|dark`
 * shows one screen alone at full size.
 *
 * Fonts not bundled with the app are loaded from Google Fonts for this board only;
 * the chosen pairing would be self-hosted like Manrope is today.
 */
import '@fontsource-variable/source-serif-4';
import '@fontsource-variable/source-sans-3';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { postureOf, yawForView } from '../../tracking/handModel';
import { posePoints } from '../../features/movement/HandFigure';
import { BoardHand } from './BoardHand';
import { DIRECTIONS, HAND_STYLES, type Direction } from './directions';
import { FrontDoor, PhoneToday, PresentSlide, type Mode } from './Mocks';

type Screen = 'front' | 'slide' | 'phone';
const SIZES: Record<Screen, [number, number]> = { front: [1280, 800], slide: [1280, 720], phone: [390, 844] };
const LABEL: Record<Screen, string> = { front: '/demo front door', slide: '/present, live camera', phone: 'Patient app, Today' };

function useBoardFonts() {
  useEffect(() => {
    const families = DIRECTIONS.flatMap((direction) => direction.google);
    const unique = [...new Set(families)];
    if (unique.length === 0) return undefined;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = `https://fonts.googleapis.com/css2?${unique.map((family) => `family=${family}`).join('&')}&display=swap`;
    document.head.appendChild(link);
    return () => link.remove();
  }, []);
}

function render(screen: Screen, direction: Direction, mode: Mode): ReactNode {
  if (screen === 'front') return <FrontDoor direction={direction} mode={mode} />;
  if (screen === 'slide') return <PresentSlide direction={direction} mode={mode} />;
  return <PhoneToday direction={direction} mode={mode} />;
}

function Scaled({ screen, direction, mode, scale, onOpen }: { screen: Screen; direction: Direction; mode: Mode; scale: number; onOpen(): void }) {
  const [width, height] = SIZES[screen];
  return (
    <figure className="m-0">
      <button
        type="button"
        onClick={onOpen}
        className="block overflow-hidden rounded-[6px] text-left shadow-[0_0_0_1px_rgba(20,33,61,0.14)] transition-shadow hover:shadow-[0_0_0_2px_#14213D]"
        style={{ width: width * scale, height: height * scale }}
        aria-label={`Open ${LABEL[screen]} in ${direction.name} at full size`}
      >
        <div style={{ width, height, transform: `scale(${scale})`, transformOrigin: 'top left', pointerEvents: 'none' }}>{render(screen, direction, mode)}</div>
      </button>
      <figcaption className="mt-1.5 text-[12px] text-[#4A5670]">{LABEL[screen]}</figcaption>
    </figure>
  );
}

function HandsSection({ mode }: { mode: Mode }) {
  const poses = useMemo(
    () => [
      { name: 'Open', points: posePoints(postureOf('open', 'right'), { yaw: 0, pitch: 0 }) },
      { name: 'Fist', points: posePoints(postureOf('fist', 'right'), { yaw: 0, pitch: 0 }) },
      { name: 'Hook', points: posePoints(postureOf('hook', 'right'), { yaw: 0, pitch: 0 }) },
      { name: 'Side-on, tabletop', points: posePoints(postureOf('tabletop', 'right'), { yaw: yawForView('ulnar', 'right') * 0.94, pitch: 0 }) },
    ],
    [],
  );
  const dark = mode === 'dark';
  return (
    <section id="hands" className="mt-16 scroll-mt-6">
      <h2 className="text-[26px] font-bold tracking-[-0.02em]">The hand</h2>
      <p className="mt-1 max-w-[80ch] text-[15px] leading-6 text-[#4A5670]">
        Any of these can go with any direction. All four are drawn from the same landmarks as the tracked hand, so they bend where your
        hand bends. The gold digit is the one being assessed. A fifth option, a realistic animated hand made with an image-generation
        tool such as Higgsfield, would look most like a real hand but could not follow the tracking; it would be for the instruction
        animations only, with one of these on the live screen.
      </p>
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        {HAND_STYLES.map((style) => (
          <div key={style.id} className="rounded-[10px] border border-[rgba(20,33,61,0.13)] p-4" style={{ background: dark ? '#0A1120' : '#FFFFFF', color: dark ? '#EEF1F6' : '#14213D' }}>
            <h3 className="text-[17px] font-bold">{style.name}</h3>
            <p className="mt-0.5 text-[13.5px] leading-5 opacity-75">{style.note}</p>
            <div className="mt-3 grid grid-cols-4 gap-2">
              {poses.map((pose) => (
                <div key={pose.name}>
                  <BoardHand points={pose.points} style={style.id} dark={dark} />
                  <p className="text-center text-[12px] opacity-70">{pose.name}</p>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function DesignBoard() {
  useBoardFonts();
  const params = new URLSearchParams(window.location.search);
  const [mode, setMode] = useState<Mode>(params.get('mode') === 'dark' ? 'dark' : 'light');
  const [open, setOpen] = useState<{ screen: Screen; direction: Direction } | null>(null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // One screen alone, at full size, for screenshots.
  const single = DIRECTIONS.find((direction) => direction.id === params.get('d'));
  const singleScreen = params.get('s') as Screen | null;
  if (single && singleScreen && SIZES[singleScreen]) return <div className="inline-block">{render(singleScreen, single, mode)}</div>;

  return (
    <div className="min-h-dvh px-8 pb-24 pt-8" style={{ background: mode === 'dark' ? '#060B16' : '#E4E8EE', color: mode === 'dark' ? '#EEF1F6' : '#14213D' }}>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[30px] font-bold tracking-[-0.03em]">Ntact design directions</h1>
          <p className="mt-1 max-w-[90ch] text-[15px] leading-6 opacity-80">
            Seven directions on the same three screens, all in navy, gold and white, all following the rules in docs/DESIGN_RESEARCH.md: no frosted
            glass on still surfaces, no coloured light behind everything, gold for one thing per screen. Click any screen to see it at full size.
            Mix and match is fine: say which direction, which hand, and anything to take from another.
          </p>
        </div>
        <div className="flex items-center gap-2 text-[14px] font-semibold">
          {(['light', 'dark'] as Mode[]).map((option) => (
            <button key={option} type="button" onClick={() => setMode(option)} className="min-h-10 rounded-[6px] px-4 capitalize" style={{ background: mode === option ? '#14213D' : 'transparent', color: mode === option ? '#FFFFFF' : 'inherit', boxShadow: '0 0 0 1px rgba(127,140,160,.5)' }}>
              {option}
            </button>
          ))}
        </div>
      </header>
      <nav className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-[14px] font-semibold">
        {DIRECTIONS.map((direction) => (
          <a key={direction.id} href={`#${direction.id}`} className="underline decoration-[#ECB424] decoration-2 underline-offset-4">
            {direction.name}
          </a>
        ))}
        <a href="#hands" className="underline decoration-[#ECB424] decoration-2 underline-offset-4">
          The hand
        </a>
      </nav>

      {DIRECTIONS.map((direction) => (
        <section key={direction.id} id={direction.id} className="mt-14 scroll-mt-6">
          <div className="grid gap-x-10 gap-y-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div>
              <h2 className="text-[26px] font-bold tracking-[-0.02em]">{direction.name}</h2>
              <p className="mt-1 text-[16px] leading-6">{direction.idea}</p>
            </div>
            <dl className="grid grid-cols-[max-content_minmax(0,1fr)] gap-x-4 gap-y-1 text-[13.5px] leading-5 opacity-85">
              <dt className="font-bold">Type</dt>
              <dd>
                {direction.fonts.label} <span className="opacity-70">({direction.fonts.licence})</span>
              </dd>
              <dt className="font-bold">Why</dt>
              <dd>{direction.why}</dd>
              <dt className="font-bold">Risk</dt>
              <dd>{direction.risk}</dd>
            </dl>
          </div>
          <div className="mt-4 flex flex-wrap items-start gap-5">
            <Scaled screen="front" direction={direction} mode={mode} scale={0.5} onOpen={() => setOpen({ screen: 'front', direction })} />
            <Scaled screen="phone" direction={direction} mode={mode} scale={0.475} onOpen={() => setOpen({ screen: 'phone', direction })} />
            <Scaled screen="slide" direction={direction} mode={mode} scale={0.5} onOpen={() => setOpen({ screen: 'slide', direction })} />
          </div>
        </section>
      ))}

      <HandsSection mode={mode} />

      {open ? (
        <div className="fixed inset-0 z-50 overflow-auto bg-[rgba(6,11,22,0.86)] p-6" onClick={() => setOpen(null)} role="dialog" aria-label={`${LABEL[open.screen]}, ${open.direction.name}`}>
          <p className="mb-3 text-[14px] font-semibold text-white">
            {open.direction.name}, {LABEL[open.screen]}, {mode}. Click anywhere or press Escape to close.
          </p>
          <div className="inline-block shadow-2xl" onClick={(event) => event.stopPropagation()}>
            {render(open.screen, open.direction, mode)}
          </div>
        </div>
      ) : null}
    </div>
  );
}
