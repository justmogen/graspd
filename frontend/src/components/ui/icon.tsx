/** Reusable wrapper for Material Symbols Outlined icons. */
export default function Icon({ name, className = '' }: { name: string; className?: string }) {
  return <span className={`material-symbols-outlined ${className}`}>{name}</span>;
}
