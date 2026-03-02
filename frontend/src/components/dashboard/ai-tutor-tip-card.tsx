interface AiTutorTipCardProps {
  firstName: string;
}

export default function AiTutorTipCard({ firstName }: AiTutorTipCardProps) {
  return (
    <div className="col-span-1 flex flex-col gap-4 rounded-xl border-blue-100 bg-blue-50/50 p-6 card-solid">
      {/* Header */}
      <div className="mb-2 flex items-center gap-3">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-lg shadow-sm">
          🤖
        </div>
        <h3 className="text-sm font-bold text-slate-700">AI Tutor Tip</h3>
      </div>

      {/* Message bubble */}
      <div className="relative rounded-xl rounded-tl-none border border-slate-100 bg-white p-4 shadow-sm">
        <p className="text-sm font-medium leading-relaxed text-slate-600">
          &ldquo;Hey {firstName}! Your essays show potential. Let&rsquo;s refine your{' '}
          <span className="font-bold text-primary">
            &ldquo;Thesis Statement Formulation&rdquo;
          </span>{' '}
          before your next assignment.&rdquo;
        </p>
      </div>

      {/* Actions */}
      <div className="mt-auto flex gap-2">
        <button
          type="button"
          className="flex-1 rounded-lg border border-slate-200 bg-white py-2 text-xs font-semibold text-slate-500 transition-colors hover:bg-slate-50"
        >
          Dismiss
        </button>
        <button
          type="button"
          className="flex-1 rounded-lg bg-accent-coral py-2 text-xs font-semibold text-white shadow-md shadow-red-200 transition-colors hover:bg-red-500"
        >
          Review Now
        </button>
      </div>
    </div>
  );
}
