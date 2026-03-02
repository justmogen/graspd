import Icon from '@/components/ui/icon';

interface HeaderProps {
  firstName: string;
}

export default function Header({ firstName }: HeaderProps) {
  return (
    <header className="mb-6 flex flex-col gap-4 px-2 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-800 sm:text-3xl">
          Welcome back, <span className="blue-gradient-text">{firstName}</span>
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          You&rsquo;re crushing it with a 21-day streak! Keep up the amazing work ✨
        </p>
      </div>

      <div className="flex items-center gap-4">
        {/* Online indicator */}
        <div className="flex items-center gap-2 rounded-full border border-slate-100 bg-white px-4 py-2 text-sm font-medium text-slate-600 shadow-sm">
          <span className="h-2 w-2 animate-pulse rounded-full bg-accent-teal" />
          AI Tutor Online
        </div>

        {/* Notifications */}
        <button
          type="button"
          className="relative rounded-full border border-slate-100 bg-white p-2 text-slate-400 shadow-sm transition-colors hover:bg-slate-50 hover:text-slate-600"
        >
          <Icon name="notifications" />
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full border border-white bg-accent-coral" />
        </button>
      </div>
    </header>
  );
}
