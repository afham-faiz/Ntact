/**
 * Spoken instructions: every line the engine can say is on the list to record,
 * a recorded line plays from its file, and anything without a recording falls
 * back to the device voice.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ASSESSMENT_ORDER, DEFINITIONS } from '../src/assessment/definitions';
import { COACHING, QUALITY_GUIDANCE } from '../src/assessment/engine';
import { voiceFileOf, voiceLines } from '../src/features/movement/voiceLines';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe('the lines to record', () => {
  it('include every cue, correction and coaching line, each with its own file', () => {
    const lines = voiceLines();
    for (const id of ASSESSMENT_ORDER) {
      const { cues } = DEFINITIONS[id];
      for (const line of [cues.start, cues.move, cues.hold, cues.release, `Recorded. ${cues.release}`]) expect(lines).toContain(line);
    }
    for (const line of [...Object.values(QUALITY_GUIDANCE), ...Object.values(COACHING)]) expect(lines).toContain(line);
    const files = lines.map(voiceFileOf);
    expect(new Set(files).size).toBe(files.length);
    expect(voiceFileOf('Hold it there')).toBe(voiceFileOf('Hold it there'));
    expect(voiceFileOf('Hold it there')).toMatch(/^hold-it-there-[a-z0-9]+\.mp3$/);
  });

  it('never tell people the tracking is unsteady', () => {
    expect(voiceLines().some((line) => /unsteady|brighter/i.test(line))).toBe(false);
  });

  it('are all recorded, when this folder has recordings', () => {
    const dir = join(__dirname, '..', 'public', 'voice');
    const manifestFile = join(dir, 'manifest.json');
    if (!existsSync(manifestFile)) return;
    const manifest = JSON.parse(readFileSync(manifestFile, 'utf8')) as { lines: Record<string, string> };
    for (const line of voiceLines()) {
      expect(manifest.lines[line], line).toBeTruthy();
      expect(existsSync(join(dir, manifest.lines[line])), line).toBe(true);
    }
  });
});

describe('speaking', () => {
  it('plays the recording of a line, and uses the device voice for one without', async () => {
    const played: string[] = [];
    const spoken: string[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: true, json: async () => ({ voice: 'test', lines: { 'Hold it there': 'hold-it-there.mp3' } }) })),
    );
    vi.stubGlobal(
      'Audio',
      class {
        constructor(public src: string) {
          played.push(src);
        }
        play() {
          return Promise.resolve();
        }
        pause() {}
        addEventListener() {}
      },
    );
    vi.stubGlobal('speechSynthesis', { cancel: () => undefined, speak: (utterance: { text: string }) => spoken.push(utterance.text) });
    vi.stubGlobal(
      'SpeechSynthesisUtterance',
      class {
        lang = '';
        rate = 1;
        constructor(public text: string) {}
      },
    );
    const { Cues } = await import('../src/features/movement/cues');
    const cues = new Cues();
    cues.voice = true;
    await new Promise((resolve) => setTimeout(resolve, 0));
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
    cues.say('Hold it there');
    expect(played).toEqual(['/voice/hold-it-there.mp3']);
    // While a line is being said, the session knows how long it has left.
    expect(cues.remainingSpeechMs()).toBeGreaterThan(500);

    // Lines that arrive meanwhile wait: the first is never cut off, and only the newest is said next.
    cues.say('An older line');
    cues.say('Something never recorded');
    expect(spoken).toEqual([]);
    expect(cues.remainingSpeechMs()).toBeGreaterThan(2000);
    vi.advanceTimersByTime(3000);
    expect(spoken).toEqual(['Something never recorded']);
    expect(played).toEqual(['/voice/hold-it-there.mp3']);
    vi.useRealTimers();
  });

  it('keeps the screen up until the last line has been said, within limits', async () => {
    const { finishDelayMs } = await import('../src/features/movement/liveRun');
    expect(finishDelayMs(0)).toBe(900);
    expect(finishDelayMs(1800)).toBe(2250);
    expect(finishDelayMs(20_000)).toBe(4000);
  });
});
