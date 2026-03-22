const fs = require('fs');
const files = [
  'src/components/shared/app-nav-rail.tsx',
  'src/features/tutoring/components/strand-context-banner.tsx',
  'src/features/tutoring/components/session-entrance-panel.tsx',
  'src/features/tutoring/components/chat-input.tsx',
  'src/features/tutoring/components/session-history-panel.tsx'
];

const mappings = {
  'font-headline': 'font-display',
  'bg-surface-container-lowest': 'bg-surface',
  'bg-surface-container-low': 'bg-raised',
  'bg-surface-container-high': 'bg-sunken',
  'bg-surface-container-highest': 'bg-sunken',
  'bg-surface-container': 'bg-sunken',
  'text-on-surface-variant': 'text-muted',
  'text-on-surface': 'text-foreground',
  'text-outline': 'text-faint',
  'border-outline-variant/20': 'border-border',
  'border-outline-variant/30': 'border-border',
  'border-outline-variant/50': 'border-border',
  'bg-outline-variant/50': 'bg-border',
  'bg-outline-variant/20': 'bg-border',
  'text-on-primary/80': 'text-white/80',
  'text-on-primary': 'text-white',
  'border-surface-container': 'border-border',
  'bg-tertiary-fixed': 'bg-accent-coral',
  'text-on-tertiary-fixed': 'text-white',
  'bg-primary-fixed': 'bg-primary-muted',
  'text-on-primary-fixed': 'text-primary',
  'bg-secondary-fixed': 'bg-accent-blue-muted',
  'text-on-secondary-fixed': 'text-accent-blue'
};

files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  for (const [key, value] of Object.entries(mappings)) {
    content = content.replace(new RegExp(key, 'g'), value);
  }
  fs.writeFileSync(file, content);
});
