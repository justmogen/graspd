/**
 * WorkspaceForm — Create new workspace input form
 *
 * Glassmorphic design with emoji picker and validation feedback.
 */

import { useState } from 'react';
import type { CreateWorkspacePayload } from '../types/workspace';
import { validateWorkspaceName } from '../utils';

interface WorkspaceFormProps {
  onSubmit: (payload: CreateWorkspacePayload) => void;
  isLoading?: boolean;
}

export function WorkspaceForm({ onSubmit, isLoading = false }: WorkspaceFormProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const validation = validateWorkspaceName(name);
    if (!validation.valid) {
      setError(validation.error ?? 'Invalid workspace name');
      return;
    }

    onSubmit({
      name: name.trim(),
      description: description.trim() || undefined,
    });

    // Clear form on success
    setName('');
    setDescription('');
  };

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-lg">
      <div className="glass-card rounded-2xl p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center shadow-lg border border-white/60">
        {/* Input Field */}
        <div className="flex-1 relative">
          <input
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError(null);
            }}
            placeholder="workspace-name..."
            disabled={isLoading}
            className="w-full bg-white/80 border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono placeholder-slate-400 transition-shadow shadow-inner text-slate-800 disabled:opacity-50 disabled:cursor-not-allowed"
            aria-label="Workspace name"
          />
          {error && <p className="text-red-500 text-sm mt-2 absolute -bottom-6 left-0">{error}</p>}
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={isLoading || !name.trim()}
          className="bg-blue-600 hover:bg-blue-700 disabled:bg-slate-400 disabled:cursor-not-allowed text-white font-semibold py-2.5 px-4 rounded-xl transition-all shadow-[0_0_20px_-5px_rgba(37,99,235,0.5)] hover:shadow-[0_0_25px_-5px_rgba(37,99,235,0.7)] disabled:shadow-none flex items-center justify-center gap-2 active:scale-95 text-sm"
          aria-label="Create workspace"
        >
          <span className="material-symbols-outlined text-xl">
            {isLoading ? 'hourglass_empty' : 'add'}
          </span>
          {isLoading ? 'Creating...' : 'Create'}
        </button>
      </div>
    </form>
  );
}
