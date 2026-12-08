import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { CaretRight, Check } from '@phosphor-icons/react';
import { assistStateOf, useDevice, type AssistState } from '../../app/DeviceContext';
import { useActivePatient, useDemoState, useNow } from '../../app/hooks';
import { cx } from '../../components/ui';
import { painOf, weeklyDue, weeklyForPatient } from '../../domain/checkIn';
import { formatDayLong, greetingFor, toDateKey } from '../../domain/dates';
import { physioStreak, physioToday } from '../../domain/exercise';
import { homeLine } from '../../domain/patientMessages';
import { checkInOn, checkInsForPatient, primaryTestOfDay, testsForPatient, testsOnDay } from '../../domain/selectors';
import { RESULT_RULES, triageSummaries } from '../../domain/triage';
import { linkSummary } from './deviceCopy';
import { HelpButton } from './PatientShell';

const ASSIST_WORD: Record<AssistState, string> = {
  on: 'On',
  paused: 'Paused',
  testing: 'Paused for the test',
  offline: 'Not connected',
  checking: 'Checking',
  changing: 'Updating',
};

interface Task {
  key: string;
  title: string;
  /** One short line: what it is, or what happened. */
  line: string;
  to: string;
  done: boolean;
}

/**
 * Home is a to-do list and nothing else: the three things to do today, each one tap
 * away, with the next one picked out. Charts and history live on the Recovery tab.
 */
