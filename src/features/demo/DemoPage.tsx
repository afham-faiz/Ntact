/**
 * /demo/controls: switches for showing the prototype, kept apart from the product.
 * Ways into the app, the portal and the walkthrough; a check of the camera and
 * model before presenting; the simulated wearable and its scenarios; and, behind
 * a toggle, the Bluetooth log. Nothing here is seen by a patient.
 *
 * In the look of the front door: a floating white bar, serif headings, white cards
 * on a soft wash, pill buttons.
 */
import { ArrowRight, CaretDown } from '@phosphor-icons/react';
import { useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useDevice } from '../../app/DeviceContext';
import { useDemoState, useToday } from '../../app/hooks';
import { useToast } from '../../components/Toast';
import { BridgeMark } from '../../components/Wordmark';
import { Button, Segmented, cx } from '../../components/ui';
import type { DeviceSource } from '../../devices/source';
import { HISTORY_PRESET_LABEL, type HistoryPreset } from '../../demo/seed';
import { demoStore, seedAgeDays } from '../../demo/store';
import { formatTime } from '../../domain/dates';
import { BLE_PROFILE, REHAB_LEVELS } from '../../domain/firmware';
import { LEVEL_LABEL, triageSummaries } from '../../domain/triage';
import type { RehabLevel } from '../../domain/types';
import { PROBLEM_COPY, linkHeadline } from '../patient/deviceCopy';
import { Preflight } from '../present/Preflight';

const INK = '#14213D';
const SOFT = '#5A6479';
const FAINT = '#8A93A6';
const GOLD = '#ECB424';
const HAIR = 'rgba(20, 33, 61, 0.1)';
const CARD = 'rounded-[20px] bg-white shadow-[0_1px_2px_rgba(20,33,61,0.06),0_14px_34px_-20px_rgba(20,33,61,0.28)]';

const GROUND: CSSProperties = {
  background: [
    'radial-gradient(55% 40% at 12% 0%, #D9E3F7 0%, rgba(217, 227, 247, 0) 70%)',
    'radial-gradient(50% 35% at 92% 0%, #FAEAC4 0%, rgba(250, 234, 196, 0) 70%)',
    'linear-gradient(180deg, #F6F8FC 0%, #EDF1F7 100%)',
  ].join(', '),
};

function Pill({ to, children, tone = 'solid' }: { to: string; children: ReactNode; tone?: 'solid' | 'line' }) {
  return (
    <Link
      to={to}
      className={cx(
        'inline-flex h-10 items-center gap-2 rounded-full px-4 text-[14px] font-semibold transition-colors',
        tone === 'solid' ? 'bg-[#14213D] text-white hover:bg-[#0C1528]' : 'bg-white text-[#14213D] shadow-[inset_0_0_0_1px_rgba(20,33,61,0.22)] hover:shadow-[inset_0_0_0_1px_rgba(20,33,61,0.5)]',
      )}
    >
      {children}
    </Link>
  );
}

function SectionTitle({ children, note }: { children: ReactNode; note?: ReactNode }) {
  return (
    <div className="mb-5 mt-16">
      <h2 className="font-display text-[34px] font-normal leading-[1.15] tracking-[-0.01em]" style={{ color: INK }}>{children}</h2>
      {note ? <p className="mt-1.5 max-w-[72ch] text-[15px] leading-6" style={{ color: SOFT }}>{note}</p> : null}
    </div>
  );
}

