/**
 * Report-based monitoring: a proposed alternative to logging in.
 *
 * Suggested by our clinical mentor: rather than asking clinicians to sign in to
 * another system, send a progress report at an agreed interval, and contact them
 * between reports only when intervention may be needed. This page shows what
 * such a report would hold, built from exactly the same records and provisional
 * rules as the dashboard, and asks clinicians which way of working they would
 * want. The dashboard stays: this is offered beside it, not instead of it.
 *
 * Nothing is sent from here. The report is a preview on this device.
 */
import { useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChatCircleText, EnvelopeSimple, FileText, Printer } from '@phosphor-icons/react';
import { useDemoState, useToday } from '../../app/hooks';
import { Button, Panel, Segmented, cx } from '../../components/ui';
import { addDays, dateKeyOf, formatDay, type DateKey } from '../../domain/dates';
import { sessionsForPatient } from '../../domain/exercise';
import { buildDaySeries, checkInCompletion, checkInsForPatient, testCompletion, testsForPatient } from '../../domain/selectors';
import { LEVEL_LABEL, ROUTE_LABEL, RULE_LABEL, RULE_ROUTE, compareLevels, triageSummaries, type TriageSummary } from '../../domain/triage';
import type { DemoState, Patient } from '../../domain/types';
import { LEVEL_STYLE, injuredSite } from './parts';

type Interval = '7' | '14' | '28';
type Between = 'urgent' | 'urgent-soon' | 'nothing';
type Delivery = 'email' | 'letter';

const INTERVALS: { value: Interval; label: string }[] = [
  { value: '7', label: 'Weekly' },
  { value: '14', label: 'Fortnightly' },
  { value: '28', label: 'Every 4 weeks' },
];

const BETWEEN: { value: Between; label: string; words: string }[] = [
  { value: 'urgent', label: 'Urgent only', words: 'only when a patient meets an urgent-review rule (a wound or skin problem, or a sharp rise in pain)' },
  { value: 'urgent-soon', label: 'Urgent and soon', words: 'when a patient meets an urgent-review or a review-soon rule' },
  { value: 'nothing', label: 'Nothing', words: 'never: everything waits for the next report' },
];

const DELIVERY: { value: Delivery; label: string }[] = [
  { value: 'email', label: 'Secure email' },
  { value: 'letter', label: 'Letter to the record' },
];

interface ReportRow {
  patient: Patient;
  triage: TriageSummary;
  tests: { done: number; total: number };
  checkIns: { done: number; total: number };
  physioDays: number;
  /** Detected level on the first and the latest felt test in the period. */
  levels: { first: number; latest: number } | null;
}

function buildReport(state: DemoState, today: DateKey, days: number): ReportRow[] {
  const summaries = triageSummaries(state, today);
  const start = addDays(today, -(days - 1));
  return state.patients
    .map((patient) => {
      const tests = testsForPatient(state.tests, patient.id);
      const felt = buildDaySeries(tests, today, days).filter((day) => day.step !== null);
      const physio = new Set(
        sessionsForPatient(state.exerciseSessions ?? [], patient.id)
          .map((session) => dateKeyOf(session.timestamp))
          .filter((day) => day >= start && day <= today),
      );
      return {
        patient,
        triage: summaries.get(patient.id) ?? { patientId: patient.id, level: 'GREEN' as const, pending: [], reviewedStillActive: [] },
        tests: testCompletion(tests, today, days, patient.enrolledDate),
        checkIns: checkInCompletion(checkInsForPatient(state.checkIns, patient.id), today, days, patient.enrolledDate),
        physioDays: physio.size,
        levels: felt.length > 0 ? { first: felt[0].step as number, latest: felt[felt.length - 1].step as number } : null,
      };
    })
    .sort((a, b) => compareLevels(a.triage.level, b.triage.level) || a.patient.name.localeCompare(b.patient.name));
}