export function TodayScreen() {
  const state = useDemoState();
  const patient = useActivePatient();
  const device = useDevice();
  const now = useNow();
  const today = toDateKey(now);

  const tests = useMemo(() => testsForPatient(state.tests, patient.id), [state.tests, patient.id]);
  const checkIns = useMemo(() => checkInsForPatient(state.checkIns, patient.id), [state.checkIns, patient.id]);
  const primaryToday = primaryTestOfDay(testsOnDay(tests, today));
  const tested = primaryToday !== null && primaryToday.outcome !== 'STOPPED';
  const checkIn = checkInOn(checkIns, today);
  const physio = physioToday(state.exerciseSessions ?? [], state.exercisePlans, patient.id, today);
  // With nothing unlocked there is nothing to do, so it does not hold the day up.
  const exercised = physio.allDone || physio.unlocked.length === 0;
  const streak = physioStreak(state.exerciseSessions ?? [], patient.id, today);
  const weeklyIsDue = weeklyDue(weeklyForPatient(state.weeklyCheckIns ?? [], patient.id), today);
  const assist = assistStateOf(device);

  const resultsUnderReview = useMemo(() => {
    const summary = triageSummaries(state, today).get(patient.id);
    return summary ? summary.pending.some((flag) => RESULT_RULES.includes(flag.ruleId)) : false;
  }, [state, today, patient.id]);

  const tasks: Task[] = [
    {
      key: 'test',
      title: 'Sensation test',
      line: tested
        ? primaryToday?.outcome === 'FELT'
          ? `Done. You felt it at level ${primaryToday.detectedLevel} of 10.`
          : 'Done. Not felt this time.'
        : 'About 30 seconds, with your wristband.',
      to: '/patient/test',
      done: tested,
    },
    {
      key: 'exercise',
      title: 'Physio',
      line:
        physio.unlocked.length === 0
          ? 'Nothing unlocked yet.'
          : physio.allDone
            ? `Done. ${physio.done.length} of ${physio.unlocked.length} exercises.`
            : physio.done.length > 0
              ? `${physio.done.length} of ${physio.unlocked.length} exercises done.`
              : `${physio.unlocked.length} exercises, guided by your camera.`,
      to: '/patient/exercise',
      done: exercised,
    },
    {
      key: 'check-in',
      title: 'Check-in',
      line: checkIn ? `Done. Pain ${painOf(checkIn) ?? '–'} of 10.` : 'Three quick questions.',
      to: '/patient/check-in',
      done: checkIn !== null,
    },
  ];
  const doneCount = tasks.filter((task) => task.done).length;
  const next = tasks.find((task) => !task.done) ?? null;

  return (
    <main className="screen-in no-scrollbar flex-1 frame:min-h-0 frame:overflow-y-auto">
      {/* Masthead: navy, with the day's progress as a quiet line */}
      <div className="on-dark relative rounded-b-[32px] bg-ink px-6 pb-7 pt-[max(18px,env(safe-area-inset-top))] text-white shadow-[0_-600px_0_600px_#14213D] frame:pt-2 frame:shadow-none">
        <div className="flex items-center justify-between">
          <Link
            to="/home"
            aria-label="Ntact: back to the home page"
            title="Back to the Ntact home page"
            className="-mx-2 -my-1 rounded-[10px] px-2 py-1 text-[18px] font-bold leading-6 tracking-[-0.02em] text-white transition-colors hover:bg-white/10"
          >
            Ntact
          </Link>
          <HelpButton tone="dark" />
        </div>

        <p className="mt-7 text-[15.5px] leading-6 text-mist">
          {greetingFor(now)}, {patient.firstName}
        </p>
        <h1 className="display mt-1 text-[33px] leading-[1.12] text-white">
          {doneCount === tasks.length ? 'All done for today.' : doneCount === 0 ? 'Three things today.' : `${tasks.length - doneCount} to go today.`}
        </h1>

        <div className="mt-5 flex items-center gap-3" aria-label={`${doneCount} of ${tasks.length} done today`}>
          <div className="flex flex-1 gap-1.5" aria-hidden="true">
            {tasks.map((task) => (
              <span key={task.key} className={cx('h-1.5 flex-1 rounded-full transition-colors duration-300', task.done ? 'bg-white' : 'bg-white/20')} />
            ))}
          </div>
          <span className="nums text-[13.5px] font-semibold leading-5 text-mist">
            {doneCount} of {tasks.length}
          </span>
        </div>
      </div>

      <div className="px-5 pb-6 pt-5">
        {next ? (
          <Link
            to={next.to}
            className="btn-primary flex min-h-[96px] items-center gap-4 rounded-[24px] px-5 py-4 text-white shadow-button transition-transform duration-150 active:scale-[0.985]"
          >
            <span className="min-w-0 flex-1">
              <span className="block text-[12px] font-semibold uppercase leading-4 tracking-[0.12em] text-mist">Next</span>
              <span className="mt-1 block text-[19px] font-bold leading-6 tracking-[-0.015em]">{next.title}</span>
              <span className="block text-[14.5px] leading-5 text-mist">{next.line}</span>
            </span>
            <span className="shrink-0 rounded-full bg-white px-4 py-2 text-[14.5px] font-bold leading-5 text-ink">Start</span>
          </Link>
        ) : null}

        <ul className={cx('glass overflow-hidden rounded-[24px]', next && 'mt-3')}>
          {tasks
            .filter((task) => task.key !== next?.key)
            .map((task) => (
              <li key={task.key} className="border-t border-line-soft first:border-t-0">
                <Link to={task.to} className="flex min-h-[72px] items-center gap-4 px-5 py-3 transition-colors duration-150 hover:bg-white/60">
                  <span className="min-w-0 flex-1">
                    <span className="block text-[16.5px] font-bold leading-6 tracking-[-0.015em] text-ink">{task.title}</span>
                    <span className="block text-[14px] leading-5 text-ink-soft">
                      {task.line}
                      {task.key === 'exercise' && streak.current > 1 ? ` ${streak.current} days in a row.` : ''}
                    </span>
                  </span>
                  {task.done ? (
                    <span className="inline-flex shrink-0 items-center gap-1 text-[13.5px] font-semibold leading-5 text-ink-soft">
                      <Check size={15} weight="bold" aria-hidden="true" />
                      Done
                    </span>
                  ) : (
                    <CaretRight size={16} weight="bold" className="shrink-0 text-ink-faint" aria-hidden="true" />
                  )}
                </Link>
              </li>
            ))}
        </ul>

        {weeklyIsDue ? (
          <Link to="/patient/check-in/weekly" className="glass mt-3 flex min-h-[60px] items-center justify-between gap-4 rounded-[20px] px-5 py-3">
            <span>
              <span className="block text-[15.5px] font-bold leading-5 text-ink">Weekly questions are due</span>
              <span className="block text-[13.5px] leading-5 text-ink-soft">Three questions about the past week.</span>
            </span>
            <CaretRight size={18} weight="bold" className="shrink-0 text-ink-soft" aria-hidden="true" />
          </Link>
        ) : null}

        {/* Touch Assist is not a task. It is the thing the wearable does all day. */}
        <Link to="/patient/assist" className="glass mt-5 flex min-h-[68px] items-center gap-4 rounded-[22px] px-5 py-3">
          <span className="min-w-0 flex-1">
            <span className="block text-[16px] font-bold leading-5 text-ink">Touch Assist</span>
            <span className="block text-[13.5px] leading-5 text-ink-soft">Taps at your wrist when your fingertip touches something.</span>
          </span>
          <span className={cx('shrink-0 text-[13.5px] font-semibold leading-5', assist === 'on' ? 'text-ink' : assist === 'offline' ? 'text-amber-700' : 'text-ink-soft')}>
            {ASSIST_WORD[assist]}
          </span>
        </Link>

        {resultsUnderReview ? <p className="mt-5 px-1 text-[15px] leading-6 text-ink">{homeLine(tests, today, true)}</p> : null}

        <footer className="mt-6 flex items-baseline justify-between gap-4 px-1 text-[13.5px] leading-5 text-ink-soft">
          <Link to="/patient/settings" className="-my-2 py-2 underline decoration-rule underline-offset-4">
            {linkSummary(device)}
          </Link>
          <span>{formatDayLong(today)}</span>
        </footer>
      </div>
    </main>
  );
}
