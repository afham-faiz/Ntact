/**
 * Choose the injured fingers: any number of them, all five, or none.
 *
 * Each finger is a toggle (a checkbox, to assistive technology), and two quick
 * choices sit beside them: "All five" and "None". Used by the patient's
 * onboarding and by the clinician's setup, so both say the same thing.
 */
import { Check } from '@phosphor-icons/react';
import { ALL_FINGERS, orderFingers } from '../domain/fingers';
import type { Finger } from '../domain/types';
import { Tip } from './Tip';
import { cx } from './ui';

const LABEL: Record<Finger, string> = { thumb: 'Thumb', index: 'Index', middle: 'Middle', ring: 'Ring', little: 'Little' };

export function FingerPicker({
  value,
  onChange,
  label,
  size = 'md',
  className,
}: {
  value: readonly Finger[];
  onChange(next: Finger[]): void;
  /** Read out for the group, e.g. "Injured fingers". */
  label: string;
  size?: 'sm' | 'md';
  className?: string;
}) {
  const all = value.length === ALL_FINGERS.length;
  const none = value.length === 0;
  const toggle = (finger: Finger) => onChange(orderFingers(value.includes(finger) ? value.filter((item) => item !== finger) : [...value, finger]));
  const small = size === 'sm';

  return (
    <div role="group" aria-label={label} className={className}>
      <div className="grid grid-cols-5 gap-1.5">
        {ALL_FINGERS.map((finger) => {
          const selected = value.includes(finger);
          return (
            <button
              key={finger}
              type="button"
              role="checkbox"
              aria-checked={selected}
              onClick={() => toggle(finger)}
              className={cx(
                'relative flex flex-col items-center justify-center rounded-[14px] border-2 px-1 font-bold transition-colors duration-150',
                small ? 'min-h-11 text-[12.5px]' : 'min-h-[52px] text-[13.5px]',
                selected ? 'border-[#D9A21A] bg-[#FFF6DC] text-ink' : 'border-line bg-paper text-ink hover:border-ink/25',
              )}
            >
              <span
                className={cx(
                  'mb-0.5 grid size-4 place-items-center rounded-full transition-colors duration-150',
                  selected ? 'bg-mint text-ink' : 'bg-ink/[0.07] text-transparent',
                )}
                aria-hidden="true"
              >
                <Check size={10} weight="bold" />
              </span>
              {LABEL[finger]}
            </button>
          );
        })}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <QuickChoice selected={all} onClick={() => onChange([...ALL_FINGERS])} small={small}>
          All five
        </QuickChoice>
        <QuickChoice selected={none} onClick={() => onChange([])} small={small}>
          None
        </QuickChoice>
        <span className="text-[12.5px] leading-5 text-ink-soft">
          {none ? 'No finger marked.' : all ? 'Every finger marked.' : `${value.length} of 5 marked.`}
        </span>
      </div>
    </div>
  );
}

function QuickChoice({ selected, onClick, small, children }: { selected: boolean; onClick(): void; small: boolean; children: string }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cx(
        'rounded-full border px-3.5 font-semibold transition-colors duration-150',
        small ? 'min-h-9 text-[12.5px]' : 'min-h-10 text-[13.5px]',
        selected ? 'border-ink bg-ink text-white' : 'border-line bg-paper text-ink hover:border-ink/25',
      )}
    >
      {children}
    </button>
  );
}

/**
 * The compact version, for the live screens: one round button per digit, any
 * number on at once. A finger that is on is drawn gold on the hand; the others
 * stay white. Each button says what it does when hovered.
 */
export function FingerToggles({
  value,
  onChange,
  label,
  describe,
  className,
}: {
  value: readonly Finger[];
  onChange(next: Finger[]): void;
  label: string;
  /** The hover text for one button. Defaults to saying it marks the finger gold. */
  describe?(finger: Finger, selected: boolean): string;
  className?: string;
}) {
  const toggle = (finger: Finger) => onChange(orderFingers(value.includes(finger) ? value.filter((item) => item !== finger) : [...value, finger]));
  const words = describe ?? defaultDescription;
  return (
    <div role="group" aria-label={label} className={cx('flex flex-wrap gap-1.5', className)}>
      {ALL_FINGERS.map((finger, index) => {
        const selected = value.includes(finger);
        return (
          <Tip key={finger} text={words(finger, selected)} side="bottom" align={index === 0 ? 'start' : index === ALL_FINGERS.length - 1 ? 'end' : 'center'} className="min-w-fit grow basis-0">
            <button
              type="button"
              role="checkbox"
              aria-checked={selected}
              onClick={() => toggle(finger)}
              className={cx(
                'flex min-h-10 w-full items-center justify-center whitespace-nowrap rounded-full border-2 px-2.5 text-[12.5px] font-bold transition-colors duration-150',
                selected ? 'border-[#D9A21A] bg-[#FFE9A8] text-ink' : 'border-transparent bg-ink/[0.06] text-ink-soft hover:bg-ink/10',
              )}
            >
              {LABEL[finger]}
            </button>
          </Tip>
        );
      })}
    </div>
  );
}

function defaultDescription(finger: Finger, selected: boolean): string {
  const name = finger === 'thumb' ? 'the thumb' : `the ${finger} finger`;
  return selected ? `Gold now. Tap to show ${name} in white again.` : `Tap to mark ${name} gold and show its angles.`;
}
