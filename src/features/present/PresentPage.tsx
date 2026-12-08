/**
 * /present: the five-minute walkthrough, one screen per part, in the look of the
 * home page (large serif statements on a soft wash, a floating white bar, pill
 * buttons, the porcelain hand).
 *
 *   1  Ntact       what the software is, in one statement
 *   2  The app     the real patient app in a phone, and how the sensation test runs with the wearable
 *   3  Movement    live tracking, or one assessment that starts straight away
 *   4  Results     what was just captured, and how to read it
 *   5  Clinician   the real clinician portal
 *
 * Keys: 1 to 5 jump to a part; the arrows and Page Up / Page Down (what a
 * presenter's clicker sends) step through them; F is full screen; B swaps the
 * camera for the labelled synthetic replay; R resets what was captured here.
 *
 * Nothing on screen is for the presenter only: no notes, no checklist (that is on
 * /dev). Sections 2 and 5 are the real app and portal, not copies, and
 * section 3 runs the same tracker and engine as the patient app. When the camera
 * cannot be used, the backup is a synthetic sequence, labelled as synthetic on
 * screen and in what it saves.
 */
import { ArrowCounterClockwise, ArrowLeft, ArrowRight, ArrowSquareOut, ArrowsOut, Check } from '@phosphor-icons/react';
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { DEFINITIONS } from '../../assessment/definitions';
import { previousOf, sessionsOf } from '../../assessment/session';
import type { AssessmentId, AssessmentSession } from '../../assessment/types';
import { useActivePatient, useDemoState } from '../../app/hooks';
import { Hand3D, type PoseStep } from '../../components/hand3d';
import { BridgeMark } from '../../components/Wordmark';
import { cx } from '../../components/ui';
import { demoStore } from '../../demo/store';
import { AssessmentFlow } from '../movement/AssessmentFlow';
import { Runner } from '../movement/Runner';
import { SessionReport } from '../movement/SessionReport';
import { syntheticFreeTracking } from '../movement/syntheticDemo';
import { GRADE_WORD } from '../movement/words';

const INK = '#14213D';
const SOFT = '#5A6479';
const FAINT = '#8A93A6';
const GOLD = '#ECB424';
const HAIR = 'rgba(20, 33, 61, 0.1)';
const BASE = import.meta.env.BASE_URL;

/** The home page's wash, over a ground cool enough for white cards to stand on. */
const GROUND: CSSProperties = {
  background: [
    'radial-gradient(55% 60% at 12% 0%, #D9E3F7 0%, rgba(217, 227, 247, 0) 70%)',
    'radial-gradient(50% 55% at 92% 6%, #FAEAC4 0%, rgba(250, 234, 196, 0) 70%)',
    'linear-gradient(180deg, #F6F8FC 0%, #EDF1F7 100%)',
  ].join(', '),
};

const SECTIONS = [
  { key: 'ntact', title: 'Ntact' },
  { key: 'app', title: 'The app' },
  { key: 'movement', title: 'Movement' },
  { key: 'results', title: 'Results' },
  { key: 'clinician', title: 'Clinician' },
] as const;

const HERO_MOVES: readonly PoseStep[] = [
  { pose: 'open', hold: 1.4 },
  { pose: 'fist', hold: 1.1 },
  { pose: 'open', hold: 1.2 },
  { pose: 'hook', hold: 1.1 },
  { pose: 'open', hold: 1.2 },
  { pose: 'tabletop', hold: 1.1 },
];

// ---------- Pieces ----------

function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="text-[12.5px] font-semibold uppercase tracking-[0.14em]" style={{ color: FAINT }}>
      {children}
    </p>
  );
}

function Title({ children, as: Tag = 'h2', className, size }: { children: ReactNode; as?: 'h1' | 'h2'; className?: string; size?: string }) {
  return <Tag className={cx('font-display font-normal leading-[1.1] tracking-[-0.012em]', className)} style={{ color: INK, fontSize: size }}>{children}</Tag>;
}

const pill = 'inline-flex h-10 items-center gap-2 rounded-full px-4 text-[14px] font-semibold transition-colors';

/** Which of `pages` a framed page is showing: the longest whose path it is on. */
function pageOf(pages: readonly { id: string }[], path: string): string | null {
  const bare = (id: string) => id.split('?')[0].replace(/\/$/, '');
  const here = bare(path);
  const matches = pages.filter((page) => here === bare(page.id) || here.startsWith(`${bare(page.id)}/`));
  return matches.sort((a, b) => bare(b.id).length - bare(a.id).length)[0]?.id ?? null;
}

