import Icon from '@/components/ui/icon';

export default function StatsBar() {
  return (
    <div className="col-span-1 flex flex-col items-center justify-between gap-6 rounded-xl p-6 card-solid sm:flex-row md:flex-row lg:col-span-2">
      {/* Study time */}
      <div className="flex w-full items-center gap-4">
        <div className="rounded-full border border-teal-100 bg-teal-50 p-3 text-accent-teal shadow-sm">
          <Icon name="timer" />
        </div>
        <div>
          <div className="text-2xl font-bold text-slate-800">
            15.0 <span className="text-sm font-semibold text-slate-400">hrs</span>
          </div>
          <div className="text-xs font-medium text-slate-500">Study Time this week</div>
        </div>
      </div>

      <div className="hidden h-12 w-px bg-slate-100 md:block" />

      {/* Class ranking */}
      <div className="flex w-full items-center gap-4">
        <div className="rounded-full border border-purple-100 bg-purple-50 p-3 text-purple-500 shadow-sm">
          <Icon name="emoji_events" />
        </div>
        <div>
          <div className="text-2xl font-bold text-slate-800">Top 10%</div>
          <div className="text-xs font-medium text-slate-500">Class Performance</div>
        </div>
      </div>
    </div>
  );
}
