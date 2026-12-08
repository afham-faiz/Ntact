import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { CaretRight, Check, X } from '@phosphor-icons/react';
import { useActivePatient, useDemoState, useToday } from '../../app/hooks';
import { FingerToggles } from '../../components/FingerPicker';
import { Tip } from '../../components/Tip';
import { Button, ButtonLink, Card, Explainer, Spinner, cx } from '../../components/ui';
import { demoStore } from '../../demo/store';
import { dateKeyOf, fromDateKey, lastDays, relativeDay } from '../../domain/dates';
import {
  EXERCISES,
  EXERCISE_ORDER,
  FINGERS,
  RepTracker,
  TREND_EXERCISE,
  isExerciseId,
  patientSummaryLine,
  physioStreak,
  physioToday,
  previousMeasured,
  sessionsForPatient,
  streakLine,
  trendSessions,
  unlockedExercises,
  type CuePhase,
  type ExerciseDefinition,
  type FingerValues,
  type PhysioStreak,
  type SessionResult,
} from '../../domain/exercise';
import type { ExerciseId, ExerciseSession, Finger, TestSite } from '../../domain/types';
import { CameraError, CameraHandSource, cameraSupport, type CameraFailure } from '../../exercise/cameraHand';
import { DemoHandSource } from '../../exercise/demoHand';
import { drawHand } from '../../exercise/drawHand';
import { physioScript, startPorcelainDemo, type PorcelainDemo } from '../../exercise/porcelainDemo';
import { Screen, SectionHeading, TopBar } from './PatientShell';
import { Hand3D, type PoseStep } from '../../components/hand3d';
import { HandStage } from '../../components/hand3d/HandPicture';
import { injuredFingersOf } from '../../domain/fingers';

const fingerWords = (finger: Finger) => (finger === 'thumb' ? 'thumb' : `${finger} finger`);

// ---------- Physio: the list ----------

/** A small trend line of the camera-estimated range. Shape only: no axis, no promise of precision. */
function RangeTrend({ sessions }: { sessions: ExerciseSession[] }) {
  const values = trendSessions(sessions).slice(-14);
  if (values.length < 2) return null;
  const numbers = values.map((session) => session.rangeDeg as number);
  const low = Math.min(...numbers) - 8;
  const high = Math.max(...numbers) + 8;
  const width = 300;
  const height = 64;
  const x = (index: number) => 6 + (index / (numbers.length - 1)) * (width - 12);
  const y = (value: number) => height - 8 - ((value - low) / (high - low)) * (height - 16);
  const path = numbers.map((value, index) => `${index === 0 ? 'M' : 'L'}${x(index).toFixed(1)} ${y(value).toFixed(1)}`).join(' ');
  const area = `${path} L${x(numbers.length - 1).toFixed(1)} ${height} L${x(0).toFixed(1)} ${height} Z`;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="mt-3 block h-16 w-full" role="img" aria-label="Movement over your recent sessions">
      <defs>
        <linearGradient id="range-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ECB424" stopOpacity="0.28" />
          <stop offset="1" stopColor="#ECB424" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill="url(#range-fill)" />
      <path d={path} fill="none" stroke="#14213D" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={x(numbers.length - 1)} cy={y(numbers[numbers.length - 1])} r="4" fill="#14213D" stroke="#ffffff" strokeWidth="2" />
    </svg>
  );
}

const WEEKDAY_LETTER = new Intl.DateTimeFormat('en-GB', { weekday: 'narrow' });

/**
 * The streak: days in a row with physio done, and the week at a glance.
 * It counts days, never repetitions, so there is nothing to gain from overdoing it,
 * and a missed day is never shown as a failure: the count simply starts again.
 */
function StreakCard({ streak }: { streak: PhysioStreak }) {
  return (
    <Card className="mt-4 px-5 py-4">
      <div className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="flex items-baseline gap-2 text-ink">
            <span className="display nums text-[30px] leading-9">{streak.current}</span>
            <span className="text-[15px] font-semibold leading-5 text-ink-soft">{streak.current === 1 ? 'day' : 'days'} in a row</span>
          </p>
          <p className="text-[14px] leading-5 text-ink-soft">{streakLine(streak)}</p>
        </div>
        {streak.longest > streak.current ? (
          <p className="nums shrink-0 text-[13px] leading-5 text-ink-soft">
            Best <span className="font-bold text-ink">{streak.longest}</span>
          </p>
        ) : null}
      </div>

      <ol className="mt-4 grid grid-cols-7 gap-1.5" aria-label="The last seven days">
        {streak.week.map((entry) => (
          <li key={entry.date} className="flex flex-col items-center gap-1.5">
            <span className={cx('h-1.5 w-full rounded-full', entry.done ? 'bg-ink' : entry.isToday ? 'bg-ink/25' : 'bg-ink/10')}>
              <span className="sr-only-live">{entry.done ? 'Done' : entry.isToday ? 'Not done yet' : 'Not done'}</span>
            </span>
            <span className={cx('text-[11.5px] leading-4', entry.isToday ? 'font-bold text-ink' : 'font-medium text-ink-soft')}>
              {entry.isToday ? 'Today' : WEEKDAY_LETTER.format(fromDateKey(entry.date))}
            </span>
          </li>
        ))}
      </ol>
    </Card>
  );
}