/** A row of pills, one of them chosen. */
function Choices<T extends string>({ label, options, value, onChange }: { label: string; options: readonly { id: T; title: string }[]; value: T | null; onChange(id: T): void }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1 rounded-full max-md:flex-nowrap max-md:overflow-x-auto max-md:[scrollbar-width:none] bg-white p-1 shadow-[0_1px_2px_rgba(20,33,61,0.06),0_10px_30px_-18px_rgba(20,33,61,0.3)]">
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          role="radio"
          aria-checked={value === option.id}
          onClick={() => onChange(option.id)}
          className={cx('h-9 rounded-full px-4 text-[14px] font-semibold transition-colors max-md:shrink-0 max-md:whitespace-nowrap max-md:px-3.5', value === option.id ? 'bg-[#14213D] text-white' : 'text-[#14213D] hover:bg-[#F1F4F8]')}
        >
          {option.title}
        </button>
      ))}
    </div>
  );
}

/**
 * A page of the app itself, framed. Same origin, so it shares the prototype's
 * store and stays in step with what is captured here. Moving between its pages
 * goes through its own router, so it changes screen as the app does, without a reload.
 */
function useFramedApp(initial: string) {
  const ref = useRef<HTMLIFrameElement>(null);
  const [src] = useState(initial);
  const [path, setPath] = useState(initial);
  const go = useCallback((to: string) => {
    const win = ref.current?.contentWindow;
    try {
      if (!win) throw new Error('not loaded');
      win.history.pushState({}, '', to);
      win.dispatchEvent(new PopStateEvent('popstate'));
    } catch {
      if (ref.current) ref.current.src = to;
    }
    setPath(to);
  }, []);
  // The person presenting may tap around inside it; the pills follow.
  useEffect(() => {
    const timer = window.setInterval(() => {
      try {
        const location = ref.current?.contentWindow?.location;
        if (location && location.pathname !== 'blank') setPath(location.pathname + location.search);
      } catch {
        /* Not readable yet. */
      }
    }, 600);
    return () => window.clearInterval(timer);
  }, []);
  return { ref, src, path, go };
}

/**
 * Gets a framed page ready each time it loads: its scroll bars hidden (the app) or
 * thinned (the portal), as they would be on a phone, and the keys a presenter's
 * clicker sends passed up so they still step the walkthrough.
 */
function prepareFrame(frame: HTMLIFrameElement | null, scrollbars: 'hidden' | 'thin') {
  const doc = frame?.contentDocument;
  if (!doc) return;
  const style = doc.createElement('style');
  style.textContent =
    scrollbars === 'hidden'
      ? '*{scrollbar-width:none}*::-webkit-scrollbar{display:none}'
      : '*{scrollbar-width:thin;scrollbar-color:rgba(20,33,61,0.18) transparent}';
  doc.head.appendChild(style);
  doc.addEventListener('keydown', (event) => {
    if (event.key === 'PageDown' || event.key === 'PageUp') {
      event.preventDefault();
      window.dispatchEvent(new KeyboardEvent('keydown', { key: event.key }));
    }
  });
}

// ---------- 1  Ntact ----------

const PARTS: [string, string][] = [
  ['Touch Assist', 'Pressure at the fingertip, felt as vibration at the wrist.'],
  ['Sensation test', 'A gentle buzz that grows until it is felt. The level goes to the clinician.'],
  ['Movement', 'The camera estimates how far each finger joint bends, and coaches each position.'],
  ['One view for the clinician', 'A worklist ordered by what needs review, with the reasons in plain words.'],
];

/** Sizes that shrink with the height of the screen as well as its width, so the first part always fits. */
const FIT = {
  title: 'clamp(36px, min(4.2vw, 7vh), 62px)',
  lead: 'clamp(15px, min(1.2vw, 2.2vh), 17.5px)',
} as const;

