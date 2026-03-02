import Icon from '@/components/ui/icon';

import { TOPICS } from './data';

export default function RecentTopicsCard() {
  return (
    <div className="col-span-1 flex flex-col rounded-xl p-6 card-solid md:col-span-1 lg:col-span-2">
      <div className="mb-6 flex items-center justify-between">
        <h3 className="text-lg font-bold text-slate-800">Recent Topics</h3>
        <button
          type="button"
          className="text-xs font-bold uppercase tracking-wider text-primary hover:text-blue-600"
        >
          View All
        </button>
      </div>

      <div className="flex max-h-[220px] flex-1 flex-col gap-3 overflow-y-auto pr-2">
        {TOPICS.map((topic) => (
          <div
            key={topic.title}
            className="group flex cursor-pointer items-center rounded-xl border border-transparent bg-slate-50 p-3 transition-all hover:border-slate-100 hover:bg-white hover:shadow-sm"
          >
            {/* Icon */}
            <div
              className={`mr-4 flex h-12 w-12 items-center justify-center rounded-xl shadow-sm transition-transform group-hover:scale-105 ${topic.iconBg} ${topic.iconColor}`}
            >
              <Icon name={topic.icon} />
            </div>

            {/* Info */}
            <div className="flex-1">
              <h4 className="text-sm font-bold text-slate-700">{topic.title}</h4>
              <p className="text-xs font-medium text-slate-500">{topic.meta}</p>
            </div>

            {/* Progress indicator */}
            {topic.completed ? (
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-green-100">
                <Icon name="check" className="text-sm text-green-600" />
              </div>
            ) : (
              <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-200">
                <div
                  className={`h-full rounded-full shadow-sm ${topic.progressColor}`}
                  style={{ width: `${String(topic.progress)}%` }}
                />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
