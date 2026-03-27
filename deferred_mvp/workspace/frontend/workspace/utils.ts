/**
 * Workspace utility functions
 *
 * Helper functions for workspace operations, sorting, and formatting.
 */

import type { Workspace, SortOption } from './types/workspace';

/**
 * Sort workspaces by the given sort option
 */
export function sortWorkspaces(workspaces: Workspace[], sortBy: SortOption): Workspace[] {
  const sorted = [...workspaces];

  switch (sortBy) {
    case 'recent':
      return sorted.sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
      );

    case 'oldest':
      return sorted.sort(
        (a, b) => new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime(),
      );

    case 'alphabetical':
      return sorted.sort((a, b) => a.name.localeCompare(b.name));

    default:
      return sorted;
  }
}

/**
 * Format a date string to a readable format
 * @example "2 days ago", "Yesterday", "3 weeks ago"
 */
export function formatRelativeTime(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / (1000 * 60));

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;

  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;

  const diffWeeks = Math.floor(diffDays / 7);
  if (diffWeeks < 4) return `${diffWeeks}w ago`;

  const diffMonths = Math.floor(diffDays / 30);
  if (diffMonths < 12) return `${diffMonths}mo ago`;

  return date.toLocaleDateString();
}

/**
 * Validate workspace name
 */
export function validateWorkspaceName(name: string): { valid: boolean; error?: string } {
  if (!name.trim()) {
    return { valid: false, error: 'Workspace name cannot be empty' };
  }

  if (name.length > 100) {
    return { valid: false, error: 'Workspace name must be 100 characters or less' };
  }

  // Only allow alphanumeric, spaces, hyphens, and underscores
  const validPattern = /^[a-zA-Z0-9\s\-_]+$/;
  if (!validPattern.test(name)) {
    return {
      valid: false,
      error: 'Workspace name can only contain letters, numbers, spaces, hyphens, and underscores',
    };
  }

  return { valid: true };
}

/**
 * Get total item count across a workspace
 */
export function getTotalItemCount(workspace: Workspace): number {
  return workspace.sourceCount + workspace.noteCount + workspace.chatCount;
}

/**
 * Capitalize the first letter of a string
 * @example "hello world" → "Hello world"
 */
export function capitalizeFirst(text: string): string {
  if (!text) return text;
  return text.charAt(0).toUpperCase() + text.slice(1);
}
