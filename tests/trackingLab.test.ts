/**
 * The tracking lab's scoring, on synthetic sequences where the answer is known.
 */
import { describe, expect, it } from 'vitest';
import { analyse, trackerConfig } from '../src/lab/analyse';
import { optionsTag } from '../src/lab/extract';
import { DEFAULT_LANDMARKER_OPTIONS } from '../src/camera/landmarker';
import { repetitionKeys, synthesise } from '../src/tracking/recording';
import { DEFAULT_TRACKER } from '../src/tracking/tracker';

const fists = synthesise(repetitionKeys({ side: 'right', from: 'open', to: 'fist', reps: 3, move: 0.35, hold: 1, rest: 1 }), { noise: 0.004, seed: 7 });

describe('tracking lab scoring', () => {
  it('fills in the defaults for any setting not overridden', () => {
    const config = trackerConfig({ stabiliser: { maxShapeSpeed: 40 } });
    expect(config.stabiliser.maxShapeSpeed).toBe(40);
    expect(config.stabiliser.image).toEqual(DEFAULT_TRACKER.stabiliser.image);
    expect(config.quality).toEqual(DEFAULT_TRACKER.quality);
  });

  it('reports a clean synthetic sequence as seen and tracked throughout', () => {
    const { metrics } = analyse(fists);
    expect(metrics.frames).toBe(fists.frames.length);
    expect(metrics.detected).toBe(1);
    expect(metrics.status.lost).toBe(0);
    expect(metrics.multiHand).toBe(0);
  });

  it('measures smoothing: drawn landmarks move less than raw ones when still, and trail them when moving', () => {
    const { metrics } = analyse(fists);
    expect(metrics.stillJitter).not.toBeNull();
    expect(metrics.rawStillJitter).not.toBeNull();
    expect(metrics.stillJitter!).toBeLessThan(metrics.rawStillJitter!);
    expect(metrics.lagMs).not.toBeNull();
    expect(metrics.lagMs!).toBeGreaterThanOrEqual(0);
  });

  it('shows heavier smoothing as more lag', () => {
    const light = analyse(fists).metrics.lagMs!;
    const heavy = analyse(fists, { stabiliser: { image: { minCutoff: 0.3, beta: 0.2, derivativeCutoff: 1 } } }).metrics.lagMs!;
    expect(heavy).toBeGreaterThan(light);
  });

  it('counts a one-frame glitch as a rejected jump', () => {
    const glitchy = synthesise(repetitionKeys({ side: 'right', from: 'open', to: 'fist', reps: 1 }), { seed: 3, glitches: [2] });
    expect(analyse(glitchy).metrics.rejected).toBeGreaterThanOrEqual(1);
  });

  it('keeps every frame of a quick fist and a quick opening (0.1 s each way)', () => {
    const quick = synthesise(repetitionKeys({ side: 'right', from: 'open', to: 'fist', reps: 4, move: 0.1, hold: 0.6, rest: 0.6, lead: 1 }), { noise: 0.006, seed: 11 });
    const { metrics } = analyse(quick);
    expect(metrics.rejected).toBe(0);
    expect(metrics.status.holding).toBe(0);
    // The old limit threw these frames away: the drawn hand froze, then snapped.
    expect(analyse(quick, { stabiliser: { maxShapeSpeed: 18 } }).metrics.rejected).toBeGreaterThan(5);
  });

  it('names model options in file names', () => {
    expect(optionsTag(DEFAULT_LANDMARKER_OPTIONS)).toBe('h1-d50-p50-t50');
  });
});