function IntroSection() {
  return (
    <div className="mx-auto grid h-full max-w-[1320px] grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] gap-10 px-8 max-md:h-auto max-md:grid-cols-1 max-md:gap-0 max-md:px-5">
      <div className="hero-in flex min-h-0 flex-col justify-center pb-6 pt-[88px] max-md:pb-2 max-md:pt-[92px]">
        <Eyebrow>Research prototype</Eyebrow>
        <Title as="h1" className="mt-[2.2vh] max-w-[17ch] !leading-[1.06]" size={FIT.title}>
          Recovery after a fingertip nerve injury, followed at home.
        </Title>
        <p className="mt-[2.4vh] max-w-[50ch] leading-[1.6]" style={{ color: SOFT, fontSize: FIT.lead }}>
          A fingertip wearable and an app. Three short things at home, each doing one job, and one view for the clinician looking after
          you.
        </p>
        <ol className="mt-[3.6vh] grid max-w-[640px] grid-cols-2 gap-x-8 max-md:mt-6 max-md:grid-cols-1">
          {PARTS.map(([title, line], index) => (
            <li key={title} className="border-t py-[1.6vh] max-md:py-3" style={{ borderColor: HAIR }}>
              <span className="nums block text-[12.5px] font-semibold" style={{ color: FAINT }}>0{index + 1}</span>
              <span className="mt-1 block text-[15.5px] font-semibold leading-6" style={{ color: INK }}>{title}</span>
              <span className="block text-[14px] leading-[21px]" style={{ color: SOFT }}>{line}</span>
            </li>
          ))}
        </ol>
        <p className="mt-[1.6vh] text-[12.5px] leading-5" style={{ color: FAINT }}>
          Research prototype, not a medical device. Fictional patients. Camera angles are estimates.
        </p>
      </div>
      <div className="relative min-h-0 max-md:-mx-5 max-md:h-[400px] max-md:overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[44%] aspect-square w-[min(620px,100%)] max-md:top-[22%] max-md:w-[340px] -translate-x-1/2 rounded-full"
          style={{ background: 'radial-gradient(circle at 50% 18%, #DCE5F3 0%, #C9D5E9 55%, #B9C8E1 100%)', boxShadow: '0 0 0 50px rgba(201,213,233,0.28), 0 0 0 120px rgba(201,213,233,0.14)' }}
        />
        <Hand3D
          className="absolute inset-x-0 bottom-0 top-[76px] max-md:top-4"
          sequence={HERO_MOVES}
          frame="arm"
          sway
          follow
          label="A hand opening, closing into a fist, opening, bending into a hook and a tabletop, the index finger in gold"
        />
        <div className="absolute right-0 top-[18%] w-[188px] rounded-[14px] max-md:right-4 max-md:top-6 max-md:w-[150px] max-md:px-3.5 max-md:py-2.5 bg-white px-4 py-3 shadow-[0_1px_2px_rgba(20,33,61,0.06),0_14px_34px_-14px_rgba(20,33,61,0.28)]">
          <p className="text-[12px] font-semibold leading-4" style={{ color: FAINT }}>Index finger, middle joint</p>
          <p className="nums mt-0.5 font-display text-[34px] leading-[40px] max-md:text-[28px] max-md:leading-[34px]" style={{ color: INK }}>88°</p>
          <p className="text-[12px]" style={{ color: FAINT }}>Camera estimate, illustrative</p>
        </div>
      </div>
    </div>
  );
}

// ---------- 2  The app ----------

interface AppPage {
  id: string;
  title: string;
  /** What to say about this screen, shown beside the phone while it is open. */
  heading: string;
  steps: string[];
  note: string;
}

const APP_PAGES: readonly AppPage[] = [
  {
    id: `${BASE}patient`,
    title: 'Today',
    heading: 'Today, at a glance',
    steps: [
      'The day’s three things: the sensation test, the hand exercises and a short check-in.',
      'Each takes a minute or two and ticks off when it is done. Nothing is scored.',
      'Touch Assist shows whether the wearable is passing touch on to the wrist.',
    ],
    note: 'Shown as a fictional patient. Nothing here is real patient data.',
  },
  {
    id: `${BASE}patient/test`,
    title: 'Sensation test',
    heading: 'The sensation test, with the wearable',
    steps: [
      'The fingertip rests on the small disc of the sleeve.',
      'After a quiet moment it buzzes, very gently at first, a little stronger every few seconds.',
      'Tap I Feel It as soon as the buzz is felt.',
      'The level felt is recorded for the clinician. The screen never shows it, so it cannot lead the answer.',
    ],
    note: 'Demonstration: the wearable is simulated here, so the test can be shown without it.',
  },
  {
    id: `${BASE}patient/exercise`,
    title: 'Physio',
    heading: 'Physio, guided by the camera',
    steps: [
      'The movements the therapist has set, each shown first on the porcelain hand.',
      'The camera follows the finger joints and talks the person through each position, only as far as is comfortable.',
      'A try is kept only when the hand was seen clearly. One that falls short is explained kindly, not counted.',
      'Angles are camera estimates, rounded to the nearest degree.',
    ],
    note: 'Movement is not sensation: this shows how the fingers bend, not what they feel.',
  },
  {
    id: `${BASE}patient/check-in`,
    title: 'Check-in',
    heading: 'The check-in',
    steps: [
      'Pain today, from 0 to 10.',
      'Any new skin problem, such as where the sleeve sits.',
      'How sensitive to cold the finger has been, and anything else worth noting.',
      'A new skin problem or a rise in pain is flagged for the clinician, by rules the team sets.',
    ],
    note: 'Under a minute. The wording is provisional, for the clinical team to agree.',
  },
  {
    id: `${BASE}patient/progress`,
    title: 'Recovery',
    heading: 'Recovery, over the weeks',
    steps: [
      'The level felt in each day’s sensation test, over two weeks, a month or three months.',
      'The pain reported in each check-in.',
      'Missed and not-felt days are shown as they are, not smoothed over.',
    ],
    note: 'It shows what was recorded. It does not predict or score recovery.',
  },
];

