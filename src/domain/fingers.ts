/**
 * Which fingers were injured.
 *
 * A person can have any number of injured fingers: one, several, all five, or none
 * marked (for example while the team is still deciding). That is kept apart from
 * `Patient.finger`, the one finger the wearable's sleeve is on, because the
 * sensation hardware tests one fingertip at a time.
 *
 * Records saved before this existed have no list; for them the sleeve finger is
 * taken to be the injured one, which is what the app assumed until then.
 */
import type { Finger, Patient } from './types';

export const ALL_FINGERS: readonly Finger[] = ['thumb', 'index', 'middle', 'ring', 'little'];

const NAME: Record<Finger, string> = { thumb: 'thumb', index: 'index', middle: 'middle', ring: 'ring', little: 'little' };

/** In hand order, thumb first, no repeats. */
export function orderFingers(fingers: readonly Finger[]): Finger[] {
  return ALL_FINGERS.filter((finger) => fingers.includes(finger));
}

/** The injured fingers, in hand order. Empty when none are marked. */
export function injuredFingersOf(patient: Pick<Patient, 'finger' | 'injuredFingers'>): Finger[] {
  return patient.injuredFingers ? orderFingers(patient.injuredFingers) : [patient.finger];
}

/**
 * The same list with the sleeve finger first when it is one of them, so whatever
 * centres on "the" injured finger (a read-out, a one-finger assessment) starts there.
 */
export function injuredSleeveFirst(patient: Pick<Patient, 'finger' | 'injuredFingers'>): Finger[] {
  const injured = injuredFingersOf(patient);
  return injured.includes(patient.finger) ? [patient.finger, ...injured.filter((finger) => finger !== patient.finger)] : injured;
}

/**
 * In words, for a sentence: "the index finger", "the index and middle fingers",
 * "the thumb and index finger", "all five fingers", "no finger marked".
 */
export function injuredWords(fingers: readonly Finger[]): string {
  const ordered = orderFingers(fingers);
  if (ordered.length === 0) return 'no finger marked';
  if (ordered.length === ALL_FINGERS.length) return 'all five fingers';
  const long = ordered.filter((finger) => finger !== 'thumb').map((finger) => NAME[finger]);
  const thumb = ordered.includes('thumb');
  const list = (items: string[]) => (items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);
  if (long.length === 0) return 'the thumb';
  const fingersPart = `${list(long)} finger${long.length > 1 ? 's' : ''}`;
  return thumb ? `the thumb and ${fingersPart}` : `the ${fingersPart}`;
}

/** Short, for a label: "Index, middle", "All five", "None marked". */
export function injuredShort(fingers: readonly Finger[]): string {
  const ordered = orderFingers(fingers);
  if (ordered.length === 0) return 'None marked';
  if (ordered.length === ALL_FINGERS.length) return 'All five';
  return ordered.map((finger, index) => (index === 0 ? NAME[finger][0].toUpperCase() + NAME[finger].slice(1) : NAME[finger])).join(', ');
}
