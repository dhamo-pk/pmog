import { createContext, useContext } from 'react';
import { Outlet, useParams, Navigate } from 'react-router-dom';
import { Sidebar } from '@/components/layout/sidebar';
import { Topbar } from '@/components/layout/topbar';
import { useProjectStore } from '@/stores/project-store';

import type { ProjectMode } from '@/types';

interface ProjectContextValue {
  projectId: string;
  sheetId: string;
  projectName: string;
  mode: ProjectMode;
}

const ProjectContext = createContext<ProjectContextValue | null>(null);

export function useProjectContext() {
  const ctx = useContext(ProjectContext);
  if (!ctx) throw new Error('useProjectContext must be used within ProjectLayout');
  return ctx;
}

export function ProjectLayout() {
  const { projectId } = useParams<{ projectId: string }>();
  const project = useProjectStore((s) =>
    s.projects.find((p) => p.projectId === projectId),
  );

  if (!project) {
    return <Navigate to="/" replace />;
  }

  return (
    <ProjectContext.Provider
      value={{
        projectId: project.projectId,
        sheetId: project.sheetId,
        projectName: project.name,
        mode: project.mode ?? 'google',
      }}
    >
      <div className="flex h-screen overflow-hidden">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar />
          <main className="flex-1 overflow-auto bg-gray-50 p-6">
            <Outlet />
          </main>
        </div>
      </div>
    </ProjectContext.Provider>
  );
}