function AppSection() {
  const app = useFramedApp(APP_PAGES[0].id);
  const chosen = pageOf(APP_PAGES, app.path);
  // Settings, help and the like have nothing to add: the last page chosen keeps its notes.
  const [shown, setShown] = useState<AppPage>(APP_PAGES[0]);
  const current = APP_PAGES.find((page) => page.id === chosen);
  useEffect(() => {
    if (current) setShown(current);
  }, [current]);
  return (
    <div className="mx-auto flex h-full max-w-[1320px] items-center justify-center gap-[clamp(40px,6vw,96px)] px-8 pb-6 pt-24 max-md:h-auto max-md:flex-col max-md:items-stretch max-md:gap-0 max-md:px-4 max-md:pt-[88px]">
      <div className="relative shrink-0 rounded-[48px] bg-[#0C1528] p-[10px] shadow-[0_40px_80px_-36px_rgba(20,33,61,0.55)] max-md:order-1 max-md:mx-auto max-md:mt-6 max-md:!h-[min(740px,calc(100dvh-150px))] max-md:!w-full max-md:max-w-[395px] max-md:rounded-[44px]" style={{ height: 'min(780px, calc(100dvh - 128px))', width: 395 }}>
        <iframe
          ref={app.ref}
          src={app.src}
          title="The patient app, as a fictional patient"
          allow="camera; fullscreen"
          onLoad={() => prepareFrame(app.ref.current, 'hidden')}
          className="block size-full rounded-[38px] bg-white"
        />
      </div>
      <div className="hero-in min-w-0 max-w-[520px] max-md:contents">
        <Eyebrow>The app</Eyebrow>
        <Title className="mt-4 text-[clamp(34px,3.4vw,48px)]">A few minutes a day, at home.</Title>
        <p className="mt-4 text-[16.5px] leading-[27px]" style={{ color: SOFT }}>
          This is the patient app itself, as a fictional patient. Each day: the sensation test, the hand movements and a few
          questions. Each result means one thing.
        </p>
        <div className="mt-6">
          <Choices label="Show in the phone" options={APP_PAGES} value={chosen} onChange={app.go} />
        </div>
        <section key={shown.id} className="dialog-in mt-6 rounded-[20px] bg-white px-6 py-5 max-md:order-2 max-md:px-5 shadow-[0_1px_2px_rgba(20,33,61,0.06),0_14px_34px_-18px_rgba(20,33,61,0.28)]" aria-label={shown.heading}>
          <p className="text-[12px] font-semibold uppercase tracking-[0.12em]" style={{ color: FAINT }}>{shown.heading}</p>
          <ol className="mt-3 space-y-2.5">
            {shown.steps.map((step, index) => (
              <li key={step} className="grid grid-cols-[24px_minmax(0,1fr)] gap-x-2 text-[15px] leading-[23px]" style={{ color: INK }}>
                <span className="nums font-semibold" style={{ color: FAINT }}>{index + 1}</span>
                {step}
              </li>
            ))}
          </ol>
          <p className="mt-4 border-t pt-3 text-[13px] leading-5" style={{ borderColor: HAIR, color: SOFT }}>{shown.note}</p>
        </section>
      </div>
    </div>
  );
}

// ---------- 3  Movement ----------

type Mode = 'live' | AssessmentId;
const MODES: { id: Mode; title: string }[] = [
  { id: 'live', title: 'Live tracking' },
  { id: 'composite-fist', title: DEFINITIONS['composite-fist'].title },
  { id: 'hook-fist', title: DEFINITIONS['hook-fist'].title },
  { id: 'tabletop', title: DEFINITIONS.tabletop.title },
];

