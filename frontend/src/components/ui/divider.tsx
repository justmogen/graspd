interface DividerProps {
  label?: string;
}

export default function Divider({ label }: DividerProps) {
  return (
    <div className="relative my-6">
      <div className="absolute inset-0 flex items-center">
        <div className="w-full border-t border-border-light" />
      </div>
      {label && (
        <div className="relative flex justify-center">
          <span className="bg-surface-white px-3 text-xs font-medium uppercase text-text-slate-muted">
            {label}
          </span>
        </div>
      )}
    </div>
  );
}
