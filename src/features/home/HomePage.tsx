/**
 * /home. What Ntact's software is, how each part works and why,
 * with ways into the patient app, the clinician portal and the walkthrough.
 *
 * The look follows the 2026 redesign the user chose (after swordhealth.com): large
 * regular-weight serif statements on a soft colour wash, a floating white bar,
 * pill buttons, the product rising from the bottom of the hero, and small floating
 * cards joined by hairlines. Every value shown is illustrative and says so; the
 * people named are the prototype's fictional patients.
 */
import { ArrowRight, CaretRight, Check } from '@phosphor-icons/react';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useDemoState, useToday } from '../../app/hooks';
import { Hand3D, type PoseStep } from '../../components/hand3d';
import { BridgeMark } from '../../components/Wordmark';
import { cx } from '../../components/ui';
import { LEVEL_LABEL, RULE_LABEL, compareLevels, triageSummaries } from '../../domain/triage';
import type { TriageLevel } from '../../domain/types';

const INK = '#14213D';
const SOFT = '#5A6479';
const FAINT = '#8A93A6';
const HAIR = 'rgba(20, 33, 61, 0.1)';
/** The cool tint behind white things, so a white phone or card never sits on white. */
const TINT = 'linear-gradient(180deg, #EEF2F8 0%, #E8EDF5 100%)';

const WASH_LAYERS = [
  'radial-gradient(55% 60% at 12% 0%, #D9E3F7 0%, rgba(217, 227, 247, 0) 70%)',
  'radial-gradient(50% 55% at 92% 6%, #FAEAC4 0%, rgba(250, 234, 196, 0) 70%)',
];
const WASH_UP: CSSProperties = {
  background: [
    'radial-gradient(60% 80% at 10% 100%, #D7E2F6 0%, rgba(215, 226, 246, 0) 70%)',
    'radial-gradient(55% 75% at 92% 100%, #F9E8BF 0%, rgba(249, 232, 191, 0) 70%)',
    'linear-gradient(0deg, #EEF2F8 0%, #FFFFFF 90%)',
  ].join(', '),
};
const WASH: CSSProperties = {
  background: [...WASH_LAYERS, 'linear-gradient(180deg, #F6F8FC 0%, #FFFFFF 78%)'].join(', '),
};

const HERO_MOVES: readonly PoseStep[] = [
  { pose: 'open', hold: 1.4 },
  { pose: 'fist', hold: 1.1 },
  { pose: 'open', hold: 1.2 },
  { pose: 'hook', hold: 1.1 },
  { pose: 'open', hold: 1.2 },
  { pose: 'tabletop', hold: 1.1 },
];
const HOOK_MOVES: readonly PoseStep[] = [
  { pose: 'open', hold: 1.2 },
  { pose: 'hook', hold: 1.8 },
];

// ---------- Pieces ----------

function Pill({ to, children, tone = 'solid', className }: { to: string; children: ReactNode; tone?: 'solid' | 'line'; className?: string }) {
  return (
    <Link
      to={to}
      className={cx(
        'inline-flex h-11 items-center gap-2 rounded-full px-5 text-[14.5px] font-semibold transition-colors',
        tone === 'solid' ? 'bg-[#14213D] text-white hover:bg-[#0C1528]' : 'bg-white text-[#14213D] shadow-[inset_0_0_0_1px_rgba(20,33,61,0.22)] hover:shadow-[inset_0_0_0_1px_rgba(20,33,61,0.5)]',
        className,
      )}
    >
      {children}
    </Link>
  );
}