function MovementSection({ backup, round, onUseBackup, onDone }: { backup: boolean; round: number; onUseBackup(): void; onDone(): void }) {
  const patient = useActivePatient();
  const [mode, setMode] = useState<Mode>('live');
  const freeRecording = useMemo(() => (backup ? syntheticFreeTracking(patient.hand) : null), [backup, patient.hand]);
  return (
    <div className="mx-auto flex h-full max-w-[1320px] flex-col px-8 pb-6 pt-[92px] max-md:h-auto max-md:px-3 max-md:pb-3 max-md:pt-[84px]">
      <div className="flex shrink-0 flex-wrap items-end justify-between gap-x-8 gap-y-3 pb-4 max-md:flex-col max-md:flex-nowrap max-md:items-stretch max-md:px-2 max-md:pb-3">
        <div>
          <Eyebrow>Movement</Eyebrow>
          <Title className="mt-2 text-[clamp(28px,2.6vw,38px)]">The camera follows the fingers.</Title>
        </div>
        <Choices<Mode> label="What to show" options={MODES} value={mode} onChange={(id) => setMode(id)} />
      </div>
      {/* On a phone the part scrolls, and the picture and read-out get about a screen to themselves. */}
      <div className="flex min-h-0 flex-1 flex-col max-md:min-h-[calc(100dvh-110px)] max-md:flex-none">
        {mode === 'live' ? (
          <Runner
            key={`live-${round}-${backup ? 'replay' : 'camera'}`}
            setup={null}
            hand={patient.hand}
            title="Live tracking"
            recording={freeRecording}
            audience="clinical"
            autoStart
            allowDebug
            onFinished={() => undefined}
            onUseBackup={backup ? undefined : onUseBackup}
          />
        ) : (
          <AssessmentFlow
            key={`${mode}-${round}-${backup ? 'replay' : 'camera'}`}
            patient={patient}
            assessmentId={mode}
            audience="clinical"
            replay={backup}
            allowDebug
            autoStart
            detectHand
            onExit={onDone}
          />
        )}
      </div>
    </div>
  );
}

// ---------- 4  Results ----------

