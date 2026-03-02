import Icon from '@/components/ui/icon';

import { NAV_ITEMS } from './data';

export default function Sidebar() {
  return (
    <aside className="hidden w-20 flex-col items-center justify-between rounded-xl py-8 shadow-soft card-solid md:flex lg:w-24">
      {/* Logo */}
      <div className="flex flex-col items-center gap-8">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary shadow-lg shadow-blue-200">
          <Icon name="school" className="text-2xl text-white" />
        </div>

        <nav className="mt-4 flex w-full flex-col items-center gap-6">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.icon}
              type="button"
              className={
                item.active
                  ? 'rounded-xl border border-blue-100 bg-blue-50 p-3 text-primary shadow-sm transition-all duration-300'
                  : 'rounded-xl p-3 text-slate-400 transition-all duration-300 hover:bg-slate-50 hover:text-slate-600'
              }
            >
              <Icon name={item.icon} />
            </button>
          ))}
        </nav>
      </div>

      {/* Bottom: settings + avatar */}
      <div className="flex flex-col items-center gap-6">
        <button
          type="button"
          className="rounded-xl p-3 text-slate-400 transition-all duration-300 hover:bg-slate-50 hover:text-slate-600"
        >
          <Icon name="settings" />
        </button>

        <div className="relative h-10 w-10 overflow-hidden rounded-full border-2 border-white shadow-md ring-2 ring-slate-100">
          <div className="flex h-full w-full items-center justify-center bg-primary/10 text-xs font-bold text-primary">
            SA
          </div>
        </div>
      </div>
    </aside>
  );
}
