import { assistStateOf, useDevice, type AssistState } from '../../app/DeviceContext';
import { useActivePatient } from '../../app/hooks';
import { HandPicture } from '../../components/hand3d/HandPicture';
import { Button, Card, Spinner, cx } from '../../components/ui';
import { Screen, TopBar } from './PatientShell';

const HEADLINE: Record<AssistState, string> = {
  on: 'Touch feedback enabled',
  paused: 'Touch Assist is paused',
  testing: 'Paused for the sensation test',
  offline: '{Device} {offline}',
  checking: 'Checking the {device}',
  changing: 'Waiting for the {device}',
};

const DETAIL: Record<AssistState, string> = {
  on: 'When your fingertip senses pressure, the wearable gives feedback at your wrist.',
  paused: 'The wearable is idle, so it gives no feedback at your wrist until you turn Touch Assist back on.',
  testing: 'Touch Assist and the sensation test can’t run at the same time. Turn Touch Assist back on when you have finished testing.',
  offline:
    'With the current firmware the wearable stops giving feedback when the connection drops. Reconnect, then turn Touch Assist back on.',
  checking: 'Asking the {device} which mode it is in.',
  changing: 'The mode changes once the {device} confirms it.',
};

/** The status over the picture: gold when on, quiet otherwise. */
const STATE_WORD: Record<AssistState, { word: string; on: boolean }> = {
  on: { word: 'On', on: true },
  paused: { word: 'Paused', on: false },
  testing: { word: 'Paused', on: false },
  offline: { word: 'Unavailable', on: false },
  checking: { word: 'Checking', on: false },
  changing: { word: 'Updating', on: false },
};

const STEPS = [
  'A sensor in the sleeve notices pressure at your fingertip.',
  'The wearable answers with taps at your wrist: slow taps for a light touch, quicker taps for a firmer one, and a steady buzz when you press hard.',
  'All of this happens inside the wearable. The app only switches the mode on or off.',
];

export function AssistScreen() {
  const patient = useActivePatient();
  const device = useDevice();
  const state = assistStateOf(device);
  const on = state === 'on';
  const busy = state === 'changing' || state === 'checking';
  const fingerName = patient.finger === 'thumb' ? 'thumb' : `${patient.finger} finger`;
  /** Names the device the app is actually set to use, so the demonstration is never described as hardware. */
  const worded = (text: string) =>
    text
      .replace('{Device}', device.words.Name)
      .replace('{device}', device.words.name)
      .replace('{offline}', device.simulated ? 'disconnected' : 'not connected');

  return (
    <Screen header={<TopBar title="Touch Assist" back="/patient" />}>
      <figure>
        <HandPicture
          hand={patient.hand}
          finger={patient.finger}
          tone="dark"
          yaw={-12}
          sway={on}
          className="h-[300px] rounded-feature"
          label={`A ${patient.hand} hand seen from the palm, the ${fingerName} in gold where the sensor sleeve sits`}
        >
          <div className="absolute left-4 top-4">
            <span
              className={cx(
                'inline-flex h-7 items-center rounded-full px-3 text-[13px] font-semibold leading-none',
                STATE_WORD[state].on ? 'bg-[#FCF1D2] text-ink' : 'bg-white/12 text-white/85',
              )}
            >
              {STATE_WORD[state].word}
            </span>
          </div>
        </HandPicture>
        <figcaption className="mt-2.5 flex items-baseline justify-between gap-4 px-1 text-[13px] leading-5 text-ink-soft">
          <span>The sleeve on your {fingerName} senses pressure. You feel it at the wrist.</span>
          <span className="shrink-0 text-ink-faint">Illustration</span>
        </figcaption>
      </figure>

      <div className="mt-5" aria-live="polite">
        <h2 className="display text-[24px] leading-8 text-ink">{worded(HEADLINE[state])}</h2>
        <p className="mt-1.5 text-[15.5px] leading-6 text-ink-soft">{worded(DETAIL[state])}</p>
      </div>

      <div className="mt-4 space-y-2.5">
        {state === 'offline' ? (
          <>
            <Button variant="primary" size="lg" block onClick={device.connect} disabled={device.connection === 'connecting'}>
              {device.connection === 'connecting' ? (
                <>
                  <Spinner /> {device.words.connecting}
                </>
              ) : (
                device.words.connect
              )}
            </Button>
            <Button variant="outline" size="lg" block disabled>
              Enable Touch Assist
            </Button>
          </>
        ) : on ? (
          <Button variant="outline" size="lg" block onClick={device.pauseAssist}>
            Pause Touch Assist
          </Button>
        ) : (
          <Button variant="primary" size="lg" block onClick={device.enableAssist} disabled={busy}>
            {busy ? (
              <>
                <Spinner /> One moment
              </>
            ) : (
              'Enable Touch Assist'
            )}
          </Button>
        )}
      </div>

      <Card className="mt-6 p-5">
        <h2 className="text-[17px] font-bold leading-6 tracking-[-0.015em] text-ink">How it works</h2>
        <ol className="mt-3.5 space-y-3.5">
          {STEPS.map((step, index) => (
            <li key={step} className="flex gap-3 text-[14.5px] leading-[22px] text-ink">
              <span className="nums w-4 shrink-0 font-bold text-ink-faint">{index + 1}</span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      </Card>
    </Screen>
  );
}