function More({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="group mt-6 inline-flex items-center gap-1 text-[15px] font-semibold text-[#14213D]">
      {children}
      <CaretRight size={14} weight="bold" className="transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}

/** A small floating card, optionally with a hairline reaching out of one side towards the picture. */
function Chip({ children, className, reach, style }: { children: ReactNode; className?: string; reach?: 'left' | 'right'; style?: CSSProperties }) {
  return (
    <div className={cx('absolute z-10 rounded-[14px] bg-white px-4 py-3 text-left shadow-[0_1px_2px_rgba(20,33,61,0.06),0_14px_34px_-14px_rgba(20,33,61,0.28)]', className)} style={style}>
      {children}
      {reach ? (
        <span aria-hidden="true" className={cx('absolute top-1/2 flex h-px w-16 items-center max-md:hidden', reach === 'right' ? 'left-full' : 'right-full flex-row-reverse')} style={{ background: HAIR }}>
        </span>
      ) : null}
    </div>
  );
}

function ChipLabel({ children }: { children: ReactNode }) {
  return <p className="text-[12px] font-semibold leading-4 tracking-[0.01em]" style={{ color: FAINT }}>{children}</p>;
}

function Levels({ felt, of = 10 }: { felt: number; of?: number }) {
  return (
    <span className="mt-2 flex gap-[3px]" aria-hidden="true">
      {Array.from({ length: of }, (_, index) => (
        <span key={index} className="h-1.5 w-3.5 rounded-full" style={{ background: index < felt ? INK : 'rgba(20,33,61,0.12)' }} />
      ))}
    </span>
  );
}

/** Fades and rises into place the first time it scrolls into view. */
function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver !== 'function') {
      setShown(true);
      return undefined;
    }
    const watcher = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          watcher.disconnect();
        }
      },
      { rootMargin: '0px 0px -12% 0px' },
    );
    watcher.observe(node);
    return () => watcher.disconnect();
  }, []);
  return (
    <div ref={ref} className={cx('reveal', shown && 'reveal-in', className)} style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </div>
  );
}

/** An in-page link that glides to its section instead of jumping. */
function Jump({ to, children, className }: { to: string; children: ReactNode; className?: string }) {
  return (
    <a
      href={`#${to}`}
      className={className}
      onClick={(event) => {
        const target = document.getElementById(to);
        if (!target) return;
        event.preventDefault();
        const reduced = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
        window.history.replaceState(null, '', `#${to}`);
      }}
    >
      {children}
    </a>
  );
}

function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="text-[12.5px] font-semibold uppercase tracking-[0.14em]" style={{ color: FAINT }}>
      {children}
    </p>
  );
}

/** One "how it works" row: words on one side, a composed picture on the other. */
function Feature({ id, eyebrow, title, children, link, picture, flip = false, tinted = false }: { id: string; eyebrow: string; title: ReactNode; children: ReactNode; link: ReactNode; picture: ReactNode; flip?: boolean; tinted?: boolean }) {
  return (
    <section id={id} className="scroll-mt-20" style={tinted ? { background: TINT } : undefined}>
      <div className={cx('mx-auto grid max-w-[1200px] items-center gap-x-20 gap-y-10 px-6 py-20 max-md:px-5 max-md:py-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)]', flip && 'lg:[&>*:first-child]:order-2')}>
        <Reveal>
          <Eyebrow>{eyebrow}</Eyebrow>
          <h3 className="mt-4 max-w-[17ch] font-display text-[44px] font-normal leading-[1.12] tracking-[-0.01em] text-[#14213D] max-md:text-[32px] max-md:leading-[1.15]">{title}</h3>
          <div className="mt-5 max-w-[46ch] space-y-3 text-[16.5px] leading-[27px] max-md:text-[16px] max-md:leading-[26px]" style={{ color: SOFT }}>
            {children}
          </div>
          {link}
        </Reveal>
        <Reveal delay={120}>{picture}</Reveal>
      </div>
    </section>
  );
}

function PhoneFrame({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cx('relative h-[540px] w-[264px] rounded-[42px] bg-white p-[10px] shadow-[0_0_0_1px_rgba(20,33,61,0.08),0_40px_80px_-36px_rgba(20,33,61,0.45)]', className)}>
      <div className="flex h-full flex-col overflow-hidden rounded-[33px] bg-[#F6F8FB] px-5 pb-5 pt-3">
        <div className="flex justify-between text-[11px] font-semibold text-[#14213D]" aria-hidden="true">
          <span>9:41</span>
          <span className="h-[18px] w-[72px] rounded-full bg-[#14213D]" />
          <span>100%</span>
        </div>
        {children}
      </div>
    </div>
  );
}

// ---------- Sections ----------

/**
 * Whether the bar should step out of the way: hidden while the reader scrolls down
 * through the page, back as soon as they scroll up, and always shown near the top.
 */