function Group({ title, note, children }: { title: string; note?: ReactNode; children: ReactNode }) {
  return (
    <section className={cx(CARD, 'px-6 py-5')}>
      <h3 className="text-[16px] font-semibold leading-6" style={{ color: INK }}>{title}</h3>
      {note ? <p className="mt-0.5 text-[13.5px] leading-5" style={{ color: SOFT }}>{note}</p> : null}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Check({ checked, onChange, children }: { checked: boolean; onChange(value: boolean): void; children: ReactNode }) {
  return (
    <label className="flex cursor-pointer items-start gap-2.5 py-1.5 text-[14px] leading-[22px]" style={{ color: INK }}>
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="mt-1 size-4 accent-[#14213D]" />
      <span>{children}</span>
    </label>
  );
}

function WayIn({ title, text, children }: { title: string; text: ReactNode; children: ReactNode }) {
  return (
    <section className={cx(CARD, 'flex flex-col px-6 py-6')}>
      <h2 className="font-display text-[26px] font-normal leading-8" style={{ color: INK }}>{title}</h2>
      <p className="mt-1.5 text-[14.5px] leading-6" style={{ color: SOFT }}>{text}</p>
      <div className="mt-auto flex flex-wrap gap-2 pt-5">{children}</div>
    </section>
  );
}

const SOURCE_OPTIONS: { value: DeviceSource; label: string }[] = [
  { value: 'hardware', label: 'Physical device' },
  { value: 'simulation', label: 'Demonstration' },
];

const selectClass = 'h-10 rounded-full border border-[#14213D]/15 bg-white pl-4 pr-3 text-[14px] font-semibold text-ink hover:border-[#14213D]/45';

export function DemoPage() {
  const state = useDemoState();
  const today = useToday();
  const device = useDevice();
  const toast = useToast();
  const [logLevel, setLogLevel] = useState<RehabLevel>(4);
  const [showLog, setShowLog] = useState(false);

  const patient = state.patients.find((item) => item.id === state.activePatientId) ?? state.patients[0];
  const level = triageSummaries(state, today).get(patient.id)?.level ?? 'GREEN';
  const scenario = state.scenario;
  const scripted = scenario.result.kind === 'scripted' ? scenario.result.level : null;
  const age = seedAgeDays(state);
  const done = (message: string) => toast.show(message);
  const hardware = !device.simulated;
  const blocked = hardware && !device.bluetooth.supported ? device.bluetooth.reason : null;
  const linkProblem = hardware ? (device.problem ?? blocked) : null;

  return (
    <div className="min-h-dvh font-body antialiased" style={{ ...GROUND, color: INK }}>
      <div className="fixed inset-x-0 top-4 z-40 px-6">
        <nav className="mx-auto flex h-14 max-w-[1200px] items-center justify-between rounded-[14px] bg-white pl-5 pr-2 shadow-[0_1px_2px_rgba(20,33,61,0.06),0_10px_30px_-16px_rgba(20,33,61,0.3)]" aria-label="Ntact">
          <span className="flex items-center gap-3">
            <Link to="/demo" className="flex items-center gap-2 text-[17px] font-bold tracking-[-0.02em]" aria-label="Ntact: back to the front door">
              <BridgeMark />
              Ntact
            </Link>
            <span className="h-5 w-px" style={{ background: HAIR }} aria-hidden="true" />
            <span className="text-[14px] font-semibold" style={{ color: FAINT }}>Demo controls</span>
          </span>
          <span className="flex items-center gap-2">
            <Link to="/present" className="hidden px-3 text-[14px] font-semibold hover:opacity-70 sm:block">
              Walkthrough
            </Link>
            <Pill to="/patient">Open the app</Pill>
          </span>
        </nav>
      </div>

      <main className="mx-auto max-w-[1200px] px-6 pb-20 pt-[124px]">
        <p className="flex items-center gap-2 text-[14px] font-semibold">
          <span className="size-2 rounded-full" style={{ background: GOLD }} aria-hidden="true" />
          Not part of the product
        </p>
        <h1 className="mt-4 font-display text-[56px] font-normal leading-[1.08] tracking-[-0.015em]">Demo controls.</h1>
        <p className="mt-4 max-w-[64ch] text-[17px] leading-[28px]" style={{ color: SOFT }}>
          Switches for showing the prototype: which device, which fictional patient, what the next test reports, and a check of the
          camera before presenting. There is no server and no real patient data. Nothing here is seen by a patient.
        </p>

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          <WayIn title="Patient app" text={<>Mobile first. Shown as {patient.name}, a fictional person.</>}>
            <Pill to="/patient">
              Open the app <ArrowRight size={15} weight="bold" aria-hidden="true" />
            </Pill>
            <Pill to="/onboarding" tone="line">Start with the introduction</Pill>
          </WayIn>
          <WayIn title="Clinician portal" text="Desktop first. The worklist, each record, review flags and the provisional rules.">
            <Pill to="/clinician">
              Open the portal <ArrowRight size={15} weight="bold" aria-hidden="true" />
            </Pill>
            <Pill to={`/clinician/patients/${patient.id}`} tone="line">Open {patient.firstName}’s record</Pill>
          </WayIn>
          <WayIn title="Walkthrough" text="Five parts, full screen, for presenting: the app, the sensation test, movement, the results and the clinician view.">
            <Pill to="/present">
              Open the walkthrough <ArrowRight size={15} weight="bold" aria-hidden="true" />
            </Pill>
          </WayIn>
        </div>

        <SectionTitle note="Run the check on the machine you will present from. Only what is measured here is reported.">Before presenting</SectionTitle>
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="@container">
            <Preflight className="!rounded-[20px] !bg-white" />
          </div>
          <Group title="Presentation data" note="Starts the example data again from today, so every screen tells the same story.">
            <p className="text-[14px] leading-[22px]">
              The next sensation test reports level 4, after yesterday’s level 5. Sessions captured in the walkthrough are kept until
              it is reset.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  demoStore.reset('judge-demo');
                  done('Presentation data loaded.');
                }}
              >
                Load presentation data
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  demoStore.reset('default');
                  done('Example data reset.');
                }}
              >
                Reset example data
              </Button>
            </div>
            <p className="mt-3 text-[12.5px] leading-5" style={{ color: SOFT }}>
              {age > 0 ? `The example data was generated ${age} ${age === 1 ? 'day' : 'days'} ago. Either button re-anchors it on today.` : 'The example data is anchored on today.'}
            </p>
          </Group>
        </div>

        <SectionTitle note="Everything the simulated wearable does is saved and labelled as demonstration data.">The wearable and the data</SectionTitle>
        <div className="grid gap-5 lg:grid-cols-2">
          <Group title="Which device" note="A deliberate choice, kept for this tab. A failed Bluetooth connection never switches to the demonstration by itself.">
            <div className="flex flex-wrap items-center gap-3">
              <Segmented<DeviceSource> options={SOURCE_OPTIONS} value={device.source} onChange={device.chooseSource} label="Which device this app uses" size="sm" />
              <span className="text-[14px] font-semibold" aria-live="polite">
                {linkHeadline(device)}
                {device.connection === 'connected' && device.mode ? `, mode ${device.mode}` : ''}
              </span>
            </div>
            {hardware ? (
              <>
                <div className="mt-3 flex flex-wrap gap-2">
                  {device.connection === 'connected' ? (
                    <Button variant="outline" size="sm" onClick={device.disconnect}>
                      Disconnect
                    </Button>
                  ) : (
                    <Button variant="primary" size="sm" onClick={device.connect} disabled={device.connection === 'connecting' || blocked !== null}>
                      {device.connection === 'connecting' ? device.words.connecting : device.words.connect}
                    </Button>
                  )}
                  {device.connection === 'connecting' ? (
                    <Button variant="outline" size="sm" onClick={device.disconnect}>
                      Cancel
                    </Button>
                  ) : null}
                </div>
                {linkProblem && device.connection === 'disconnected' ? (
                  <p className="mt-3 text-[13.5px] leading-5" role="status">
                    <span className="font-semibold">{PROBLEM_COPY[linkProblem].title}</span>
                    {linkProblem === 'lost' ? ' ' : '. '}
                    {PROBLEM_COPY[linkProblem].body}
                  </p>
                ) : null}
                <p className="mt-3 text-[12.5px] leading-5" style={{ color: SOFT }}>
                  Needs Chrome or Edge on Windows or Android, on an https:// address or localhost. The wearable appears in the
                  browser’s list as {BLE_PROFILE.advertisedName}. The link belongs to this tab; results it reports are saved as
                  “Wearable” in the clinician record. Not yet verified against a physical board: see HARDWARE_INTEGRATION.md.
                </p>
              </>
            ) : (
              <p className="mt-3 text-[12.5px] leading-5" style={{ color: SOFT }}>
                A built-in stand-in for the wearable. Everything it produces is saved and labelled as demonstration data.
              </p>
            )}
          </Group>

          <Group title="Fictional patient" note="Who the patient app is shown as.">
            <div className="flex flex-wrap items-center gap-3">
              <select value={patient.id} onChange={(event) => demoStore.setActivePatient(event.target.value)} className={selectClass} aria-label="Active fictional patient">
                {state.patients.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} ({item.demoId})
                  </option>
                ))}
              </select>
              <span className={cx('rounded-full px-2.5 py-1 text-[12.5px] font-semibold', level === 'RED' ? 'bg-[#F8E3E1] text-[#8E2F2A]' : level === 'AMBER' ? 'bg-[#FCF1D2] text-[#7A5A10]' : 'bg-[#E2F1E7] text-[#1F6B3E]')}>
                {LEVEL_LABEL[level]}
              </span>
            </div>
          </Group>

          <Group title="Simulated device" note="Always labelled “Demo device” in the app. Disconnecting cancels a running test and is never auto-resumed.">
            {hardware ? (
              <p className="text-[14px] leading-[22px]">These controls act on the demonstration device only. Choose Demonstration above to use them.</p>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-[14px] font-semibold">
                  {device.connection === 'connected' ? 'Connected' : device.connection === 'connecting' ? 'Connecting' : 'Disconnected'}
                  {device.mode ? `, mode ${device.mode}` : ''}
                </span>
                {device.connection === 'connected' ? (
                  <Button variant="outline" size="sm" onClick={device.disconnect}>
                    Disconnect now
                  </Button>
                ) : (
                  <Button variant="outline" size="sm" onClick={device.connect} disabled={device.connection === 'connecting'}>
                    Reconnect
                  </Button>
                )}
              </div>
            )}
            <div className="mt-3">
              <Check checked={scenario.dropLinkOnNextTest} onChange={(value) => demoStore.setScenario({ dropLinkOnNextTest: value })}>
                Drop the connection 4 seconds into the next test (one time)
              </Check>
              <Check checked={scenario.driverFault} onChange={(value) => demoStore.setScenario({ driverFault: value })}>
                Answer START with <span className="font-mono text-[12.5px]">ERR,DRIVER</span> until switched off
              </Check>
            </div>
          </Group>

          <Group
            title="Next test"
            note={hardware ? 'Demonstration only. With the physical wearable connected, the firmware alone decides the result.' : 'Timed follows the firmware: the result is the level active when “I Feel It” is tapped.'}
          >
            <div className="flex flex-wrap items-center gap-3">
              <Segmented<'timed' | 'scripted'>
                options={[
                  { value: 'timed', label: 'Timed' },
                  { value: 'scripted', label: 'Scripted level' },
                ]}
                value={scripted === null ? 'timed' : 'scripted'}
                onChange={(value) => demoStore.setScenario({ result: value === 'timed' ? { kind: 'timed' } : { kind: 'scripted', level: scripted ?? 4 } })}
                label="How the next result is decided"
                size="sm"
              />
              {scripted !== null ? (
                <select value={scripted} onChange={(event) => demoStore.setScenario({ result: { kind: 'scripted', level: Number(event.target.value) as RehabLevel } })} className={selectClass} aria-label="Scripted level">
                  {REHAB_LEVELS.map((step) => (
                    <option key={step} value={step}>
                      Level {step}
                    </option>
                  ))}
                </select>
              ) : null}
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <span className="text-[13.5px]" style={{ color: SOFT }}>Speed</span>
              <Segmented<'1' | '6'>
                options={[
                  { value: '1', label: 'Firmware timing, 31 s' },
                  { value: '6', label: 'Fast preview, ×6' },
                ]}
                value={String(scenario.speed) as '1' | '6'}
                onChange={(value) => demoStore.setScenario({ speed: value === '6' ? 6 : 1 })}
                label="Test speed"
                size="sm"
              />
            </div>
            <p className="mt-2 text-[12.5px] leading-5" style={{ color: SOFT }}>Fast preview is for rehearsals only. To see “not felt”, start a test and don’t tap.</p>
          </Group>

          <Group title="Log a result for today" note="Adds a demonstration record without running the test. Never labelled as coming from the wearable.">
            <div className="flex flex-wrap items-center gap-2">
              <select value={logLevel} onChange={(event) => setLogLevel(Number(event.target.value) as RehabLevel)} className={selectClass} aria-label="Level to log">
                {REHAB_LEVELS.map((step) => (
                  <option key={step} value={step}>
                    Level {step}
                  </option>
                ))}
              </select>
              <Button variant="outline" size="sm" onClick={() => { demoStore.logScriptedResult(patient.id, { kind: 'FELT', level: logLevel }); done(`Felt at level ${logLevel} logged.`); }}>
                Felt
              </Button>
              <Button variant="outline" size="sm" onClick={() => { demoStore.logScriptedResult(patient.id, { kind: 'NO_FELT' }); done('Not-felt test logged.'); }}>
                Not felt
              </Button>
              <Button variant="outline" size="sm" onClick={() => { demoStore.logScriptedResult(patient.id, { kind: 'STOPPED' }); done('Cancelled test logged.'); }}>
                Cancelled
              </Button>
            </div>
          </Group>

          <Group title="Recovery history" note={`Replaces ${patient.firstName}’s test history with a pattern ending yesterday.`}>
            <ul className="divide-y" style={{ borderColor: HAIR }}>
              {(Object.keys(HISTORY_PRESET_LABEL) as HistoryPreset[]).map((preset) => (
                <li key={preset} className="flex items-center justify-between gap-4 py-2.5" style={{ borderColor: HAIR }}>
                  <span className="min-w-0">
                    <span className="block text-[14.5px] font-semibold leading-5">{HISTORY_PRESET_LABEL[preset].title}</span>
                    <span className="block text-[13px] leading-5" style={{ color: SOFT }}>{HISTORY_PRESET_LABEL[preset].detail}</span>
                  </span>
                  <Button variant="outline" size="sm" onClick={() => { demoStore.applyHistoryPreset(patient.id, preset); done('History replaced.'); }}>
                    Apply
                  </Button>
                </li>
              ))}
            </ul>
          </Group>

          <Group title="Trigger a provisional review flag" note={`Changes ${patient.firstName}’s records so that one rule is met.`}>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={() => { demoStore.simulateMissedTests(patient.id, 3); done('Last three days of tests removed.'); }}>
                Three missed tests
              </Button>
              <Button variant="outline" size="sm" onClick={() => { demoStore.simulateRisingReadings(patient.id); done('Rising readings written.'); }}>
                Two rising readings
              </Button>
              <Button variant="outline" size="sm" onClick={() => { demoStore.simulateCheckInTrigger(patient.id, 'skin'); done('Skin-issue check-in saved.'); }}>
                Skin issue check-in
              </Button>
              <Button variant="outline" size="sm" onClick={() => { demoStore.simulateCheckInTrigger(patient.id, 'pain'); done('Pain-increase check-in saved.'); }}>
                Pain increase check-in
              </Button>
              <Button variant="outline" size="sm" onClick={() => { demoStore.applyHistoryPreset(patient.id, 'plateau'); done('Flat history applied.'); }}>
                Flat for five weeks
              </Button>
              <Button variant="outline" size="sm" onClick={() => { demoStore.simulateMissedExercises(patient.id, 3); done('Last three days of exercises removed.'); }}>
                Three missed exercise days
              </Button>
              <Button variant="outline" size="sm" onClick={() => { demoStore.simulateMovementDecline(patient.id); done('Falling movement written.'); }}>
                Finger movement falling
              </Button>
            </div>
          </Group>

          <Group title="Where the data lives" note="No server, no account.">
            <p className="text-[14px] leading-[22px]">
              Everything is kept in this browser’s local storage. Tabs of the same browser stay in step. A phone and a laptop do{' '}
              <span className="font-semibold">not</span> share data: a test done on one will not appear on the other.
            </p>
          </Group>
        </div>

        <section className="mt-16" id="developer-panel">
          <button
            type="button"
            onClick={() => setShowLog((value) => !value)}
            aria-expanded={showLog}
            className="flex w-full items-center justify-between gap-4 border-t pt-6 text-left"
            style={{ borderColor: HAIR }}
          >
            <span>
              <span className="block font-display text-[26px] leading-8">Bluetooth log</span>
              <span className="mt-1 block text-[14.5px] leading-6" style={{ color: SOFT }}>
                Every command, notification and connection event, newest first. For developers; the patient screens never show it.
              </span>
            </span>
            <CaretDown size={20} weight="bold" className={cx('shrink-0 transition-transform', showLog && 'rotate-180')} aria-hidden="true" />
          </button>
          {showLog ? (
            <>
              <div className="mt-5 flex justify-end">
                <Button variant="outline" size="sm" onClick={() => demoStore.clearDeviceLog()}>
                  Clear log
                </Button>
              </div>
              <div className="on-dark quiet-scroll mt-3 max-h-[300px] overflow-y-auto rounded-[16px] bg-[#0C1528] px-5 py-4 font-mono text-[13px] leading-6 text-mist">
                {state.deviceLog.length === 0 ? (
                  <p>No messages yet. Open the patient app or run a test.</p>
                ) : (
                  <ul>
                    {[...state.deviceLog].reverse().map((entry, index) => (
                      <li key={`${entry.at}-${index}`} className="flex gap-4">
                        <span className="text-mist/60">{formatTime(entry.at)}</span>
                        <span className="w-10 shrink-0 text-mist/60">{entry.via === 'ble' ? 'BLE' : 'demo'}</span>
                        <span className="w-16 shrink-0">{entry.direction === 'app' ? 'app →' : entry.direction === 'device' ? '← device' : 'link'}</span>
                        <span className={entry.direction === 'device' ? 'text-mint' : 'text-white'}>{entry.text}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <dl className="mt-4 grid gap-x-8 gap-y-1 font-mono text-[12.5px] leading-6 sm:grid-cols-[max-content_minmax(0,1fr)]" style={{ color: SOFT }}>
                <dt>Expected device name</dt>
                <dd>
                  {BLE_PROFILE.advertisedName}
                  {hardware && device.connection === 'connected' ? ` (connected: ${device.label})` : ''}
                </dd>
                <dt>Service</dt>
                <dd>{BLE_PROFILE.serviceUuid}</dd>
                <dt>RX, app to device</dt>
                <dd>{BLE_PROFILE.rxWriteUuid} · write with response</dd>
                <dt>TX, device to app</dt>
                <dd>{BLE_PROFILE.txNotifyUuid} · notify</dd>
              </dl>
            </>
          ) : null}
        </section>
      </main>

      <footer className="border-t px-6 py-8" style={{ borderColor: HAIR }}>
        <div className="mx-auto flex max-w-[1200px] items-center text-[13px]">
          <span className="flex items-center gap-2 font-semibold">
            <BridgeMark className="!h-4 !w-6" /> Ntact research prototype. Not a medical device. Fictional data.
          </span>
        </div>
      </footer>
    </div>
  );
}