function GradeMark({ grade }: { grade: 'direct' | 'inferred' | 'unavailable' }) {
  return (
    <svg viewBox="0 0 44 26" className="mt-0.5 h-[22px] w-10 shrink-0" aria-hidden="true">
      <path d="M4 22 A18 18 0 0 1 40 22" fill="none" stroke="#DDE3EC" strokeWidth="3" strokeLinecap="round" />
      {grade !== 'unavailable' ? <path d="M4 22 A18 18 0 0 1 31 6.5" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" strokeDasharray={grade === 'inferred' ? '1 5' : undefined} /> : null}
    </svg>
  );
}

function ResultsSection({ latest, previous, onRun }: { latest: AssessmentSession | null; previous: AssessmentSession | null; onRun(): void }) {
  return (
    <div className="mx-auto grid h-full max-w-[1320px] grid-cols-[minmax(0,400px)_minmax(0,1fr)] gap-[clamp(32px,5vw,80px)] px-8 pb-6 pt-[100px] max-md:h-auto max-md:grid-cols-1 max-md:gap-8 max-md:px-4 max-md:pt-[92px]">
      <div className="hero-in min-h-0 max-md:px-1">
        <Eyebrow>Results</Eyebrow>
        <Title as="h1" className="mt-4 text-[clamp(32px,3vw,44px)]">{latest ? `${DEFINITIONS[latest.assessmentId].title}: what was captured` : 'Nothing captured yet'}</Title>
        <p className="mt-4 text-[16px] leading-[26px]" style={{ color: SOFT }}>
          Completion is kept apart from the estimates. Each joint says how it was seen, and the quality of the capture is saved with
          the session, so a change in the camera is not mistaken for a change in the hand.
        </p>
        <dl className="mt-6 space-y-3.5 border-t pt-5" style={{ borderColor: HAIR }}>
          {(['direct', 'inferred', 'unavailable'] as const).map((grade) => (
            <div key={grade} className="flex gap-3">
              <GradeMark grade={grade} />
              <div>
                <dt className="text-[14.5px] font-semibold leading-5" style={{ color: INK }}>{GRADE_WORD[grade].tag}</dt>
                <dd className="text-[13.5px] leading-5" style={{ color: SOFT }}>{GRADE_WORD[grade].meaning}</dd>
              </div>
            </div>
          ))}
        </dl>
      </div>
      <div className="quiet-scroll min-h-0 overflow-y-auto pb-4 pr-1 max-md:overflow-visible max-md:pr-0">
        {latest ? (
          <SessionReport session={latest} previous={previous} tone="light" audience="clinical" />
        ) : (
          <div className="grid h-full place-items-center">
            <div className="max-w-[420px] rounded-[24px] bg-white px-8 py-8 text-center max-md:px-6 shadow-[0_1px_2px_rgba(20,33,61,0.06),0_14px_34px_-18px_rgba(20,33,61,0.28)]">
              <p className="font-display text-[26px] leading-[1.2]" style={{ color: INK }}>Run an assessment first.</p>
              <p className="mt-3 text-[15px] leading-[23px]" style={{ color: SOFT }}>
                A result is shown here only once one has actually been captured: nothing here is pre-filled.
              </p>
              <button type="button" onClick={onRun} className={cx(pill, 'mt-6 bg-[#14213D] text-white hover:bg-[#0C1528]')}>
                Go to movement <ArrowRight size={15} weight="bold" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ---------- 5  Clinician ----------

function ClinicianSection({ patientId }: { patientId: string }) {
  const pages = useMemo(
    () => [
      { id: `${BASE}clinician`, title: 'Worklist' },
      { id: `${BASE}clinician/patients/${patientId}?tab=movement`, title: 'Patient record' },
      { id: `${BASE}clinician/reviews`, title: 'Reviews' },
      { id: `${BASE}clinician/reports`, title: 'Reports' },
      { id: `${BASE}clinician/rules`, title: 'Rules' },
    ],
    [patientId],
  );
  const portal = useFramedApp(pages[0].id);
  const chosen = pageOf(pages, portal.path);
  return (
    <div className="mx-auto flex h-full max-w-[1320px] flex-col px-8 pb-6 pt-[92px] max-md:px-3 max-md:pb-3 max-md:pt-[84px]">
      <div className="flex shrink-0 flex-wrap items-end justify-between gap-x-8 gap-y-3 pb-4 max-md:flex-col max-md:flex-nowrap max-md:items-stretch max-md:px-2 max-md:pb-3">
        <div>
          <Eyebrow>For clinicians</Eyebrow>
          <Title className="mt-2 text-[clamp(28px,2.6vw,38px)]">What needs attention comes first.</Title>
        </div>
        <div className="flex items-center gap-3 max-md:flex-col max-md:items-stretch max-md:gap-2">
          <Choices label="Show in the portal" options={pages} value={chosen} onChange={portal.go} />
          <Link to="/clinician" className={cx(pill, 'max-md:hidden bg-white text-[#14213D] shadow-[inset_0_0_0_1px_rgba(20,33,61,0.22)] hover:shadow-[inset_0_0_0_1px_rgba(20,33,61,0.5)]')}>
            Open the portal <ArrowSquareOut size={15} weight="bold" aria-hidden="true" />
          </Link>
        </div>
      </div>
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[18px] bg-white shadow-[0_0_0_1px_rgba(20,33,61,0.08),0_40px_80px_-40px_rgba(20,33,61,0.45)]">
        <div className="flex shrink-0 items-center gap-1.5 border-b px-4 py-2.5" style={{ borderColor: HAIR }} aria-hidden="true">
          <span className="size-2.5 rounded-full bg-[#14213D]/15" />
          <span className="size-2.5 rounded-full bg-[#14213D]/15" />
          <span className="size-2.5 rounded-full bg-[#14213D]/15" />
          <span className="ml-3 flex h-6 flex-1 items-center rounded-full bg-[#F1F4F8] px-3 text-[12px]" style={{ color: FAINT }}>
            Clinician portal
          </span>
        </div>
        <iframe ref={portal.ref} src={portal.src} title="The clinician portal" onLoad={() => prepareFrame(portal.ref.current, 'thin')} className="block min-h-0 w-full flex-1 bg-white" />
      </div>
    </div>
  );
}

// ---------- The page ----------

const tool = 'grid size-10 place-items-center rounded-full text-[#14213D] transition-colors hover:bg-[#F1F4F8] disabled:opacity-30 disabled:hover:bg-transparent';

export function PresentPage() {
  const patient = useActivePatient();
  const state = useDemoState();
  const root = useRef<HTMLDivElement>(null);
  const [section, setSection] = useState(0);
  const [backup, setBackup] = useState(false);
  /** Bumped to start a live section again: after a reset, or when the camera is swapped for the replay. */
  const [round, setRound] = useState(0);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    document.title = 'Ntact walkthrough';
  }, []);

  const captured = useMemo(() => sessionsOf(state.assessmentSessions ?? [], patient.id).filter((session) => session.source !== 'seed'), [state.assessmentSessions, patient.id]);
  const latest: AssessmentSession | null = captured.length > 0 ? captured[captured.length - 1] : null;

  const go = useCallback((index: number) => setSection(Math.min(SECTIONS.length - 1, Math.max(0, index))), []);
  const step = useCallback((by: number) => setSection((value) => Math.min(SECTIONS.length - 1, Math.max(0, value + by))), []);

  const fullScreen = useCallback(() => {
    const element = root.current;
    if (!element) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void element.requestFullscreen?.().catch(() => undefined);
  }, []);

  const toggleBackup = useCallback(() => {
    setBackup((value) => !value);
    setRound((value) => value + 1);
  }, []);

  const reset = useCallback(() => {
    demoStore.clearCapturedAssessments(patient.id);
    setConfirmReset(false);
    setRound((value) => value + 1);
    setSection(0);
  }, [patient.id]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA')) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const key = event.key.toLowerCase();
      if (key >= '1' && key <= '5') go(Number(key) - 1);
      else if (key === 'arrowright' || key === 'pagedown') step(1);
      else if (key === 'arrowleft' || key === 'pageup') step(-1);
      else if (key === 'f') fullScreen();
      else if (key === 'b') toggleBackup();
      else if (key === 'r') setConfirmReset(true);
      else if (key === 'escape') setConfirmReset(false);
      else return;
      event.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fullScreen, go, step, toggleBackup]);

  return (
    <div ref={root} className="relative h-dvh overflow-hidden font-body antialiased" style={{ ...GROUND, color: INK }}>
      {/* The bar: the parts, the source, and a quiet line for how far through. */}
      <div className="absolute inset-x-0 top-4 z-40 px-6 max-md:top-3 max-md:px-3">
        <nav className="relative mx-auto flex h-14 max-w-[1320px] items-center gap-4 rounded-[14px] bg-white pl-5 pr-2 shadow-[0_1px_2px_rgba(20,33,61,0.06),0_10px_30px_-16px_rgba(20,33,61,0.3)]" aria-label="Walkthrough">
          <Link to="/home" className="flex shrink-0 items-center gap-2 text-[17px] font-bold tracking-[-0.02em]" aria-label="Ntact: home">
            <BridgeMark />
            Ntact
          </Link>
          <ol className="mx-auto flex items-center gap-0.5 max-md:hidden">
            {SECTIONS.map((item, index) => (
              <li key={item.key}>
                <button
                  type="button"
                  onClick={() => go(index)}
                  aria-current={section === index ? 'step' : undefined}
                  className={cx('flex h-10 items-center gap-2 whitespace-nowrap rounded-full px-4 text-[14px] font-semibold transition-colors', section === index ? 'bg-[#14213D] text-white' : 'hover:bg-[#F1F4F8]')}
                >
                  <span className={cx('nums text-[12px]', section === index ? 'text-[#ECB424]' : 'text-[#8A93A6]')}>{index + 1}</span>
                  {item.title}
                </button>
              </li>
            ))}
          </ol>
          <div className="flex shrink-0 items-center gap-0.5 max-md:ml-auto">
            <button
              type="button"
              onClick={toggleBackup}
              aria-pressed={backup}
              title="Switch between the camera and the labelled synthetic replay (B)"
              className={cx('mr-1 flex h-9 items-center rounded-full px-3.5 text-[13px] font-semibold transition-colors', backup ? 'bg-[#F1F4F8]' : 'hover:bg-[#F1F4F8]')}
            >
              {backup ? 'Synthetic replay' : 'Camera'}
            </button>
            <button type="button" onClick={() => setConfirmReset(true)} aria-label="Reset the walkthrough (R)" title="Reset the walkthrough (R)" className={tool}>
              <ArrowCounterClockwise size={18} aria-hidden="true" />
            </button>
            <button type="button" onClick={fullScreen} aria-label="Full screen (F)" title="Full screen (F)" className={cx(tool, 'max-md:hidden')}>
              <ArrowsOut size={18} aria-hidden="true" />
            </button>
            <span className="mx-1.5 h-6 w-px max-md:hidden" style={{ background: HAIR }} aria-hidden="true" />
            <button type="button" onClick={() => step(-1)} disabled={section === 0} aria-label="Previous part" className={cx(tool, 'max-md:hidden')}>
              <ArrowLeft size={17} weight="bold" aria-hidden="true" />
            </button>
            <button type="button" onClick={() => step(1)} disabled={section === SECTIONS.length - 1} aria-label="Next part" className={cx(tool, 'max-md:hidden')}>
              <ArrowRight size={17} weight="bold" aria-hidden="true" />
            </button>
          </div>
          <span aria-hidden="true" className="absolute inset-x-5 bottom-0 max-md:hidden h-[2px] overflow-hidden rounded-full" style={{ background: 'rgba(20,33,61,0.05)' }}>
            <span className="block h-full rounded-full transition-[width] duration-500 ease-out" style={{ width: `${((section + 1) / SECTIONS.length) * 100}%`, background: GOLD }} />
          </span>
        </nav>

        {confirmReset ? (
          <div className="dialog-in mx-auto mt-3 flex max-w-[1320px] items-center justify-between gap-4 rounded-[14px] max-md:flex-col max-md:items-stretch max-md:gap-3 bg-white px-5 py-3 shadow-[0_1px_2px_rgba(20,33,61,0.06),0_10px_30px_-16px_rgba(20,33,61,0.3)]" role="alertdialog" aria-label="Reset the walkthrough">
            <p className="text-[14px] font-medium leading-5">
              Remove the {captured.length} {captured.length === 1 ? 'session' : 'sessions'} captured here and go back to the start? The illustrative history stays.
            </p>
            <span className="flex shrink-0 gap-2 max-md:justify-end">
              <button type="button" onClick={() => setConfirmReset(false)} className={cx(pill, 'h-9 bg-white shadow-[inset_0_0_0_1px_rgba(20,33,61,0.22)]')}>
                Cancel
              </button>
              <button type="button" onClick={reset} className={cx(pill, 'h-9 bg-[#14213D] text-white hover:bg-[#0C1528]')}>
                <Check size={15} weight="bold" aria-hidden="true" /> Reset
              </button>
            </span>
          </div>
        ) : null}
      </div>

      <main key={section} className="absolute inset-0 max-md:overflow-y-auto max-md:pb-[80px]" aria-label={SECTIONS[section].title}>
        {section === 0 ? <IntroSection /> : null}
        {section === 1 ? <AppSection /> : null}
        {section === 2 ? <MovementSection backup={backup} round={round} onUseBackup={() => !backup && toggleBackup()} onDone={() => go(3)} /> : null}
        {section === 3 ? <ResultsSection latest={latest} previous={latest ? previousOf(state.assessmentSessions ?? [], latest) : null} onRun={() => go(2)} /> : null}
        {section === 4 ? <ClinicianSection patientId={patient.id} /> : null}
      </main>

      {/* On a phone the parts are stepped through from a bar at the bottom, in reach of a thumb. */}
      <nav className="absolute inset-x-0 bottom-3 z-40 px-3 md:hidden" aria-label="Walkthrough parts">
        <div className="relative flex h-14 items-center gap-2 rounded-[14px] bg-white px-2 shadow-[0_1px_2px_rgba(20,33,61,0.06),0_10px_30px_-16px_rgba(20,33,61,0.3)]">
          <button type="button" onClick={() => step(-1)} disabled={section === 0} aria-label="Previous part" className={tool}>
            <ArrowLeft size={17} weight="bold" aria-hidden="true" />
          </button>
          <p className="min-w-0 flex-1 truncate text-center text-[14px] font-semibold" aria-live="polite">
            <span className="nums mr-2 text-[12px]" style={{ color: FAINT }}>{section + 1} of {SECTIONS.length}</span>
            {SECTIONS[section].title}
          </p>
          <button type="button" onClick={() => step(1)} disabled={section === SECTIONS.length - 1} aria-label="Next part" className={tool}>
            <ArrowRight size={17} weight="bold" aria-hidden="true" />
          </button>
          <span aria-hidden="true" className="absolute inset-x-4 bottom-0 h-[2px] overflow-hidden rounded-full" style={{ background: 'rgba(20,33,61,0.05)' }}>
            <span className="block h-full rounded-full transition-[width] duration-500 ease-out" style={{ width: `${((section + 1) / SECTIONS.length) * 100}%`, background: GOLD }} />
          </span>
        </div>
      </nav>
    </div>
  );
}
