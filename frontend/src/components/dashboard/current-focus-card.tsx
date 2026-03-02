import Icon from '@/components/ui/icon';

import type { WeekDay } from './data';
import { WEEK_DAYS } from './data';

function getDayStyle(day: WeekDay): string {
  if (day.today) return 'scale-110 transform bg-primary shadow-glow-blue';
  if (day.active) return 'border border-slate-100 bg-white shadow-sm';
  return 'border border-transparent bg-slate-50 hover:border-slate-200';
}

export default function CurrentFocusCard() {
  return (
    <div className="group relative col-span-1 overflow-hidden rounded-xl p-6 card-solid md:col-span-2 lg:col-span-3">
      {/* Decorative blob */}
      <div className="pointer-events-none absolute -mr-16 -mt-16 right-0 top-0 h-64 w-64 rounded-full bg-blue-50 blur-3xl transition-all duration-700 group-hover:bg-blue-100" />

      <div className="relative z-10 flex h-full flex-col justify-between">
        {/* Title area */}
        <div className="flex items-start justify-between">
          <div>
            <div className="mb-1 text-xs font-bold uppercase tracking-widest text-primary">
              Current Focus
            </div>
            <h2 className="mb-1 text-xl font-bold text-slate-800 sm:text-2xl">
              English Literature: Poetic Devices
            </h2>
            <p className="max-w-md text-sm text-slate-500">
              Analyze 5 poems to unlock the &ldquo;Bard&rsquo;s Apprentice&rdquo; achievement.
            </p>
          </div>

          <button
            type="button"
            className="rounded-lg bg-slate-50 p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
          >
            <Icon name="more_horiz" className="text-sm" />
          </button>
        </div>

        {/* Week strip */}
        <div className="mt-6 flex items-end justify-between gap-2">
          <div className="flex flex-1 justify-between gap-2 md:gap-4">
            {WEEK_DAYS.map((day) => (
              <div
                key={day.label}
                className={`flex min-w-[52px] flex-col items-center gap-2 rounded-2xl p-3 transition-all ${getDayStyle(day)} ${day.label === 'Wed' || day.label === 'Thu' ? 'hidden sm:flex' : ''}`}
              >
                <span
                  className={`text-xs ${day.today ? 'font-medium text-blue-100' : 'text-slate-400'}`}
                >
                  {day.label}
                </span>
                <span
                  className={`text-lg font-bold ${day.today ? 'text-white' : 'text-slate-700'}`}
                >
                  {day.date}
                </span>
                {day.today && <div className="mt-1 h-1.5 w-1.5 rounded-full bg-white" />}
              </div>
            ))}
          </div>

          <button
            type="button"
            className="hidden items-center gap-2 rounded-full bg-slate-50 px-4 py-3 text-sm font-medium text-slate-600 shadow-sm transition-all hover:bg-slate-100 lg:flex"
          >
            View Full Schedule
            <Icon name="arrow_forward" className="text-sm" />
          </button>
        </div>
      </div>
    </div>
  );
}