function useBarHidden() {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    let down = 0;
    let up = 0;
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      const delta = y - last;
      last = y;
      if (y < 120) {
        down = 0;
        setHidden(false);
      } else if (delta > 0) {
        down += delta;
        up = 0;
        if (down > 16) setHidden(true);
      } else if (delta < 0) {
        up -= delta;
        down = 0;
        if (up > 16) setHidden(false);
      }
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);
  return hidden;
}

function Bar() {
  const hidden = useBarHidden();
  return (
    // Tabbing into the bar brings it back even while it is out of the way.
    <div
      className={cx(
        'fixed inset-x-0 top-4 z-40 px-6 transition-transform max-md:top-3 max-md:px-3 duration-300 ease-out focus-within:translate-y-0 motion-reduce:transition-none',
        hidden && '-translate-y-[calc(100%+24px)]',
      )}
      data-hidden={hidden || undefined}
    >
      <nav
        className="mx-auto flex h-14 max-w-[1200px] items-center justify-between rounded-[14px] bg-white pl-5 pr-2 shadow-[0_1px_2px_rgba(20,33,61,0.06),0_10px_30px_-16px_rgba(20,33,61,0.3)]"
        aria-label="Ntact"
      >
        <Jump to="top" className="flex items-center gap-2 text-[17px] font-bold tracking-[-0.02em] text-[#14213D]">
          <BridgeMark />
          Ntact
        </Jump>
        <div className="hidden items-center gap-7 text-[14px] font-semibold text-[#14213D] md:flex">
          <Jump to="how" className="hover:opacity-70">How it works</Jump>
          <Jump to="test" className="hover:opacity-70">Sensation test</Jump>
          <Jump to="movement" className="hover:opacity-70">Movement</Jump>
          <Jump to="clinicians" className="hover:opacity-70">Clinicians</Jump>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/present" className="hidden px-3 text-[14px] font-semibold text-[#14213D] hover:opacity-70 sm:block">
            Walkthrough
          </Link>
          <Pill to="/patient" className="!h-10 !px-4 !text-[14px]">Open the app</Pill>
        </div>
      </nav>
    </div>
  );
}

function Hero() {
  return (
    <header id="top" className="relative overflow-hidden" style={WASH}>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[500px] size-[760px] -translate-x-1/2 rounded-full max-md:top-[640px] max-md:size-[520px]"
        style={{ background: 'radial-gradient(circle at 50% 18%, #DCE5F3 0%, #C9D5E9 55%, #B9C8E1 100%)', boxShadow: '0 0 0 60px rgba(201,213,233,0.28), 0 0 0 140px rgba(201,213,233,0.14)' }}
      />
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-[400px] size-[1060px] -translate-x-1/2 rounded-full border max-md:top-[560px] max-md:size-[720px]" style={{ borderColor: 'rgba(20,33,61,0.07)' }} />
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-[260px] size-[1480px] -translate-x-1/2 rounded-full border max-md:top-[470px] max-md:size-[940px]" style={{ borderColor: 'rgba(20,33,61,0.05)' }} />

      <div className="relative mx-auto max-w-[1200px] px-6 pt-[122px] text-center max-md:px-5 max-md:pt-[100px]">
        <h1 className="hero-in font-display text-[70px] font-normal leading-[1.06] tracking-[-0.015em] text-[#14213D] max-md:text-[42px] max-md:leading-[1.1]">
          Recovery after a fingertip{' '}
          <br className="max-md:hidden" />
          nerve injury, followed at home.
        </h1>
        <p className="hero-in mx-auto mt-6 max-w-[60ch] text-[17px] leading-[28px] [animation-delay:80ms] max-md:mt-5 max-md:text-[16px] max-md:leading-[26px]" style={{ color: SOFT }}>
          A fingertip wearable and an app: a short sensation test, hand movements guided by the camera and quick check-ins, all reviewed
          by the clinician looking after you.
        </p>
        <div className="hero-in mt-8 flex flex-wrap justify-center gap-3 [animation-delay:160ms]">
          <Pill to="/patient">Open the patient app</Pill>
          <Pill to="/clinician" tone="line">Open the clinician portal</Pill>
        </div>
      </div>

      <div className="relative mx-auto mt-2 h-[600px] max-w-[1200px] px-6 max-md:h-[440px] max-md:px-4">
        <Hand3D
          className="mx-auto h-full w-full max-w-[720px]"
          sequence={HERO_MOVES}
          frame="arm"
          sway
          follow
          label="A hand opening, closing into a fist, opening, bending into a hook and a tabletop, the index finger in gold"
        />
        <Chip className="left-[4%] top-[96px] hidden w-[218px] lg:block" reach="right">
          <ChipLabel>Sensation test</ChipLabel>
          <p className="mt-0.5 text-[15px] font-semibold text-[#14213D]">Felt at level 4 of 10</p>
          <Levels felt={4} />
        </Chip>
        <Chip className="right-[5%] top-[60px] hidden w-[196px] lg:block" reach="left">
          <ChipLabel>Index finger, middle joint</ChipLabel>
          <p className="nums mt-0.5 font-display text-[34px] leading-[40px] text-[#14213D]">88°</p>
          <p className="text-[12px]" style={{ color: FAINT }}>Camera estimate</p>
        </Chip>
        <Chip className="right-[9%] top-[250px] hidden w-[214px] lg:block" reach="left">
          <div className="flex items-center gap-3">
            <Check size={18} weight="bold" color="#14213D" className="shrink-0" aria-hidden="true" />
            <span>
              <ChipLabel>Check-in</ChipLabel>
              <span className="block text-[14px] font-semibold leading-5 text-[#14213D]">No new skin problems</span>
            </span>
          </div>
        </Chip>
      </div>
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[110px]" style={{ background: 'linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.85) 60%, #FFFFFF 100%)' }} />
      <p className="absolute bottom-5 right-6 text-[12.5px] lg:right-[max(24px,calc((100vw-1200px)/2+24px))]" style={{ color: FAINT }}>
        Values on this page are illustrative.
      </p>
    </header>
  );
}

function HowIntro() {
  return (
    <section id="how" className="scroll-mt-28 px-6 pb-4 pt-28 text-center max-md:px-5 max-md:pt-16">
      <Reveal>
        <p className="text-[12px] font-semibold uppercase tracking-[0.14em]" style={{ color: FAINT }}>How it works</p>
        <h2 className="mx-auto mt-4 font-display text-[56px] font-normal leading-[1.08] tracking-[-0.015em] text-[#14213D] max-md:text-[34px] max-md:leading-[1.12]">
          Three things at home.{' '}
          <br className="max-md:hidden" />
          One view for the clinician.
        </h2>
        <p className="mx-auto mt-5 max-w-[56ch] text-[17px] leading-[28px] max-md:text-[16px] max-md:leading-[26px]" style={{ color: SOFT }}>
          The wearable measures touch. The camera measures movement. A few questions cover the rest. Each part does one job, so each
          result means one thing.
        </p>
      </Reveal>
    </section>
  );
}

function AssistPicture() {
  return (
    <div className="relative mx-auto h-[540px] max-w-[540px] max-md:h-auto">
      <div className="absolute inset-y-0 left-[8%] right-[14%] overflow-hidden rounded-[28px] max-md:relative max-md:inset-auto max-md:h-[400px]" style={{ background: 'linear-gradient(180deg, #1C2C52 0%, #0E1A33 100%)' }}>
        <Hand3D className="absolute inset-0" pose="open" yaw={-14} sway label="An open hand, the index finger in gold" />
      </div>
      <Chip className="bottom-[64px] left-0 w-[236px] max-md:relative max-md:bottom-auto max-md:left-auto max-md:mx-4 max-md:-mt-16 max-md:w-auto">
        <ChipLabel>Touch Assist</ChipLabel>
        <p className="mt-0.5 text-[15px] font-semibold leading-[21px] text-[#14213D]">Pressure at the index fingertip, felt at the wrist</p>
        <span className="mt-2 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12px] font-semibold text-[#14213D]" style={{ background: '#FCF1D2' }}>
On
        </span>
      </Chip>
    </div>
  );
}

function TestPicture() {
  return (
    <div className="relative mx-auto h-[560px] max-w-[540px] max-md:h-[620px]">
      <PhoneFrame className="absolute left-[18%] top-0 max-md:left-1/2 max-md:-translate-x-1/2">
        <p className="mt-6 text-[12px] font-semibold" style={{ color: FAINT }}>Sensation test</p>
        <p className="mt-1 font-display text-[25px] leading-[31px] text-[#14213D]">Tap the moment you feel a buzz.</p>
        <p className="mt-3 text-[13px] leading-5" style={{ color: SOFT }}>Rest the tip of your index finger on the round disc.</p>
        <div className="mt-auto grid place-items-center pb-6">
          <span className="grid size-[148px] place-items-center rounded-full bg-[#14213D] text-[17px] font-semibold text-white shadow-[0_0_0_12px_rgba(20,33,61,0.06),0_0_0_26px_rgba(20,33,61,0.035)]">
            I Feel It
          </span>
        </div>
        <p className="text-center text-[11.5px]" style={{ color: FAINT }}>The level is never shown here.</p>
      </PhoneFrame>
      <Chip className="right-0 top-[262px] w-[220px] max-md:right-auto max-md:left-1/2 max-md:top-auto max-md:bottom-0 max-md:w-[248px] max-md:-translate-x-1/2" reach="left">
        <ChipLabel>Recorded for the clinician</ChipLabel>
        <p className="mt-0.5 text-[15px] font-semibold text-[#14213D]">Felt at level 4 of 10</p>
        <Levels felt={4} />
        <p className="mt-2 text-[12px]" style={{ color: FAINT }}>Yesterday: level 5</p>
      </Chip>
    </div>
  );
}

function MovementPicture() {
  const rows: [string, number][] = [
    ['Knuckle (MCP)', 2],
    ['Middle joint (PIP)', 94],
    ['End joint (DIP)', 63],
  ];
  return (
    <div className="relative mx-auto h-[540px] max-w-[540px] max-md:h-auto">
      <div className="absolute inset-y-0 left-[14%] right-[8%] overflow-hidden rounded-[28px] max-md:relative max-md:inset-auto max-md:h-[400px]" style={{ background: 'linear-gradient(180deg, #EEF2F8 0%, #D5DDEA 100%)', boxShadow: `inset 0 0 0 1px ${HAIR}` }}>
        <Hand3D className="absolute inset-0" sequence={HOOK_MOVES} label="A hand bending into a hook and opening again, the index finger in gold" />
      </div>
      <Chip className="left-0 top-[70px] w-[232px] max-md:relative max-md:left-auto max-md:top-auto max-md:mx-4 max-md:-mt-16 max-md:w-auto">
        <ChipLabel>Hook fist, index finger</ChipLabel>
        <dl className="mt-2 space-y-1.5">
          {rows.map(([joint, degrees]) => (
            <div key={joint} className="flex items-baseline justify-between gap-3 text-[13.5px]">
              <dt style={{ color: SOFT }}>{joint}</dt>
              <dd className="nums font-semibold text-[#14213D]">{degrees}°</dd>
            </div>
          ))}
        </dl>
        <p className="mt-2 text-[12px]" style={{ color: FAINT }}>Camera estimates, to the nearest degree</p>
      </Chip>
      <Chip className="bottom-[56px] left-[6%] w-[250px] max-md:relative max-md:bottom-auto max-md:left-auto max-md:mx-4 max-md:mt-3 max-md:w-auto">
        <ChipLabel>Coaching</ChipLabel>
        <p className="mt-0.5 text-[14.5px] font-semibold leading-5 text-[#14213D]">“Bend the top two joints, as far as is comfortable.”</p>
      </Chip>
    </div>
  );
}

const LEVEL_TONE: Record<TriageLevel, CSSProperties> = {
  RED: { background: '#F8E3E1', color: '#8E2F2A' },
  AMBER: { background: '#FCF1D2', color: '#7A5A10' },
  GREEN: { background: '#E2F1E7', color: '#1F6B3E' },
};

/** The worklist as the portal orders it, from the prototype's fictional patients. */
function useWorklist() {
  const state = useDemoState();
  const today = useToday();
  const summaries = triageSummaries(state, today);
  return state.patients
    .map((patient) => {
      const summary = summaries.get(patient.id);
      const level = summary?.level ?? 'GREEN';
      const first = summary?.pending[0];
      const more = (summary?.pending.length ?? 0) - 1;
      const reason = first ? `${RULE_LABEL[first.ruleId]}${more > 0 ? `, and ${more} more` : ''}` : 'Nothing waiting for review';
      return { id: patient.id, name: patient.name, level, reason };
    })
    .sort((a, b) => compareLevels(a.level, b.level))
    .slice(0, 4);
}

function ClinicianPicture() {
  const rows = useWorklist();
  return (
    <div className="relative mx-auto max-w-[600px] pb-8">
      <div className="overflow-hidden rounded-[18px] bg-white shadow-[0_0_0_1px_rgba(20,33,61,0.08),0_40px_80px_-40px_rgba(20,33,61,0.45)]">
        <div className="flex items-center gap-1.5 border-b px-4 py-3" style={{ borderColor: HAIR }} aria-hidden="true">
          <span className="size-2.5 rounded-full bg-[#14213D]/15" />
          <span className="size-2.5 rounded-full bg-[#14213D]/15" />
          <span className="size-2.5 rounded-full bg-[#14213D]/15" />
          <span className="ml-3 h-5 flex-1 rounded-full bg-[#F1F4F8]" />
        </div>
        <div className="px-6 pb-[68px] pt-5">
          <p className="text-[12px] font-semibold" style={{ color: FAINT }}>Worklist</p>
          <p className="mt-0.5 font-display text-[24px] text-[#14213D]">Ordered by what needs review</p>
          <ul className="mt-4 divide-y" style={{ borderColor: HAIR }}>
            {rows.map((row) => (
              <li key={row.id} className="flex items-center justify-between gap-4 py-3" style={{ borderColor: HAIR }}>
                <span>
                  <span className="block text-[14.5px] font-semibold text-[#14213D]">{row.name}</span>
                  <span className="block text-[13px]" style={{ color: SOFT }}>{row.reason}</span>
                </span>
                <span className="shrink-0 rounded-full px-2.5 py-1 text-[12px] font-semibold" style={LEVEL_TONE[row.level]}>
                  {LEVEL_LABEL[row.level]}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <Chip className="-right-4 bottom-0 w-[230px] max-md:right-3">
        <ChipLabel>Why it is flagged</ChipLabel>
        <p className="mt-0.5 text-[14px] font-semibold leading-5 text-[#14213D]">Each rule is written in plain words, and the team can change it.</p>
      </Chip>
    </div>
  );
}

function Principles() {
  const notes: [string, string][] = [
    ['Estimates, said plainly', 'Camera angles are estimates, rounded to the nearest degree, with a note on how clearly the hand was seen.'],
    ['Touch and movement kept apart', 'The wearable measures sensation and the camera measures movement. One never stands in for the other.'],
    ['A research prototype', 'Everything here uses fictional patients. There is no server and no real patient data, and nothing here is a diagnosis.'],
  ];
  return (
    <section className="px-6 py-28 text-white max-md:px-5 max-md:py-20" style={{ background: 'linear-gradient(180deg, #14213D 0%, #101B33 100%)' }}>
      <Reveal className="mx-auto max-w-[1200px]">
        <h2 className="mx-auto max-w-[22ch] text-center font-display text-[48px] font-normal leading-[1.12] tracking-[-0.01em] text-white max-md:text-[32px] max-md:leading-[1.15]">
          Built to support clinical judgement, not to replace it.
        </h2>
        <div className="mt-14 grid gap-y-8 max-md:mt-10 md:grid-cols-3 md:divide-x" style={{ borderColor: 'rgba(255,255,255,0.12)' }}>
          {notes.map(([title, text]) => (
            <div key={title} className="px-8 first:pl-0 last:pr-0 max-md:px-0 md:text-left" style={{ borderColor: 'rgba(255,255,255,0.12)' }}>
              <p className="flex items-center gap-2 text-[16px] font-semibold text-white">
                {title}
              </p>
              <p className="mt-2 text-[15px] leading-[25px] text-[#B9C3DA]">{text}</p>
            </div>
          ))}
        </div>
      </Reveal>
    </section>
  );
}

function WaysIn() {
  return (
    <section className="relative overflow-hidden px-6 pb-24 pt-28 text-center max-md:px-5 max-md:pb-20 max-md:pt-20" style={WASH_UP}>
      <Reveal>
        <h2 className="font-display text-[60px] font-normal leading-[1.08] tracking-[-0.015em] text-[#14213D] max-md:text-[40px]">See it for yourself.</h2>
        <p className="mx-auto mt-4 max-w-[52ch] text-[17px] leading-[28px]" style={{ color: SOFT }}>
          Open the patient app as a fictional patient, or the clinician portal with the whole fictional caseload.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Pill to="/patient">
            Open the patient app <ArrowRight size={16} weight="bold" />
          </Pill>
          <Pill to="/clinician" tone="line">Open the clinician portal</Pill>
        </div>
        <p className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2 text-[14px] font-semibold text-[#14213D]">
          <Link to="/present" className="underline decoration-[#ECB424] decoration-2 underline-offset-4">Five-minute walkthrough</Link>
        </p>
      </Reveal>
    </section>
  );
}

export function HomePage() {
  useEffect(() => {
    document.title = 'Ntact';
  }, []);
  return (
    <div className="min-h-dvh bg-white font-body text-[#14213D] antialiased">
      <Bar />
      <Hero />
      <main>
        <HowIntro />
        <Feature
          id="assist"
          eyebrow="Touch Assist"
          title="Pressure at a numb fingertip, felt at the wrist."
          link={<More to="/patient/assist">Open Touch Assist</More>}
          picture={<AssistPicture />}
        >
          <p>A sleeve on the finger senses pressure at the fingertip. A band at the wrist turns it into a vibration whose rhythm follows the pressure, so you can tell when, and how firmly, you are touching something.</p>
          <p>The signal goes to the wrist because feeling there is usually unaffected by a fingertip nerve injury.</p>
        </Feature>
        <Feature
          id="test"
          eyebrow="Sensation test"
          title="A short daily test, with nothing to guess."
          link={<More to="/patient/test">Open the test</More>}
          picture={<TestPicture />}
          flip
          tinted
        >
          <p>Your fingertip rests on a small disc. After a moment of quiet it buzzes, very gently at first and a little stronger every few seconds, and you tap I Feel It as soon as you feel it.</p>
          <p>The screen never shows the level, so what you see cannot lead the answer. The level you felt goes to your clinician, day by day.</p>
        </Feature>
        <Feature
          id="movement"
          eyebrow="Movement"
          title="The camera follows the fingers."
          link={<More to="/patient/movement">Open movement</More>}
          picture={<MovementPicture />}
        >
          <p>Hold your hand up to the laptop or phone camera. Ntact estimates the angle at each joint of the finger, and talks you through each position calmly.</p>
          <p>It asks for each movement only as far as is comfortable, and only records a try when the hand was seen clearly.</p>
        </Feature>
        <Feature
          id="clinicians"
          eyebrow="For clinicians"
          title="What needs attention comes first."
          link={<More to="/clinician">Open the clinician portal</More>}
          picture={<ClinicianPicture />}
          flip
          tinted
        >
          <p>A worklist ordered by review status. Each record shows why it is flagged, with the test results, the movement estimates and the check-ins behind it.</p>
          <p>The rules that raise a flag are provisional, and set by the clinical team.</p>
          <p>
            Or no log-in at all: a progress report at an interval you agree, and a message between reports only when intervention
            may be needed. We are offering both, and want to hear which you would use.{' '}
            <Link to="/clinician/reports" className="font-semibold text-[#14213D] underline decoration-[#ECB424] decoration-2 underline-offset-4">See a sample report</Link>
          </p>
        </Feature>
        <Principles />
        <WaysIn />
      </main>
      <footer className="border-t px-6 py-8" style={{ borderColor: HAIR }}>
        <div className="mx-auto flex max-w-[1200px] items-center justify-between text-[13px]">
          <span className="flex items-center gap-2 font-semibold text-[#14213D]">
            <BridgeMark className="!h-4 !w-6" /> Ntact research prototype
          </span>
          {/* For whoever is running the prototype; deliberately quiet. */}
          <Link to="/dev" className="hover:underline" style={{ color: FAINT }}>Dev</Link>
        </div>
      </footer>
    </div>
  );
}
