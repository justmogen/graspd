import AskPreview from './AskPreview';
import LessonPreview from './LessonPreview';
import VoicePreview from './VoicePreview';
import QuickFirePreview from './QuickFirePreview';
import ContinuityPreview from './ContinuityPreview';
import RemindersPreview from './RemindersPreview';

export default function FeaturePreview({ id }: { id: string }) {
  const previews: Record<string, React.ComponentType> = {
    ask: AskPreview,
    lesson: LessonPreview,
    voice: VoicePreview,
    quickfire: QuickFirePreview,
    continuity: ContinuityPreview,
    reminders: RemindersPreview,
  };

  const Comp = previews[id];
  return Comp ? <Comp /> : null;
}
