/**
 * A short description that appears when a control is hovered with a mouse or
 * reached with the keyboard. Touch screens never see it (hover only counts where
 * the device can hover), so nothing on a phone depends on it: every control it
 * describes still has its own accessible name.
 */
import type { ReactNode } from 'react';
import { cx } from './ui';

export function Tip({
  text,
  children,
  align = 'center',
  side = 'top',
  className,
}: {
  text: string;
  children: ReactNode;
  /** Which edge of the control the tip lines up with. Use start or end near the edge of a scrolling panel. */
  align?: 'start' | 'center' | 'end';
  side?: 'top' | 'bottom';
  className?: string;
}) {
  return (
    <span className={cx('group/tip relative inline-flex', className)}>
      {children}
      <span
        aria-hidden="true"
        className={cx(
          'pointer-events-none absolute z-30 w-max max-w-[200px] rounded-[10px] bg-ink px-2.5 py-1.5 text-left text-[12px] font-semibold leading-4 text-white opacity-0 shadow-soft transition-opacity duration-150',
          'group-hover/tip:opacity-100 group-has-[:focus-visible]/tip:opacity-100',
          side === 'top' ? 'bottom-full mb-2' : 'top-full mt-2',
          align === 'start' ? 'left-0' : align === 'end' ? 'right-0' : 'left-1/2 -translate-x-1/2',
        )}
      >
        {text}
      </span>
    </span>
  );
}
