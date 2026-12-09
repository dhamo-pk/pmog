import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, LayoutGrid, Trash2 } from 'lucide-react';
import { useProjectStore } from '@/stores/project-store';
import { ConnectSheetDialog } from '@/components/project/connect-sheet-dialog';

export default function DashboardPage() {
  const projects = useProjectStore((s) => s.projects);
  const removeProject = useProjectStore((s) => s.removeProject);
  const [dialogOpen, setDialogOpen] = useState(false);

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-8">
      <div className="mx-auto max-w-4xl">
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Projects</h1>
            <p className="mt-1 text-sm text-gray-500">
              Manage your Google Sheet projects
            </p>
          </div>
          <button
            onClick={() => setDialogOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            New Project
          </button>
        </div>

        {/* Project list */}
        {projects.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-300 bg-white px-6 py-16">
            <LayoutGrid className="mb-4 h-12 w-12 text-gray-300" aria-hidden="true" />
            <h2 className="text-lg font-semibold text-gray-700">No projects yet</h2>
            <p className="mt-1 text-sm text-gray-500">
              Connect a Google Sheet to get started
            </p>
            <button
              onClick={() => setDialogOpen(true)}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Project
            </button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => (
              <div
                key={project.projectId}
                className="group relative rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
              >
                <Link
                  to={`/${project.projectId}/board`}
                  className="block"
                  aria-label={`Open ${project.name}`}
                >
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-100">
                    <LayoutGrid className="h-5 w-5 text-indigo-600" aria-hidden="true" />
                  </div>
                  <h3 className="text-sm font-semibold text-gray-900">
                    {project.name}
                  </h3>
                  <p className="mt-1 truncate text-xs text-gray-500">
                    {project.sheetId}
                  </p>
                </Link>
                <button
                  onClick={() => removeProject(project.projectId)}
                  className="absolute right-3 top-3 rounded-md p-1.5 text-gray-300 opacity-0 transition-opacity hover:bg-red-50 hover:text-red-500 group-hover:opacity-100"
                  aria-label={`Remove ${project.name}`}
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <ConnectSheetDialog open={dialogOpen} onClose={() => setDialogOpen(false)} />
    </div>
  );
}