export function ExerciseHome() {
  const patient = useActivePatient();
  const state = useDemoState();
  const today = useToday();
  const sessions = sessionsForPatient(state.exerciseSessions ?? [], patient.id);
  const { unlocked, done } = physioToday(state.exerciseSessions ?? [], state.exercisePlans, patient.id, today);
  const week = lastDays(today, 7);
  const daysDone = week.filter((day) => sessions.some((session) => session.reps > 0 && dateKeyOf(session.timestamp) === day)).length;
  const latest = previousMeasured(sessions, undefined, TREND_EXERCISE);
  const streak = physioStreak(state.exerciseSessions ?? [], patient.id, today);

  return (
    <Screen header={<TopBar title="Physio" />}>
      <p className="-mt-1 text-[15.5px] leading-6 text-ink-soft">
        {unlocked.length === 0
          ? 'Your therapist hasn’t unlocked any exercises yet.'
          : done.length === unlocked.length
            ? 'All done for today. Your camera followed your fingers and counted for you.'
            : `${done.length} of ${unlocked.length} done today. Your camera follows your fingers and counts for you.`}
      </p>

      {unlocked.length > 0 ? <StreakCard streak={streak} /> : null}

      {(() => {
        const nextId = unlocked.find((item) => !done.includes(item)) ?? null;
        const nextExercise = nextId ? EXERCISES[nextId] : null;
        return (
          <>
            {nextId && nextExercise ? (
              <Link
                to={`/patient/exercise/${nextId}`}
                className="btn-primary mt-4 flex min-h-[96px] items-center gap-4 rounded-[24px] px-5 py-4 text-white shadow-button transition-transform duration-150 active:scale-[0.985]"
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-[12px] font-semibold uppercase leading-4 tracking-[0.12em] text-mist">Next</span>
                  <span className="mt-1 block text-[18px] font-bold leading-6 tracking-[-0.015em]">{nextExercise.title}</span>
                  <span className="block text-[14px] leading-5 text-mist">{nextExercise.summary}</span>
                </span>
                <span className="shrink-0 rounded-full bg-white px-4 py-2 text-[14.5px] font-bold leading-5 text-ink">Start</span>
              </Link>
            ) : null}

            <ul className="glass mt-3 overflow-hidden rounded-[24px]">
              {EXERCISE_ORDER.filter((id) => id !== nextId).map((id) => {
                const exercise = EXERCISES[id];
                const open = unlocked.includes(id);
                const isDone = done.includes(id);
                const words = (
                  <span className="min-w-0 flex-1">
                    <span className={cx('block text-[16.5px] font-bold leading-6 tracking-[-0.015em]', open ? 'text-ink' : 'text-ink-soft')}>{exercise.title}</span>
                    <span className="block text-[14px] leading-5 text-ink-soft">
                      {!open ? 'Your therapist unlocks this at a later stage.' : isDone ? `Done today. ${exercise.targetReps} repetitions.` : exercise.summary}
                    </span>
                  </span>
                );
                return (
                  <li key={id} className="border-t border-line-soft first:border-t-0">
                    {open ? (
                      <Link to={`/patient/exercise/${id}`} className="flex min-h-[76px] items-center gap-4 px-5 py-3 transition-colors duration-150 hover:bg-white/60">
                        {words}
                        {isDone ? (
                          <span className="inline-flex shrink-0 items-center gap-1 text-[13.5px] font-semibold leading-5 text-ink-soft">
                            <Check size={15} weight="bold" aria-hidden="true" />
                            Done
                          </span>
                        ) : (
                          <CaretRight size={16} weight="bold" className="shrink-0 text-ink-faint" aria-hidden="true" />
                        )}
                      </Link>
                    ) : (
                      <div className="flex min-h-[76px] items-center gap-4 px-5 py-3">
                        {words}
                        <span className="shrink-0 text-[13px] font-semibold leading-5 text-ink-faint">Later</span>
                      </div>
                    )}
                  </li>
                );
              })}
              <li className="border-t border-line-soft">
                <Link to="/patient/movement" className="flex min-h-[76px] items-center gap-4 px-5 py-3 transition-colors duration-150 hover:bg-white/60">
                  <span className="min-w-0 flex-1">
                    <span className="block text-[16.5px] font-bold leading-6 tracking-[-0.015em] text-ink">Movement assessment</span>
                    <span className="block text-[14px] leading-5 text-ink-soft">Record how far each finger joint bends, with the camera.</span>
                  </span>
                  <CaretRight size={16} weight="bold" className="shrink-0 text-ink-faint" aria-hidden="true" />
                </Link>
              </li>
            </ul>
          </>
        );
      })()}

      <section aria-labelledby="exercise-movement" className="mt-6">
        <SectionHeading>
          <span id="exercise-movement">Your movement</span>
        </SectionHeading>
        <Card className="mt-2.5 px-5 py-4">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-[13.5px] leading-5 text-ink-soft">How far your {fingerWords(patient.finger)} moved</p>
              <p className="display nums mt-0.5 text-[30px] leading-9 text-ink">
                {latest?.rangeDeg != null ? `about ${latest.rangeDeg}°` : 'No sessions yet'}
              </p>
            </div>
            <p className="pb-1 text-right text-[13.5px] leading-5 text-ink-soft">
              <span className="block font-bold text-ink">{daysDone} of 7 days</span>
              this week
            </p>
          </div>
          <RangeTrend sessions={sessions} />
          <p className="mt-2 text-[13px] leading-5 text-ink-soft">
            {latest ? `From “Open and close”, ${relativeDay(dateKeyOf(latest.timestamp), today).toLowerCase()}. ` : ''}
            An estimate from the camera: good for seeing the trend, not a precise measurement.
          </p>
        </Card>
      </section>

      <Card className="mt-5 divide-y divide-line-soft px-5 py-1">
        <Explainer summary="What happens to the video?">
          <p>
            Nothing leaves this device. The picture goes from your camera to hand tracking that runs inside this page, and is
            never recorded, saved or sent anywhere. Only the result is kept: how many repetitions, and the estimated movement.
          </p>
        </Explainer>
        <Explainer summary="It hurts, or my finger won’t go that far">
          <p>
            Stop at the point that is comfortable. Partial movement still counts as a repetition here. If pain is getting
            worse, say so in today’s check-in or contact your care team.
          </p>
        </Explainer>
      </Card>
    </Screen>
  );
}