export function ReportsPage() {
  const state = useDemoState();
  const today = useToday();
  const [interval, setReportInterval] = useState<Interval>('7');
  const [between, setBetween] = useState<Between>('urgent');
  const [delivery, setDelivery] = useState<Delivery>('email');
  const days = Number(interval);
  const rows = useMemo(() => buildReport(state, today, days), [state, today, days]);
  const start = addDays(today, -(days - 1));

  const needsDecision = rows.filter((row) => row.triage.pending.length > 0);
  const routine = rows.filter((row) => row.triage.pending.length === 0);
  const count = (level: 'RED' | 'AMBER' | 'GREEN') => rows.filter((row) => row.triage.level === level).length;
  const alerts = rows.filter((row) =>
    between === 'nothing' ? false : row.triage.pending.some((flag) => flag.level === 'RED' || (between === 'urgent-soon' && flag.level === 'AMBER')),
  );
  const intervalWord = INTERVALS.find((option) => option.value === interval)?.label.toLowerCase() ?? '';

  return (
    <div className="pb-10">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 pb-6 pt-9 max-md:pt-7">
        <div className="max-w-[720px]">
          <p className="inline-flex items-center gap-2 rounded-full bg-[#FFF6DC] px-3 py-1 text-[12.5px] font-bold text-[#7A560B] ring-1 ring-inset ring-[#F0D78E]">
            Proposed option · tell us what you think
          </p>
          <h1 className="serif mt-3 text-[34px] leading-10 text-ink">Progress reports, without logging in</h1>
          <p className="mt-1.5 text-[15px] leading-6 text-ink-soft">
            Instead of signing in to another system, you would receive a report at an interval you agree, and hear from Ntact
            between reports only when intervention may be needed. The dashboard stays for anyone who wants it; this sits beside
            it. Built from the same records and provisional rules.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => window.print()} className="print:hidden">
          <Printer size={16} weight="bold" aria-hidden="true" /> Print or save the sample
        </Button>
      </div>

      <div className="grid gap-5 lg:grid-cols-[340px_minmax(0,1fr)]">
        {/* The choices a clinic would agree. */}
        <div className="space-y-5 print:hidden">
          <Panel className="px-5 py-5">
            <h2 className="text-[15px] font-bold leading-6 text-ink">How it would work</h2>
            <ol className="mt-3 space-y-3 text-[13.5px] leading-5 text-ink">
              <Step n={1}>A report arrives {intervalWord}, covering every patient.</Step>
              <Step n={2}>Between reports, you hear from Ntact {BETWEEN.find((option) => option.value === between)?.words}.</Step>
              <Step n={3}>Open the dashboard only if you want the detail. Nothing extra to log in to otherwise.</Step>
            </ol>

            <Choice label="Report every">
              <Segmented<Interval> options={INTERVALS} value={interval} onChange={setReportInterval} label="Report interval" size="sm" block />
            </Choice>
            <Choice label="Message between reports">
              <Segmented<Between> options={BETWEEN} value={between} onChange={setBetween} label="Messages between reports" size="sm" block />
            </Choice>
            <Choice label="Arrives as">
              <Segmented<Delivery> options={DELIVERY} value={delivery} onChange={setDelivery} label="How the report arrives" size="sm" block />
            </Choice>
            <p className="mt-3 text-[12.5px] leading-5 text-ink-soft">
              A preview only. Nothing is sent from this prototype, and these settings are not saved.
            </p>
          </Panel>

          <Panel className="px-5 py-5">
            <h2 className="flex items-center gap-2 text-[15px] font-bold leading-6 text-ink">
              <ChatCircleText size={19} weight="fill" className="text-[#C8920E]" aria-hidden="true" /> We want to hear from you
            </h2>
            <p className="mt-1 text-[13.5px] leading-5 text-ink-soft">We have not decided between these. What would fit your clinic?</p>
            <ul className="mt-3 space-y-2.5 text-[13.5px] leading-5 text-ink">
              <Question>The dashboard, reports, or both?</Question>
              <Question>How often: weekly, fortnightly, or at each clinic appointment?</Question>
              <Question>What should be allowed to interrupt you between reports?</Question>
              <Question>Where should it land: NHS email, a letter in the record, or somewhere else?</Question>
              <Question>Who reads it: the surgeon, the hand therapist, or a named coordinator?</Question>
            </ul>
          </Panel>
        </div>

        {/* The sample report. */}
        <article aria-label="Sample progress report" className="overflow-hidden rounded-[20px] bg-white shadow-[0_0_0_1px_rgba(20,33,61,0.08),0_30px_60px_-40px_rgba(20,33,61,0.45)]">
          <header className="flex flex-wrap items-start justify-between gap-4 border-b border-rule/70 px-7 py-5 max-md:px-5">
            <div>
              <p className="flex items-center gap-2 text-[12.5px] font-semibold text-ink-soft">
                {delivery === 'email' ? <EnvelopeSimple size={15} weight="bold" aria-hidden="true" /> : <FileText size={15} weight="bold" aria-hidden="true" />}
                {delivery === 'email' ? 'Sample email' : 'Sample letter'} · fictional patients
              </p>
              <h2 className="serif mt-1 text-[26px] leading-8 text-ink">Ntact progress report</h2>
              <p className="nums mt-0.5 text-[13.5px] leading-5 text-ink-soft">
                {formatDay(start)} to {formatDay(today)} · {rows.length} patients
              </p>
            </div>
            <dl className="nums grid grid-cols-3 gap-2 text-center">
              <Count level="RED" value={count('RED')} />
              <Count level="AMBER" value={count('AMBER')} />
              <Count level="GREEN" value={count('GREEN')} />
            </dl>
          </header>

          <section className="px-7 py-5 max-md:px-5">
            <h3 className="text-[13px] font-bold uppercase tracking-[0.08em] text-ink-soft">Needs a decision</h3>
            {needsDecision.length === 0 ? (
              <p className="mt-2 text-[14px] leading-6 text-ink-soft">No patient meets a review rule this period.</p>
            ) : (
              <ul className="mt-2 divide-y divide-rule/60">
                {needsDecision.map((row) => (
                  <li key={row.patient.id} className="py-3.5">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                      <p className="text-[15.5px] font-bold leading-6 text-ink">
                        <Link to={`/clinician/patients/${row.patient.id}`} className="underline-offset-4 hover:underline">
                          {row.patient.name}
                        </Link>
                        <span className="ml-2 text-[13px] font-normal text-ink-soft">{injuredSite(row.patient)}</span>
                      </p>
                      <span className={cx('rounded-full px-2.5 py-[3px] text-[12.5px] font-bold', LEVEL_STYLE[row.triage.level].chip)}>{LEVEL_LABEL[row.triage.level]}</span>
                    </div>
                    <ul className="mt-1 space-y-1">
                      {row.triage.pending.map((flag) => (
                        <li key={flag.id} className="text-[13.5px] leading-5 text-ink">
                          <span className="font-semibold">{RULE_LABEL[flag.ruleId]}</span>
                          <span className="text-ink-soft"> · for {ROUTE_LABEL[RULE_ROUTE[flag.ruleId]].toLowerCase()}. </span>
                          <span className="text-ink-soft">{flag.evidence}</span>
                        </li>
                      ))}
                    </ul>
                    <Activity row={row} days={days} />
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="border-t border-rule/70 px-7 py-5 max-md:px-5">
            <h3 className="text-[13px] font-bold uppercase tracking-[0.08em] text-ink-soft">Routine follow-up</h3>
            <p className="mt-1 text-[13px] leading-5 text-ink-soft">No review rule met. One line each, for the record.</p>
            {routine.length === 0 ? (
              <p className="mt-2 text-[14px] leading-6 text-ink-soft">Every patient has something to review this period.</p>
            ) : (
              <div className="mt-2 overflow-x-auto">
                <table className="nums w-full min-w-[560px] text-[13.5px] leading-5">
                  <thead>
                    <tr className="text-left text-[12px] text-ink-soft">
                      <th className="py-1.5 pr-3 font-semibold">Patient</th>
                      <th className="py-1.5 pr-3 font-semibold">Sensation tests</th>
                      <th className="py-1.5 pr-3 font-semibold">Physio days</th>
                      <th className="py-1.5 pr-3 font-semibold">Check-ins</th>
                      <th className="py-1.5 font-semibold">Level felt, first to latest</th>
                    </tr>
                  </thead>
                  <tbody>
                    {routine.map((row) => (
                      <tr key={row.patient.id} className="border-t border-rule/60">
                        <th className="py-2 pr-3 text-left font-semibold text-ink">
                          {row.patient.name}
                          <span className="block text-[12px] font-normal text-ink-soft">{injuredSite(row.patient)}</span>
                        </th>
                        <td className="py-2 pr-3 text-ink">{row.tests.done} of {row.tests.total}</td>
                        <td className="py-2 pr-3 text-ink">{row.physioDays} of {days}</td>
                        <td className="py-2 pr-3 text-ink">{row.checkIns.done} of {row.checkIns.total}</td>
                        <td className="py-2 text-ink">{row.levels ? `${row.levels.first} → ${row.levels.latest}` : 'None felt'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="border-t border-rule/70 bg-floor/60 px-7 py-5 max-md:px-5">
            <h3 className="text-[13px] font-bold uppercase tracking-[0.08em] text-ink-soft">Between reports</h3>
            {between === 'nothing' ? (
              <p className="mt-1.5 text-[13.5px] leading-5 text-ink-soft">No messages between reports. Everything above waits for the next one.</p>
            ) : alerts.length === 0 ? (
              <p className="mt-1.5 text-[13.5px] leading-5 text-ink-soft">Nothing today would have sent a message.</p>
            ) : (
              <>
                <p className="mt-1.5 text-[13.5px] leading-5 text-ink-soft">
                  {alerts.length === 1 ? 'One message' : `${alerts.length} messages`} would have gone out as these were raised, each this short:
                </p>
                <ul className="mt-2 space-y-1.5">
                  {alerts.slice(0, 3).map((row) => {
                    const flag = row.triage.pending.find((item) => item.level === 'RED') ?? row.triage.pending[0];
                    return (
                      <li key={row.patient.id} className="rounded-[12px] bg-white px-3.5 py-2.5 text-[13.5px] leading-5 text-ink shadow-[0_0_0_1px_rgba(20,33,61,0.08)]">
                        <span className="font-bold">{LEVEL_LABEL[flag.level]}:</span> {row.patient.name}, {RULE_LABEL[flag.ruleId].toLowerCase()}. Raised {formatDay(flag.raisedOn)}.
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
          </section>

          <footer className="border-t border-rule/70 px-7 py-4 text-[12px] leading-[18px] text-ink-soft max-md:px-5">
            Generated from the same records as the dashboard, using the provisional rules set in this portal. Not a clinical
            assessment and not diagnostic. Sensation levels are motor settings, not calibrated amplitudes. Movement figures are
            camera estimates. Fictional patients.
          </footer>
        </article>
      </div>
    </div>
  );
}

function Step({ n, children }: { n: number; children: ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="nums grid size-6 shrink-0 place-items-center rounded-full bg-ink text-[12px] font-bold text-white">{n}</span>
      <span className="pt-0.5">{children}</span>
    </li>
  );
}

function Choice({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="mt-4">
      <p className="mb-1.5 text-[12.5px] font-semibold leading-5 text-ink-soft">{label}</p>
      {children}
    </div>
  );
}

function Question({ children }: { children: ReactNode }) {
  return (
    <li className="flex gap-2.5">
      <span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-mint" aria-hidden="true" />
      <span>{children}</span>
    </li>
  );
}

function Count({ level, value }: { level: 'RED' | 'AMBER' | 'GREEN'; value: number }) {
  return (
    <div className={cx('flex min-w-[92px] flex-col-reverse rounded-[12px] px-3 py-2', LEVEL_STYLE[level].soft)}>
      <dt className={cx('text-[11.5px] font-bold leading-4', LEVEL_STYLE[level].text)}>{LEVEL_LABEL[level]}</dt>
      <dd className="serif text-[24px] leading-7 text-ink">{value}</dd>
    </div>
  );
}

function Activity({ row, days }: { row: ReportRow; days: number }) {
  return (
    <p className="nums mt-1.5 text-[12.5px] leading-5 text-ink-soft">
      Sensation tests {row.tests.done} of {row.tests.total} · physio on {row.physioDays} of {days} days · check-ins {row.checkIns.done} of {row.checkIns.total}
      {row.levels ? ` · level felt ${row.levels.first} → ${row.levels.latest}` : ' · no test felt'}
    </p>
  );
}
