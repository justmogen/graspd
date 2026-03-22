const fs = require('fs');
let code = fs.readFileSync('src/components/shared/app-nav-rail.tsx', 'utf8');
const oldFunc = `const railButtonClass = (isActive: boolean) =>
  cn(
    'flex h-12 w-12 items-center justify-center rounded-xl transition-all duration-300 scale-95 active:scale-90',
    isActive
      ? 'bg-background text-primary shadow-sm'
      : 'text-muted hover:bg-surface-container-highest hover:text-foreground',
  );
//
  cn(
    'flex h-11 w-11 items-center justify-center rounded-xl transition-all duration-200',
    isActive
      ? 'bg-primary text-white shadow-(--shadow-glow)'
      : 'text-muted hover:bg-raised hover:text-foreground',
  );`;

const newFunc = `const railButtonClass = (isActive: boolean) =>
  cn(
    'flex h-12 w-12 items-center justify-center rounded-xl transition-all duration-300 scale-95 active:scale-90',
    isActive
      ? 'bg-primary/10 text-primary shadow-sm'
      : 'text-muted hover:bg-surface-container-highest hover:text-foreground',
  );`;
code = code.replace(oldFunc, newFunc);
fs.writeFileSync('src/components/shared/app-nav-rail.tsx', code);
