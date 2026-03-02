import Icon from '@/components/ui/icon';

export default function MockExamCard() {
  return (
    <div className="group relative col-span-1 flex flex-col justify-between overflow-hidden rounded-xl border-blue-100 p-6 card-solid">
      <div className="absolute inset-0 bg-gradient-to-tr from-blue-50/50 to-transparent" />

      <div className="relative z-10">
        {/* Live badge */}
        <div className="mb-3 inline-flex items-center gap-2 rounded border border-red-100 bg-red-50 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-accent-coral">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent-coral" />
          Live Now
        </div>

        <h3 className="text-xl font-extrabold leading-tight text-slate-800">
          Upcoming Mock Exam
        </h3>
        <p className="mt-2 text-xs font-medium text-slate-500">
          Practice with simulated tests and peer feedback.
        </p>
      </div>

      <button
        type="button"
        className="relative z-10 mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-primary py-3 font-bold text-white shadow-lg shadow-blue-200 transition-all hover:-translate-y-1 hover:shadow-xl hover:shadow-blue-300 group-hover:bg-blue-600"
      >
        <Icon name="assignment" className="text-sm" />
        Start Practice Exam
      </button>
    </div>
  );
}
