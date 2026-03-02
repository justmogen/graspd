import AiTutorTipCard from './ai-tutor-tip-card';
import CurrentFocusCard from './current-focus-card';
import DailyXpCard from './daily-xp-card';
import Header from './header';
import MockExamCard from './mock-exam-card';
import RecentTopicsCard from './recent-topics-card';
import Sidebar from './sidebar';
import StatsBar from './stats-bar';

/* ── Main Dashboard ──────────────────────────────────────────── */

interface DashboardProps {
  firstName?: string;
}

export default function Dashboard({ firstName = 'Student' }: DashboardProps) {
  return (
    <div className="relative flex h-screen gap-6 p-4">
      {/* Background blobs */}
      <div className="pointer-events-none fixed inset-0 z-0 opacity-40">
        <div className="absolute -left-[10%] -top-[10%] h-[40%] w-[40%] rounded-full bg-blue-100 blur-[100px]" />
        <div className="absolute -right-[5%] bottom-[10%] h-[30%] w-[30%] rounded-full bg-indigo-50 blur-[80px]" />
      </div>

      <Sidebar />

      <main className="relative z-10 flex flex-1 flex-col overflow-hidden">
        <Header firstName={firstName} />

        <div className="flex-1 overflow-y-auto pb-2 pr-2">
          <div className="grid min-h-[600px] grid-cols-1 gap-5 md:grid-cols-3 lg:grid-cols-4">
            <CurrentFocusCard />
            <DailyXpCard />
            <AiTutorTipCard firstName={firstName} />
            <RecentTopicsCard />
            <MockExamCard />
            <StatsBar />
          </div>
        </div>
      </main>
    </div>
  );
}