// ---------- Get ready ----------

/** The movement each exercise is shown with, on the porcelain hand. Illustrations, not targets. */
const EXERCISE_MOVES: Record<ExerciseId, PoseStep[]> = {
  'open-close': [
    { pose: 'open', hold: 0.9 },
    { pose: 'fist', hold: 1.1 },
  ],
  'finger-slides': [
    { pose: 'open', hold: 0.9 },
    { pose: 'hook', hold: 1.1 },
  ],
  'putty-squeeze': [
    { pose: 'open', hold: 0.9 },
    { pose: 'straight-fist', hold: 1.1 },
  ],
};

/** One exercise: what to do, then start. Kept short so the next tap is the camera. */
export function ExerciseReadyScreen() {
  const { exerciseId } = useParams();
  const patient = useActivePatient();
  const state = useDemoState();
  const support = cameraSupport();

  if (!isExerciseId(exerciseId)) return <Navigate to="/patient/exercise" replace />;
  const exercise = EXERCISES[exerciseId];
  if (!unlockedExercises(state.exercisePlans, patient.id).includes(exerciseId)) return <Navigate to="/patient/exercise" replace />;
  const injured = injuredFingersOf(patient);

  return (
    <Screen
      header={<TopBar title={exercise.title} />}
      footer={
        support.supported ? (
          <ButtonLink to={`/patient/exercise/${exerciseId}/live`} variant="primary" size="lg" block>
            Start with camera
          </ButtonLink>
        ) : undefined
      }
    >
      <p className="-mt-1 text-[13px] font-semibold leading-5 text-ink-faint">{exercise.alsoCalled}</p>

      <HandStage tone="dark" className="mt-3 h-[236px] rounded-[26px] shadow-raised">
        <Hand3D
          sequence={EXERCISE_MOVES[exerciseId]}
          side={patient.hand === 'right' ? 'left' : 'right'}
          highlight={injured}
          label={`${exercise.title}, shown on a model hand as a mirror would show you`}
          className="absolute inset-0"
        />
        <div className="absolute inset-x-3 bottom-3 flex flex-wrap gap-1.5">
          <span className="rounded-full bg-white/95 px-3 py-1 text-[12.5px] font-bold leading-5 text-ink shadow-soft">{exercise.targetReps} repetitions</span>
          <span className="rounded-full bg-white/95 px-3 py-1 text-[12.5px] font-bold leading-5 text-ink shadow-soft">About a minute</span>
        </div>
        <span className="absolute right-3 top-3 rounded-full bg-white/15 px-2.5 py-0.5 text-[11.5px] font-semibold leading-5 text-white/80">Illustration</span>
      </HandStage>

      <Card className="mt-3 p-5">
        <ol className="space-y-3.5">
          {exercise.steps.map((step, index) => (
            <li key={step} className="flex gap-3.5 text-[15.5px] leading-[23px] text-ink">
              <span className="nums grid size-6 shrink-0 place-items-center rounded-full bg-ink text-[12.5px] font-bold text-white">{index + 1}</span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      </Card>

      {!support.supported ? (
        <p className="mt-3 rounded-[16px] bg-amber-50 px-4 py-3 text-[14.5px] leading-6 text-amber-700" role="status">
          {support.reason === 'insecure'
            ? 'The camera only works on the https:// address of Ntact, or on localhost.'
            : 'This browser can’t use the camera from a web page.'}
        </p>
      ) : (
        <p className="mt-3 px-1 text-[13.5px] leading-5 text-ink-soft">
          Your camera counts for you, so there is nothing to tap once you start. The video stays on this device and is never recorded.
        </p>
      )}

      <ButtonLink to={`/patient/exercise/${exerciseId}/live?mode=demo`} variant="ghost" size="md" className="-ml-4 mt-1">
        Watch a demonstration instead
      </ButtonLink>
    </Screen>
  );
}

// ---------- Live session ----------

const CAMERA_COPY: Record<CameraFailure, { title: string; body: string }> = {
  unsupported: { title: 'This browser can’t use the camera', body: 'Open Ntact in Chrome, Edge or Safari.' },
  insecure: { title: 'The camera needs the secure address', body: 'Open Ntact from its https:// link, or from localhost on the development laptop.' },
  denied: { title: 'The camera was blocked', body: 'Allow the camera for this site in your browser’s site settings (the icon beside the address), then try again.' },
  'no-camera': { title: 'No camera was found', body: 'Check a camera is connected and switched on.' },
  busy: { title: 'The camera is in use', body: 'Close any other app or tab that is using the camera, then try again.' },
  model: { title: 'Hand tracking couldn’t load', body: 'It needs an internet connection the first time. Check the connection and try again.' },
  failed: { title: 'The camera couldn’t start', body: 'Try again. If it keeps happening, reload the page.' },
};

interface LiveView {
  reps: number;
  cue: string;
  cuePhase: CuePhase;
  amount: number;
  fingers: FingerValues;
  handVisible: boolean;
  ready: boolean;
}

const EMPTY_VIEW: LiveView = {
  reps: 0,
  cue: 'Hold your hand up to the camera',
  cuePhase: 'find-hand',
  amount: 0,
  fingers: { thumb: 0, index: 0, middle: 0, ring: 0, little: 0 },
  handVisible: false,
  ready: false,
};

function sameView(a: LiveView, b: LiveView): boolean {
  if (a.reps !== b.reps || a.cue !== b.cue || a.handVisible !== b.handVisible || a.ready !== b.ready) return false;
  if (Math.abs(a.amount - b.amount) > 0.012) return false;
  return FINGERS.every((finger) => Math.abs(a.fingers[finger] - b.fingers[finger]) <= 0.02);
}

/** Repetitions so far, and under them a thin line: how far into the movement the hand is. Sits on the camera picture. */
function RepCount({ amount, reps, target }: { amount: number; reps: number; target: number }) {
  return (
    <div className="w-[112px] rounded-[14px] bg-white/95 px-3 pb-2.5 pt-2 text-ink shadow-soft">
      <p className="nums flex items-baseline gap-1.5 leading-none">
        <span className="display text-[24px]">{reps}</span>
        <span className="text-[12px] font-semibold text-ink-soft">of {target}</span>
      </p>
      <div className="mt-2 h-1 overflow-hidden rounded-full bg-ink/10" aria-hidden="true">
        <div className="h-full rounded-full bg-ink transition-[width] duration-150" style={{ width: `${Math.min(1, Math.max(0, amount)) * 100}%` }} />
      </div>
    </div>
  );
}

/** One dot per repetition: filled once it is counted, the next one ringed. */
function RepDots({ reps, target }: { reps: number; target: number }) {
  return (
    <ol className="flex items-center gap-1.5" aria-label={`${reps} of ${target} repetitions`}>
      {Array.from({ length: target }, (_, index) => (
        <li
          key={index}
          className={cx(
            'h-2 flex-1 rounded-full transition-colors duration-300',
            index < reps ? 'bg-ink' : index === reps ? 'bg-ink/10 ring-1 ring-inset ring-ink/35' : 'bg-ink/10',
          )}
        />
      ))}
    </ol>
  );
}

function formatDuration(ms: number): string {
  const seconds = Math.round(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

export function Summary({
  exercise,
  result,
  previous,
  demo,
  site,
  nextId,
  streak,
  onAgain,
}: {
  exercise: ExerciseDefinition;
  /** The streak as it stands after this session. */
  streak: PhysioStreak;
  result: SessionResult;
  previous: ExerciseSession | null;
  demo: boolean;
  site: TestSite;
  /** The next exercise still to do today, if there is one. */
  nextId: ExerciseId | null;
  onAgain(): void;
}) {
  const counted = result.reps > 0;
  return (
    <main className="screen-in flex min-h-dvh flex-1 flex-col px-5 pb-[max(22px,env(safe-area-inset-bottom))] pt-[max(18px,env(safe-area-inset-top))] text-ink frame:min-h-0 frame:pb-8 frame:pt-2">
      <p className="text-center text-[14px] font-semibold leading-5 text-ink-soft">{exercise.title}</p>

      <div className="glass mt-5 rounded-[28px] px-5 pb-6 pt-7 text-center">
        <span className={cx('mx-auto grid size-14 place-items-center rounded-full', counted ? 'bg-mint text-ink' : 'bg-ink/[0.06] text-ink-soft')} aria-hidden="true">
          <Check size={26} weight="bold" />
        </span>
        <p className="display nums mt-4 text-[56px] leading-none text-ink">
          {result.reps}
          <span className="text-[22px] text-ink-soft"> of {result.targetReps}</span>
        </p>
        <h1 className="display mx-auto mt-3 max-w-[300px] text-[24px] leading-[1.2] text-ink" role="status">
          {result.completed ? 'Done. Well done.' : counted ? 'Good work today.' : 'Nothing was counted this time.'}
        </h1>
        <p className="mx-auto mt-2 max-w-[310px] text-[15px] leading-6 text-ink-soft">{patientSummaryLine(result, previous)}</p>

        {counted ? (
          <dl className="mt-5 grid grid-cols-3 divide-x divide-line-soft border-t border-line-soft pt-4">
            {[
              { label: `${fingerWords(site.finger)} bend`, value: result.flexDeg !== null ? `≈${result.flexDeg}°` : '–' },
              { label: 'Movement', value: result.rangeDeg !== null ? `≈${result.rangeDeg}°` : '–' },
              { label: 'Time', value: formatDuration(result.durationMs) },
            ].map((item) => (
              <div key={item.label} className="flex flex-col-reverse px-1">
                <dt className="mt-1 text-[12px] leading-4 text-ink-soft first-letter:uppercase">{item.label}</dt>
                <dd className="display nums text-[21px] leading-7 text-ink">{item.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
      </div>

      {counted && streak.current > 0 ? (
        <div className="glass mt-3 flex items-center gap-3.5 rounded-[20px] px-4 py-3" role="status">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[#FFF6DC] text-[#8A6410]" aria-hidden="true">
            <Check size={18} weight="bold" />
          </span>
          <span className="min-w-0">
            <span className="nums block text-[15.5px] font-bold leading-5 text-ink">
              {streak.current} {streak.current === 1 ? 'day' : 'days'} in a row
            </span>
            <span className="block text-[13.5px] leading-5 text-ink-soft">{streakLine(streak)}</span>
          </span>
        </div>
      ) : null}

      <p className="mt-4 px-2 text-center text-[13px] leading-5 text-ink-soft">
        {demo
          ? 'This was the built-in demonstration, not your hand. It is saved as demonstration data.'
          : 'Angles are estimates from the camera. They show the trend, not a precise measurement.'}
      </p>

      <div className="mt-auto space-y-2.5 pt-8">
        <ButtonLink to={nextId ? `/patient/exercise/${nextId}` : '/patient/exercise'} variant="primary" size="lg" block>
          {nextId ? 'Next exercise' : 'Done'}
        </ButtonLink>
        <Button variant="outline" size="md" block onClick={onAgain}>
          Go again
        </Button>
      </div>
    </main>
  );
}

export function ExerciseSessionScreen() {
  const { exerciseId } = useParams();
  if (!isExerciseId(exerciseId)) return <Navigate to="/patient/exercise" replace />;
  // Keyed so that moving to another exercise starts from scratch.
  return <LiveSession key={exerciseId} exercise={EXERCISES[exerciseId]} />;
}

function LiveSession({ exercise }: { exercise: ExerciseDefinition }) {
  const patient = useActivePatient();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const demo = params.get('mode') === 'demo';

  // Who and which finger this session is for, fixed when it opens.
  const subject = useRef({ patientId: patient.id, site: { hand: patient.hand, finger: patient.finger } as TestSite });
  const injured = subject.current.site.finger;
  // The fingers drawn in gold, starting with the ones marked injured. Read by the drawing loop each frame, so picking does not restart the session.
  const [marked, setMarked] = useState<Finger[]>(() => injuredFingersOf(patient));
  const markedRef = useRef(marked);
  markedRef.current = marked;

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const finishRef = useRef<() => void>(() => undefined);

  const [status, setStatus] = useState<'starting' | 'live' | 'error' | 'summary'>('starting');
  const [failure, setFailure] = useState<CameraFailure | null>(null);
  const [view, setView] = useState<LiveView>(EMPTY_VIEW);
  const [outcome, setOutcome] = useState<{ result: SessionResult; previous: ExerciseSession | null; nextId: ExerciseId | null; streak: PhysioStreak } | null>(null);
  /** Bumped to start a fresh session without leaving the screen. */
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let frameRequest = 0;
    let finished = false;
    let doneAt: number | null = null;
    const tracker = new RepTracker(exercise, injured);
    const camera = demo ? null : new CameraHandSource();
    // A squeeze round a ball is a smaller movement than a fist, so the demonstration hand does less.
    const reach = exercise.id === 'putty-squeeze' ? 0.62 : 1;
    // The demonstration is the porcelain hand where it can be drawn, else a drawn hand.
    const drawn = demo ? new DemoHandSource(injured, exercise.metric, reach) : null;
    let porcelain: PorcelainDemo | null = null;
    /** The porcelain picture's width over its height, fixed when it starts. */
    let porcelainAspect = 1;

    setStatus('starting');
    setFailure(null);
    setView(EMPTY_VIEW);
    setOutcome(null);

    const finish = () => {
      if (finished) return;
      finished = true;
      cancelAnimationFrame(frameRequest);
      camera?.stop();
      porcelain?.close();
      const result = tracker.result();
      const stateNow = demoStore.getState();
      const earlier = sessionsForPatient(stateNow.exerciseSessions ?? [], subject.current.patientId);
      const previous = previousMeasured(earlier, undefined, exercise.id);
      // A session with nothing counted is not a session: nothing is saved.
      if (result.reps > 0) {
        demoStore.recordExercise(subject.current.patientId, exercise.id, result, demo ? 'demo-motion' : 'camera', subject.current.site);
      }
      const after = demoStore.getState();
      const today = dateKeyOf(new Date().toISOString());
      const plan = physioToday(after.exerciseSessions ?? [], after.exercisePlans, subject.current.patientId, today);
      const nextId = plan.unlocked.find((id) => !plan.done.includes(id)) ?? null;
      const streak = physioStreak(after.exerciseSessions ?? [], subject.current.patientId, today);
      if (!cancelled) {
        setOutcome({ result, previous, nextId, streak });
        setStatus('summary');
      }
    };
    finishRef.current = finish;

    const loop = (now: number) => {
      if (cancelled || finished) return;
      const canvas = canvasRef.current;
      const stage = stageRef.current;
      const video = videoRef.current;
      const frame = camera ? camera.read(now) : porcelain ? porcelain.read(now) : (drawn as DemoHandSource).read(now);
      const state = tracker.update(frame, now);

      if (canvas && stage) {
        const width = stage.clientWidth;
        const height = stage.clientHeight;
        const ratio = Math.min(2, window.devicePixelRatio || 1);
        if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
          canvas.width = Math.round(width * ratio);
          canvas.height = Math.round(height * ratio);
        }
        const context = canvas.getContext('2d');
        if (context) {
          context.setTransform(ratio, 0, 0, ratio, 0, 0);
          drawHand(context, frame, {
            width,
            height,
            // The porcelain picture is as tall as the stage and centred; the drawn hand is laid out for a square one.
            sourceWidth: camera && video?.videoWidth ? video.videoWidth : porcelain ? height * porcelainAspect : height,
            sourceHeight: camera && video?.videoHeight ? video.videoHeight : height,
            fit: camera || porcelain ? 'cover' : 'contain',
            mirrored: camera !== null,
            solid: camera === null && porcelain === null,
            marked: markedRef.current,
            active: state.ready && state.framing === 'ok',
            sinceRep: state.lastRepAt === null ? null : now - state.lastRepAt,
          });
        }
      }

      const next: LiveView = {
        reps: state.reps,
        cue: state.cue.text,
        cuePhase: state.cue.phase,
        amount: state.amount,
        fingers: state.fingers ?? EMPTY_VIEW.fingers,
        handVisible: state.handVisible,
        ready: state.ready,
      };
      setView((previous) => (sameView(previous, next) ? previous : next));

      if (state.done) {
        // Keep drawing for a moment, so the last ring finishes before the summary takes over.
        if (doneAt === null) doneAt = now;
        if (now - doneAt > 1100) {
          finish();
          return;
        }
      }
      frameRequest = requestAnimationFrame(loop);
    };

    const begin = () => {
      if (cancelled) return;
      setStatus('live');
      frameRequest = requestAnimationFrame(loop);
    };

    if (camera) {
      const video = videoRef.current;
      if (video) {
        camera.start(video).then(begin, (error: unknown) => {
          if (cancelled) return;
          setFailure(error instanceof CameraError ? error.reason : 'failed');
          setStatus('error');
        });
      } else {
        // No picture element to show the camera in. Say so rather than waiting for ever.
        setFailure('failed');
        setStatus('error');
      }
    } else {
      const stage = stageRef.current;
      if (stage && stage.clientHeight > 0) {
        porcelainAspect = stage.clientWidth / stage.clientHeight;
        void startPorcelainDemo(physioScript(injured, subject.current.site.hand, exercise.metric, reach), stage, porcelainAspect).then((started) => {
          if (cancelled) {
            started?.close();
            return;
          }
          porcelain = started;
          begin();
        });
      } else {
        begin();
      }
    }

    return () => {
      cancelled = true;
      cancelAnimationFrame(frameRequest);
      // Leaving the screen always turns the camera off.
      camera?.stop();
      porcelain?.close();
    };
  }, [demo, injured, attempt, exercise]);

  const again = useCallback(() => {
    // Leave the summary first, so the live screen (and its video element) is back on the
    // page by the time the new session asks for the camera.
    setOutcome(null);
    setFailure(null);
    setView(EMPTY_VIEW);
    setStatus('starting');
    setAttempt((value) => value + 1);
  }, []);

  if (status === 'summary' && outcome) {
    return (
      <Summary
        exercise={exercise}
        result={outcome.result}
        previous={outcome.previous}
        demo={demo}
        site={subject.current.site}
        nextId={outcome.nextId}
        streak={outcome.streak}
        onAgain={again}
      />
    );
  }

  const copy = failure ? CAMERA_COPY[failure] : null;
  const steady = view.cuePhase === 'find-hand' || view.cuePhase === 'framing' || view.cuePhase === 'get-ready';
  const remaining = Math.max(0, exercise.targetReps - view.reps);

  return (
    // Exactly the height of the screen, so the picture gets whatever the rest does not need.
    <main className="flex h-dvh min-h-0 flex-1 flex-col px-[max(16px,env(safe-area-inset-left))] pb-[max(16px,env(safe-area-inset-bottom))] pr-[max(16px,env(safe-area-inset-right))] pt-[max(12px,env(safe-area-inset-top))] text-ink frame:h-auto frame:px-4 frame:pb-6 frame:pt-1">
      <header className="flex shrink-0 items-center gap-3">
        <Tip text="Close and go back to your exercises. Repetitions not finished are not saved." align="start" side="bottom">
          <button
            type="button"
            onClick={() => navigate('/patient/exercise')}
            aria-label="Close the exercise"
            className="glass grid size-11 shrink-0 place-items-center rounded-full text-ink hover:bg-white"
          >
            <X size={18} weight="bold" aria-hidden="true" />
          </button>
        </Tip>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[18px] font-bold leading-6 tracking-[-0.02em]">{exercise.title}</h1>
          <p className="truncate text-[12.5px] leading-4 text-ink-soft">{exercise.targetReps} repetitions, at your own pace</p>
        </div>
        <span className={cx('shrink-0 rounded-full px-3 py-1 text-[12px] font-bold leading-5', demo ? 'border border-dashed border-ink/40 text-ink-soft' : 'bg-ink text-white')}>
          {demo ? 'Demonstration' : 'Camera'}
        </span>
      </header>

      <div
        ref={stageRef}
        className={cx('relative mt-3 min-h-[240px] flex-1 overflow-hidden rounded-[26px]', status === 'error' ? 'glass' : cx('shadow-raised', demo ? 'stage-demo' : 'bg-navy-950'))}
      >
        <video
          ref={videoRef}
          muted
          playsInline
          className={cx('absolute inset-0 size-full -scale-x-100 object-cover', (demo || status !== 'live') && 'opacity-0')}
          aria-hidden="true"
        />
        {/* A slight darkening, so the drawn hand and the words stay readable over any room. */}
        {!demo && status === 'live' ? <div className="stage-shade pointer-events-none absolute inset-0" aria-hidden="true" /> : null}
        <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 size-full" aria-hidden="true" />

        {status === 'live' ? (
          <>
            <div className="absolute left-3 top-3">
              <RepCount amount={view.amount} reps={view.reps} target={exercise.targetReps} />
            </div>
            <div className="absolute inset-x-3 bottom-3 flex justify-center">
              <p
                key={view.cue}
                className={cx(
                  'cue-in w-fit max-w-full rounded-[18px] px-5 py-3 text-center text-[17px] font-bold leading-6 shadow-raised',
                  steady ? 'bg-navy-950/80 text-white' : 'bg-white text-ink',
                )}
                role="status"
                aria-live="polite"
              >
                {view.cue}
              </p>
            </div>
          </>
        ) : null}

        {status === 'starting' ? (
          <div className="absolute inset-0 grid place-items-center px-8 text-center text-white">
            <div>
              <Spinner className="mx-auto size-7 text-mint" />
              <p className="mt-4 text-[17px] font-bold leading-6">{demo ? 'Starting' : 'Starting the camera'}</p>
              {!demo ? (
                <p className="mt-1.5 text-[14px] leading-5 text-white/70">
                  Your browser will ask to use the camera. Hand tracking takes a few seconds to load the first time.
                </p>
              ) : null}
            </div>
          </div>
        ) : null}

        {status === 'error' && copy ? (
          <div className="absolute inset-0 grid place-items-center px-7 text-center" role="alert">
            <div className="max-w-[340px]">
              <p className="display text-[23px] leading-7 text-ink">{copy.title}</p>
              <p className="mt-2 text-[15px] leading-6 text-ink-soft">{copy.body}</p>
              <div className="mt-5 space-y-2">
                <Button variant="primary" size="md" block onClick={again}>
                  Try again
                </Button>
                <ButtonLink to={`/patient/exercise/${exercise.id}/live?mode=demo`} variant="outline" size="md" block>
                  Watch a demonstration instead
                </ButtonLink>
              </div>
            </div>
          </div>
        ) : null}
      </div>

      {status !== 'error' ? (
        <div className="glass mt-3 shrink-0 rounded-[22px] px-4 py-3.5 short:py-2.5">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-[15px] font-bold leading-5 text-ink">
              {view.reps >= exercise.targetReps ? 'All done' : view.reps === 0 ? 'Let’s begin' : `${remaining} to go`}
            </p>
            <p className="nums text-[13px] leading-5 text-ink-soft">
              {view.reps} of {exercise.targetReps}
            </p>
          </div>
          <div className="mt-2.5">
            <RepDots reps={view.reps} target={exercise.targetReps} />
          </div>
          <div className="mt-3 border-t border-line-soft pt-2.5 short:mt-2 short:pt-2">
            <p className="mb-1.5 flex items-baseline justify-between gap-2 text-[12.5px] leading-4 text-ink-soft">
              <span className="font-bold text-ink">Fingers to watch</span>
              <span className="truncate">gold on the hand</span>
            </p>
            <FingerToggles value={marked} onChange={setMarked} label="Fingers to watch" />
          </div>
          <p className="mt-2.5 text-[12.5px] leading-[18px] text-ink-soft short:hidden">
            Only go as far as is comfortable. A smaller movement still counts.
          </p>
        </div>
      ) : null}

      <div className="mt-3 flex shrink-0 items-center gap-3">
        <p className="min-w-0 flex-1 text-[12px] leading-4 text-ink-soft">
          {demo ? 'A model hand, to show how it works. Not your movement.' : 'The video stays on this device. Nothing is recorded.'}
        </p>
        <Tip text={view.reps > 0 ? 'Finish now and save the repetitions done so far.' : 'Stop. Nothing is saved until a repetition has been counted.'} align="end">
        <Button variant={view.reps > 0 ? 'primary' : 'outline'} size="md" className="min-w-[132px]" onClick={() => finishRef.current()} disabled={status !== 'live'}>
          {view.reps > 0 ? (
            <>
              <Check size={16} weight="bold" aria-hidden="true" /> Finish here
            </>
          ) : (
            'Stop'
          )}
        </Button>
        </Tip>
      </div>
    </main>
  );
}
