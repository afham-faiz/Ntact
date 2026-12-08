/**
 * Every line a session can say aloud. The engine's feedback comes from a fixed
 * set of sentences, so they can be recorded in advance with a natural voice and
 * played back on the device, with nothing sent anywhere during a session.
 *
 * `scripts/voice/generate.mjs` records whatever is listed here; a test checks
 * that every line has a recording, so a new or reworded cue is never silent.
 */
import { ASSESSMENT_ORDER, DEFINITIONS, viewAdvice } from '../../assessment/definitions';
import { COACHING, QUALITY_GUIDANCE } from '../../assessment/engine';
import type { CameraSetup } from '../../assessment/types';
import { LONG_FINGERS } from '../../tracking/geometry';

const SETUPS: readonly CameraSetup[] = ['laptop', 'phone-propped', 'phone-held', 'phone-assisted'];

export function voiceLines(): string[] {
  const lines = new Set<string>([
    'All repetitions recorded',
    'Paused',
    'Starting position found. Hold it',
    ...Object.values(QUALITY_GUIDANCE),
    ...Object.values(COACHING),
  ]);
  for (const id of ASSESSMENT_ORDER) {
    const definition = DEFINITIONS[id];
    const { cues } = definition;
    for (const line of [cues.start, cues.move, cues.hold, cues.release, `Recorded. ${cues.release}`]) lines.add(line);
    for (const criterion of definition.target) if (criterion.hint) lines.add(criterion.hint);
    for (const finger of LONG_FINGERS) {
      for (const setup of SETUPS) {
        const advice = viewAdvice(definition, finger, setup);
        lines.add(advice);
        lines.add(`The joints being assessed are hidden. ${advice}`);
      }
    }
  }
  return [...lines];
}

/** The file a line is recorded in: a short, stable name made from its words. */
export function voiceFileOf(line: string): string {
  let hash = 2166136261;
  for (let index = 0; index < line.length; index += 1) {
    hash ^= line.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  const slug = line
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
  return `${slug}-${(hash >>> 0).toString(36)}.mp3`;
}
