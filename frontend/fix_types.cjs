const fs = require('fs');

// 1. chat-input.tsx
let f1 = fs.readFileSync('src/features/tutoring/components/chat-input.tsx', 'utf8');
f1 = f1.replace(
  "import { useState, useRef, useCallback, useEffect, KeyboardEvent } from 'react';",
  "import { useState, useRef, useCallback, useEffect, type KeyboardEvent } from 'react';"
);
fs.writeFileSync('src/features/tutoring/components/chat-input.tsx', f1);

// 2. strand-context-banner.tsx
let f2 = fs.readFileSync('src/features/tutoring/components/strand-context-banner.tsx', 'utf8');
f2 = f2.replace("import { X } from 'lucide-react';\n", "");
fs.writeFileSync('src/features/tutoring/components/strand-context-banner.tsx', f2);

// 3. session-history-panel.tsx
let f3 = fs.readFileSync('src/features/tutoring/components/session-history-panel.tsx', 'utf8');
f3 = f3.replace(
  "import { useMemo, useState, type MouseEvent } from 'react';",
  "import { useMemo, useState } from 'react';"
);
f3 = f3.replace(
  "const { data: allSessions, isLoading } = useSessions({ subjectId });",
  "const { data: allSessions, isLoading } = useSessions();"
);
const oldModal = `<DeleteSessionModal
        session={deleteTarget}
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onDeleted={(deletedId) => {
          if (deletedId === currentSessionId) {
            handleNewChat();
          }
        }}
      />`;
const newModal = `<DeleteSessionModal
        session={deleteTarget}
        currentSessionId={currentSessionId}
        onClose={() => setDeleteTarget(null)}
      />`;
f3 = f3.replace(oldModal, newModal);
fs.writeFileSync('src/features/tutoring/components/session-history-panel.tsx', f3);
