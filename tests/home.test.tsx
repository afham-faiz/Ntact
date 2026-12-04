/**
 * The home page, the dev page and the 3D hand's poses. The hand itself needs WebGL, which
 * jsdom does not have: there the figure keeps its label and draws nothing.
 */
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { MOVE_SECONDS, POSES, digitBonePattern, mixPoses, moveProgress, poseAt } from '../src/components/hand3d/poses';
import { DeviceProvider } from '../src/app/DeviceContext';
import { ToastProvider } from '../src/components/Toast';
import { demoStore } from '../src/demo/store';
import { MockDeviceAdapter } from '../src/devices/MockDeviceAdapter';
import { DevPage } from '../src/features/dev/DevPage';
import { HomePage } from '../src/features/home/HomePage';

beforeEach(() => {
  demoStore.reset('default');
});

describe('home', () => {
  it('leads to the patient app, the clinician portal and the walkthrough, and only quietly to dev', () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    );
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Recovery after a fingertip nerve injury, followed at home.');
    expect(screen.getAllByRole('link', { name: 'Open the patient app' })[0]).toHaveAttribute('href', '/patient');
    expect(screen.getAllByRole('link', { name: 'Open the clinician portal' })[0]).toHaveAttribute('href', '/clinician');
    expect(screen.getByRole('link', { name: 'Five-minute walkthrough' })).toHaveAttribute('href', '/present');
    expect(screen.getByRole('link', { name: 'Dev' })).toHaveAttribute('href', '/dev');
    expect(screen.queryByRole('link', { name: /demo controls/i })).not.toBeInTheDocument();
  });

  it('says its values are illustrative and its patients fictional, and calls camera angles estimates', () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    );
    expect(screen.getByText('Values on this page are illustrative.')).toBeInTheDocument();
    expect(screen.getByText('Camera estimate')).toBeInTheDocument();
    expect(screen.getByText(/fictional patients/)).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/diagnos(e|tic)|validated|proven/i);
  });

  it('describes each 3D hand for screen readers', () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    );
    const figures = screen.getAllByRole('img').filter((figure) => /hand/i.test(figure.getAttribute('aria-label') ?? ''));
    expect(figures.length).toBe(3);
    for (const figure of figures) expect(figure.getAttribute('aria-label')).toMatch(/Illustration\.$/);
  });

  it('moves the bar out of the way while scrolling down, and brings it back on the way up', async () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    );
    const bar = () => screen.getByRole('navigation', { name: 'Ntact' }).parentElement!;
    const scrollTo = async (y: number) => {
      Object.defineProperty(window, 'scrollY', { value: y, configurable: true });
      window.dispatchEvent(new Event('scroll'));
      await act(() => new Promise<void>((done) => requestAnimationFrame(() => done())));
    };
    expect(bar()).not.toHaveAttribute('data-hidden');
    await scrollTo(400);
    await scrollTo(800);
    expect(bar()).toHaveAttribute('data-hidden');
    await scrollTo(700);
    expect(bar()).not.toHaveAttribute('data-hidden');
    await scrollTo(900);
    await scrollTo(40);
    expect(bar()).not.toHaveAttribute('data-hidden');
    Object.defineProperty(window, 'scrollY', { value: 0, configurable: true });
  });

  it('shows the worklist from the prototype’s own patients, most urgent first', () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    );
    const names = demoStore.getState().patients.map((patient) => patient.name);
    const list = screen.getByText('Ordered by what needs review').parentElement!.querySelector('ul')!;
    const rows = within(list).getAllByRole('listitem');
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) expect(names.some((name) => row.textContent?.includes(name))).toBe(true);
    const order = { 'Same-day review': 0, 'Review soon': 1, 'No current review trigger': 2 } as const;
    const levels = rows.map((row) => Object.entries(order).find(([label]) => row.textContent?.includes(label))![1]);
    expect([...levels].sort()).toEqual(levels);
  });
});

