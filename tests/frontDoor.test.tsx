/**
 * The /demo front door and the 3D hand's poses. The hand itself needs WebGL, which
 * jsdom does not have: there the figure keeps its label and draws nothing.
 */
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { MOVE_SECONDS, POSES, digitBonePattern, mixPoses, poseAt } from '../src/components/hand3d/poses';
import { demoStore } from '../src/demo/store';
import { FrontDoor } from '../src/features/front/FrontDoor';

beforeEach(() => {
  demoStore.reset('default');
});

describe('front door', () => {
  it('leads to the patient app, the clinician portal, the walkthrough and the demo controls', () => {
    render(
      <MemoryRouter>
        <FrontDoor />
      </MemoryRouter>,
    );
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Recovery after a fingertip nerve injury, followed at home.');
    expect(screen.getAllByRole('link', { name: 'Open the patient app' })[0]).toHaveAttribute('href', '/patient');
    expect(screen.getAllByRole('link', { name: 'Open the clinician portal' })[0]).toHaveAttribute('href', '/clinician');
    expect(screen.getByRole('link', { name: 'Five-minute walkthrough' })).toHaveAttribute('href', '/present');
    expect(screen.getByRole('link', { name: 'Demo controls' })).toHaveAttribute('href', '/demo/controls');
  });

  it('says its values are illustrative and its patients fictional, and calls camera angles estimates', () => {
    render(
      <MemoryRouter>
        <FrontDoor />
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
        <FrontDoor />
      </MemoryRouter>,
    );
    const figures = screen.getAllByRole('img').filter((figure) => /hand/i.test(figure.getAttribute('aria-label') ?? ''));
    expect(figures.length).toBe(3);
    for (const figure of figures) expect(figure.getAttribute('aria-label')).toMatch(/Illustration\.$/);
  });

  it('shows the worklist from the prototype’s own patients, most urgent first', () => {
    render(
      <MemoryRouter>
        <FrontDoor />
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

describe('3D hand poses', () => {
  it('moves between poses smoothly and holds each one', () => {
    const steps = [
      { pose: 'open', hold: 1 },
      { pose: 'fist', hold: 1 },
    ] as const;
    // Starts moving from the last pose (open, here) to the first.
    expect(poseAt(steps, MOVE_SECONDS + 0.5)).toEqual(POSES.open);
    const halfway = poseAt(steps, MOVE_SECONDS + 1 + MOVE_SECONDS / 2);
    expect(halfway.fingers.index.pip).toBeCloseTo(POSES.fist.fingers.index.pip / 2, 5);
    expect(poseAt(steps, 2 * MOVE_SECONDS + 1.5)).toEqual(POSES.fist);
    // And loops.
    const period = 2 * MOVE_SECONDS + 2;
    expect(poseAt(steps, period + MOVE_SECONDS + 0.5)).toEqual(POSES.open);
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
