/**
 * Changes from the December clinical review: injured fingers (any number, all or
 * none), the triage names clinicians use, the tendon-gliding names, and progress
 * reports offered beside the dashboard.
 */
import { fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { DEFINITIONS, resolveAssessment } from '../src/assessment/definitions';
import { FingerPicker } from '../src/components/FingerPicker';
import { highlightedDigits } from '../src/components/hand3d/rig';
import { demoStore } from '../src/demo/store';
import { ALL_FINGERS, injuredFingersOf, injuredShort, injuredSleeveFirst, injuredWords } from '../src/domain/fingers';
import { LEVEL_LABEL } from '../src/domain/triage';
import type { Finger } from '../src/domain/types';
import { ReportsPage } from '../src/features/clinician/ReportsPage';
import { injuredSite } from '../src/features/clinician/parts';

beforeEach(() => {
  demoStore.reset('default');
});

describe('injured fingers', () => {
  it('falls back to the sleeve finger on records saved before the list existed', () => {
    expect(injuredFingersOf({ finger: 'ring' })).toEqual(['ring']);
    expect(injuredFingersOf({ finger: 'ring', injuredFingers: [] })).toEqual([]);
    expect(injuredFingersOf({ finger: 'ring', injuredFingers: ['little', 'index'] })).toEqual(['index', 'little']);
  });

  it('puts the sleeve finger first when it is one of them', () => {
    expect(injuredSleeveFirst({ finger: 'ring', injuredFingers: ['index', 'ring'] })).toEqual(['ring', 'index']);
    expect(injuredSleeveFirst({ finger: 'thumb', injuredFingers: ['index', 'middle'] })).toEqual(['index', 'middle']);
  });

  it('says one, several, all or none in plain words', () => {
    expect(injuredWords(['index'])).toBe('the index finger');
    expect(injuredWords(['middle', 'index'])).toBe('the index and middle fingers');
    expect(injuredWords(['thumb', 'index'])).toBe('the thumb and index finger');
    expect(injuredWords([...ALL_FINGERS])).toBe('all five fingers');
    expect(injuredWords([])).toBe('no finger marked');
    expect(injuredShort([])).toBe('None marked');
    expect(injuredSite({ hand: 'left', finger: 'middle', injuredFingers: ['middle', 'ring'] })).toBe('Left middle and ring fingers');
    expect(injuredSite({ hand: 'right', finger: 'index', injuredFingers: [] })).toBe('Right hand, no finger marked');
  });

  it('lights any number of digits on the 3D hand', () => {
    expect(highlightedDigits(null)).toEqual([]);
    expect(highlightedDigits('index')).toEqual(['index']);
    expect(highlightedDigits(['ring', 'little'])).toEqual(['ring', 'little']);
  });

  it('centres an assessment on the first injured long finger, and carries the whole list into the session setup', () => {
    const setup = resolveAssessment('composite-fist', ['thumb', 'ring', 'little']);
    expect(setup.focus).toBe('ring');
    expect(setup.injured).toEqual(['thumb', 'ring', 'little']);
    const none = resolveAssessment('composite-fist', []);
    expect(none.focus).toBe('index');
    expect(none.injured).toEqual([]);
    // A clinician's choice of finger still wins.
    expect(resolveAssessment('digit-flexion', ['ring'], { finger: 'middle' }).focus).toBe('middle');
  });

  it('is saved from the profile, and seeded patients can have more than one', () => {
    demoStore.updateProfile('p-maya', { injuredFingers: ['index', 'middle'] });
    const maya = demoStore.getState().patients.find((patient) => patient.id === 'p-maya');
    expect(maya && injuredFingersOf(maya)).toEqual(['index', 'middle']);
    const tomas = demoStore.getState().patients.find((patient) => patient.id === 'p-tomas');
    expect(tomas && injuredFingersOf(tomas)).toEqual(['middle', 'ring']);
  });

  it('lets a person pick any number, all five, or none', () => {
    function Harness() {
      const [value, setValue] = useState<Finger[]>(['index']);
      return <FingerPicker value={value} onChange={setValue} label="Injured fingers" />;
    }
    render(<Harness />);
    const group = screen.getByRole('group', { name: 'Injured fingers' });
    fireEvent.click(within(group).getByRole('checkbox', { name: 'Ring' }));
    expect(within(group).getByRole('checkbox', { name: 'Index' })).toHaveAttribute('aria-checked', 'true');
    expect(within(group).getByRole('checkbox', { name: 'Ring' })).toHaveAttribute('aria-checked', 'true');
    fireEvent.click(within(group).getByRole('button', { name: 'All five' }));
    expect(within(group).getAllByRole('checkbox').every((box) => box.getAttribute('aria-checked') === 'true')).toBe(true);
    fireEvent.click(within(group).getByRole('button', { name: 'None' }));
    expect(within(group).getAllByRole('checkbox').every((box) => box.getAttribute('aria-checked') === 'false')).toBe(true);
    expect(screen.getByText('No finger marked.')).toBeInTheDocument();
  });
});

describe('names', () => {
  it('uses the triage names clinicians asked for', () => {
    expect(LEVEL_LABEL).toEqual({ RED: 'Urgent review', AMBER: 'Review soon', GREEN: 'Routine follow-up' });
  });

  it('gives each movement the name hand-therapy leaflets use, with its other names', () => {
    expect(DEFINITIONS['composite-fist'].title).toBe('Full fist');
    expect(DEFINITIONS['composite-fist'].alsoCalled).toMatch(/composite fist/);
    expect(DEFINITIONS['hook-fist'].alsoCalled).toMatch(/intrinsic-minus/);
    expect(DEFINITIONS.tabletop.alsoCalled).toMatch(/intrinsic-plus/);
  });
});

describe('progress reports', () => {
  it('is offered as a proposal beside the dashboard, built from the same rules, and sends nothing', () => {
    render(
      <MemoryRouter>
        <ReportsPage />
      </MemoryRouter>,
    );
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Progress reports, without logging in');
    expect(screen.getByText(/Proposed option/)).toBeInTheDocument();
    expect(screen.getByText(/We want to hear from you/)).toBeInTheDocument();
    expect(screen.getByText(/Nothing is sent from this prototype/)).toBeInTheDocument();
    const report = screen.getByRole('article', { name: 'Sample progress report' });
    expect(within(report).getByRole('heading', { name: 'Needs a decision' })).toBeInTheDocument();
    expect(within(report).getByRole('heading', { name: 'Routine follow-up' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: 'Every 4 weeks' }));
    expect(within(report).getByText(/ to .* · \d+ patients/)).toBeInTheDocument();
  });
});