describe('dev', () => {
  it('leads to the app, the portal and the walkthrough, has no judge demo, and keeps the Bluetooth log behind a toggle', () => {
    const adapter = new MockDeviceAdapter({
      getDevice: () => demoStore.getState().device,
      setDevice: (device) => demoStore.setDevice(device),
      getScenario: () => demoStore.getState().scenario,
      clearDropLink: () => demoStore.setScenario({ dropLinkOnNextTest: false }),
      log: (entry) => demoStore.logDevice({ ...entry, via: 'mock' }),
      subscribe: (listener) => demoStore.subscribe(listener),
    });
    render(
      <MemoryRouter>
        <DeviceProvider adapter={adapter}>
          <ToastProvider>
            <DevPage />
          </ToastProvider>
        </DeviceProvider>
      </MemoryRouter>,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Dev.' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Open the walkthrough/ })).toHaveAttribute('href', '/present');
    expect(screen.getByRole('region', { name: 'Preflight check' })).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/judge|six-scene/i);
    expect(screen.queryByRole('button', { name: 'Clear log' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Bluetooth log/ }));
    expect(screen.getByRole('button', { name: 'Clear log' })).toBeInTheDocument();
  });
});

describe('3D hand poses', () => {
  it('moves between poses smoothly and holds each one', () => {
    const steps = [
      { pose: 'open', hold: 1 },
      { pose: 'fist', hold: 1 },
    ] as const;
    // Starts moving from the last pose (open, here) to the first.
    expect(poseAt(steps, MOVE_SECONDS + 0.5)).toEqual(POSES.open);
    const halfway = poseAt(steps, MOVE_SECONDS + 1 + MOVE_SECONDS / 2);
    expect(halfway.fingers.index.pip).toBeGreaterThan(0);
    expect(halfway.fingers.index.pip).toBeLessThan(POSES.fist.fingers.index.pip);
    expect(poseAt(steps, 2 * MOVE_SECONDS + 1.5)).toEqual(POSES.fist);
    // And loops.
    const period = 2 * MOVE_SECONDS + 2;
    expect(poseAt(steps, period + MOVE_SECONDS + 0.5)).toEqual(POSES.open);
  });

  it('closes the fingers before the thumb wraps over them, and lets the thumb go first when opening', () => {
    for (const k of [0.2, 0.4, 0.6, 0.8]) {
      const closing = moveProgress(k, true);
      expect(closing.thumb).toBeLessThan(closing.fingers);
      const opening = moveProgress(k, false);
      expect(opening.thumb).toBeGreaterThan(opening.fingers);
    }
    // While the thumb is still well short of the fist, the fingers are nearly closed.
    const closing = moveProgress(0.7, true);
    expect(closing.thumb).toBeLessThan(0.4);
    expect(closing.fingers).toBeGreaterThan(0.95);
    // Opening from a fist, the thumb is clear before the fingers start to straighten.
    const steps = [
      { pose: 'fist', hold: 1 },
      { pose: 'open', hold: 1 },
    ] as const;
    const early = poseAt(steps, MOVE_SECONDS + 1 + MOVE_SECONDS * 0.25);
    expect(early.fingers.index.pip).toBeCloseTo(POSES.fist.fingers.index.pip, 5);
    expect(Math.abs(early.thumb.mcp)).toBeLessThan(POSES.fist.thumb.mcp);
  });

  it('mixes joint by joint', () => {
    const mixed = mixPoses(POSES.open, POSES.hook, 0.25);
    expect(mixed.fingers.middle.pip).toBeCloseTo(POSES.hook.fingers.middle.pip * 0.25, 5);
    expect(mixed.fingers.middle.mcp).toBe(0);
  });

  it('names the model’s bones for each digit, the little finger as the pinky', () => {
    expect(digitBonePattern('little').test('pinky-finger-phalanx-distal')).toBe(true);
    expect(digitBonePattern('index').test('index-finger-metacarpal')).toBe(false);
    expect(digitBonePattern('thumb').test('thumb-tip')).toBe(true);
  });
});
