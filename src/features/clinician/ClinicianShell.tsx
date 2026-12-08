import { useMemo } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { CaretRight, FileText, Flag, ListChecks, Question, SlidersHorizontal, type Icon } from '@phosphor-icons/react';
import { useDemoState, useToday } from '../../app/hooks';
import { cx } from '../../components/ui';
import { deriveFlags } from '../../domain/triage';

/**
 * Clinician dashboard frame: a navy sidebar with four destinations, and a light,
 * softly lit work surface. Collapses to a top bar below 1024 px.
 */
export function ClinicianShell() {
  const state = useDemoState();
  const today = useToday();
  const pendingCount = useMemo(
    () => deriveFlags(state, today).filter((flag) => flag.status === 'pending').length,
    [state, today],
  );

  // `short` is the label under the icon in the narrow bar, where five have to fit side by side.
  const items: { to: string; label: string; short: string; end: boolean; count: number | null; icon: Icon }[] = [
    { to: '/clinician', label: 'Patients', short: 'Patients', end: true, count: null, icon: ListChecks },
    { to: '/clinician/reviews', label: 'Flags to review', short: 'Flags', end: false, count: pendingCount, icon: Flag },
    { to: '/clinician/reports', label: 'Progress reports', short: 'Reports', end: false, count: null, icon: FileText },
    { to: '/clinician/rules', label: 'Rules', short: 'Rules', end: false, count: null, icon: SlidersHorizontal },
    { to: '/clinician/help', label: 'Help', short: 'Help', end: false, count: null, icon: Question },
  ];
  const switchTo = [
    { to: '/home', label: 'Home' },
    { to: '/patient', label: 'Patient app' },
  ];

  return (
    <div className="ground-wide min-h-dvh text-[15px] leading-6 text-ink lg:grid lg:grid-cols-[236px_minmax(0,1fr)]">
      <aside className="on-dark surface-test flex flex-col text-white max-lg:relative lg:sticky lg:top-0 lg:h-dvh">
        <Link to="/clinician" className="block px-7 pb-2 pt-7" aria-label="Ntact clinician dashboard, patients">
          <span className="block text-[20px] font-bold leading-6 tracking-[-0.03em]">Ntact</span>
          <span className="block text-[13px] leading-5 text-mist">Clinician dashboard</span>
        </Link>
        {/* Below 1024 px the other views sit at the top right, beside the name. */}
        <ul className="absolute right-3 top-6 flex gap-0.5 lg:hidden" aria-label="Switch view">
          {switchTo.map((link) => (
            <li key={link.to}>
              <Link to={link.to} className="flex h-10 items-center gap-1 whitespace-nowrap rounded-[12px] px-2.5 text-[13.5px] font-medium text-mist hover:bg-white/5 hover:text-white">
                {link.label}
                <CaretRight size={12} weight="bold" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>

        <nav aria-label="Clinician dashboard" className="px-4 py-4 max-lg:px-3 max-lg:pb-3 max-lg:pt-2 lg:mt-4 lg:py-0">
          <ul className="flex gap-1 overflow-x-auto max-lg:grid max-lg:grid-cols-5 max-lg:overflow-visible lg:flex-col lg:overflow-visible">
            {items.map(({ to, label, short, end, count, icon: ItemIcon }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    cx(
                      'flex min-h-12 items-center gap-3 whitespace-nowrap rounded-[14px] px-3 text-[14.5px] transition-colors duration-150 max-lg:min-h-14 max-lg:flex-col max-lg:justify-center max-lg:gap-1 max-lg:px-1 max-lg:py-2 max-lg:text-[12.5px] max-lg:leading-4',
                      isActive ? 'glass-dark font-bold text-white' : 'font-medium text-mist hover:bg-white/5 hover:text-white',
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <ItemIcon size={20} weight={isActive ? 'fill' : 'regular'} className={isActive ? 'text-white' : undefined} aria-hidden="true" />
                      <span className="flex-1 max-lg:hidden">{label}</span>
                      {count !== null && count > 0 ? (
                        <span className="nums text-[13px] font-semibold leading-4 text-mist max-lg:hidden">{count}</span>
                      ) : null}
                      <span className="lg:hidden">
                        {short}
                        {count !== null && count > 0 ? <span className="nums ml-1 font-semibold text-mist">{count}</span> : null}
                      </span>
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
          <p className="mt-6 hidden px-3 text-[12.5px] leading-5 text-mist lg:block">Switch view</p>
          <ul className="mt-1 flex gap-1 max-lg:hidden lg:flex-col">
            {switchTo.map((link) => (
              <li key={link.to}>
                <Link
                  to={link.to}
                  className="flex min-h-11 items-center justify-between gap-3 whitespace-nowrap rounded-[14px] px-3 text-[14.5px] font-medium text-mist hover:bg-white/5 hover:text-white"
                >
                  {link.label}
                  <CaretRight size={14} weight="bold" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="mt-auto hidden px-7 pb-7 text-[13px] leading-5 text-mist lg:block">
          <p className="font-semibold text-white">Demo clinician</p>
          <p>Hand therapy clinic (fictional)</p>
          <p className="mt-5">Concept prototype • Fictional data</p>
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        <div className="mx-auto w-full max-w-[1280px] flex-1 px-6 max-md:px-4 lg:px-10">
          <Outlet />
        </div>
        <footer className="mx-auto flex w-full max-w-[1280px] flex-wrap justify-between gap-x-8 gap-y-1 px-6 py-6 text-[13px] leading-5 text-ink-soft max-md:px-4 lg:px-10">
          <span>Interactive concept. Demonstration data, not a medical device.</span>
          <span>Actions are saved in this browser only. Nothing is sent anywhere.</span>
        </footer>
      </div>
    </div>
  );
}
