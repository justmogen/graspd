/**
 * WorkspacePage
 *
 * Full-page workspace hub with create form and recent workspaces list.
 * Features:
 * - Glassmorphic design with animated blobs
 * - TanStack Query for efficient data fetching
 * - Responsive grid layout
 * - Loading and error states
 * - Empty state handling
 */

import { useState } from 'react';
import { useNavigate } from '@tanstack/react-router';

import { useWorkspaces, useCreateWorkspace } from './hooks/use-workspaces';
import { WorkspaceForm } from './components/workspace-form';
import { WorkspaceHeader } from './components/workspace-header';
import { RecentWorkspaces } from './components/recent-workspaces';
import { NavBar } from '@/components/shared/nav-bar';
import type { Workspace, CreateWorkspacePayload } from './types/workspace';

export default function WorkspacePage() {
  const navigate = useNavigate();
  const { data: workspaces = [], isLoading, error } = useWorkspaces();
  const createMutation = useCreateWorkspace();
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleCreateWorkspace = async (payload: CreateWorkspacePayload) => {
    try {
      setSuccessMessage(null);
      const newWorkspace = await createMutation.mutateAsync(payload);
      setSuccessMessage(`Workspace "${newWorkspace.name}" created successfully! Navigating...`);

      // Navigate to workspace studio after a brief delay to show success message
      setTimeout(() => {
        void navigate({
          to: '/workspace/$workspaceId/studio',
          params: { workspaceId: newWorkspace.id },
        });
      }, 1000);
    } catch (error) {
      console.error('Failed to create workspace:', error);
      setSuccessMessage(null);
      // Error is automatically shown by Tanstack Query
    }
  };

  const handleWorkspaceClick = (workspace: Workspace) => {
    void navigate({ to: '/workspace/$workspaceId/studio', params: { workspaceId: workspace.id } });
  };

  return (
    <div className="relative min-h-screen bg-pattern overflow-x-hidden">
      {/* Decorative Blobs */}
      <div className="blob-1"></div>
      <div className="blob-2"></div>
      <div className="blob-3"></div>

      <NavBar title="Notebook Workspace" />

      {/* Main Content */}
      <main className="relative z-10 flex flex-col items-center pt-16 pb-24 px-6 md:px-12 w-full max-w-7xl mx-auto">
        {/* Header */}
        <WorkspaceHeader />

        {/* Create Workspace Form */}
        <WorkspaceForm
          onSubmit={(payload) => {
            void handleCreateWorkspace(payload);
          }}
          isLoading={createMutation.isPending}
        />

        {/* Success Message */}
        {successMessage && (
          <div className="mt-4 px-4 py-3 bg-green-100 border border-green-300 rounded-lg text-green-800 text-sm animate-pulse">
            {successMessage}
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="mt-4 px-4 py-3 bg-red-100 border border-red-300 rounded-lg text-red-800 text-sm">
            Failed to load workspaces: {error.message}
          </div>
        )}

        {/* Recent Workspaces Section */}
        <RecentWorkspaces
          workspaces={workspaces}
          isLoading={isLoading}
          onWorkspaceClick={handleWorkspaceClick}
        />
      </main>
    </div>
  );
}
