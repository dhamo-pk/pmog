import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Plus, Trash2, GripVertical, Palette, AlertTriangle, ExternalLink, FolderOpen, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useProjectContext } from '@/components/layout/project-layout';
import { useProjectStore } from '@/stores/project-store';
import type { Column } from '@/types';

export default function SettingsPage() {
  const { projectId, sheetId, projectName, mode } = useProjectContext();
  const navigate = useNavigate();
  const projects = useProjectStore((s) => s.projects);
  const columns = useProjectStore((s) => s.columns);
  const setColumns = useProjectStore((s) => s.setColumns);
  const removeProject = useProjectStore((s) => s.removeProject);

  const [editingColumns, setEditingColumns] = useState<Column[]>(columns);
  const [hasChanges, setHasChanges] = useState(false);

  const updateColumn = (index: number, updates: Partial<Column>) => {
    const next = editingColumns.map((col, i) =>
      i === index ? { ...col, ...updates } : col,
    );
    setEditingColumns(next);
    setHasChanges(true);
  };

  const addColumn = () => {
    const newCol: Column = {
      id: `col-${Date.now()}`,
      title: 'New Status',
      color: '#6b7280',
    };
    setEditingColumns([...editingColumns, newCol]);
    setHasChanges(true);
  };

  const removeColumn = (index: number) => {
    setEditingColumns(editingColumns.filter((_, i) => i !== index));
    setHasChanges(true);
  };

  const saveColumns = () => {
    setColumns(editingColumns);
    setHasChanges(false);
  };

  const handleDisconnect = () => {
    removeProject(projectId);
    navigate('/');
  };

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      {/* Migration banner for local projects */}
      {mode === 'local' && (
        <section className="rounded-lg border border-yellow-200 bg-yellow-50 p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-yellow-600" />
            <div>
              <h3 className="text-sm font-semibold text-yellow-800">
                Local project — single user only
              </h3>
              <p className="mt-1 text-xs text-yellow-700">
                This project is stored as a local Excel file. To collaborate with
                team members, migrate it to Google Sheets.
              </p>
              <a
                href="/api/auth/google"
                className="mt-2 inline-flex items-center gap-1 rounded-md bg-yellow-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-yellow-700"
              >
                <ExternalLink className="h-3 w-3" />
                Migrate to Google Sheets
              </a>
            </div>
          </div>
        </section>
      )}

      {/* Sheet info */}
      <section className="rounded-lg border border-gray-200 bg-white p-6">
        <h2 className="mb-4 text-lg font-semibold text-gray-900">Project Info</h2>
        <dl className="space-y-3 text-sm">
          <div className="flex justify-between">
            <dt className="font-medium text-gray-500">Project Name</dt>
            <dd className="text-gray-900">{projectName}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="font-medium text-gray-500">Project ID</dt>
            <dd className="font-mono text-gray-900">{projectId}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="font-medium text-gray-500">Storage</dt>
            <dd className="text-gray-900">
              {mode === 'local' ? 'Local Excel file' : 'Google Sheets'}
            </dd>
          </div>
          {mode === 'google' && (
            <div className="flex justify-between">
              <dt className="font-medium text-gray-500">Sheet ID</dt>
              <dd className="max-w-xs truncate font-mono text-gray-900">{sheetId}</dd>
            </div>
          )}
        </dl>
      </section>

      {/* Switch project */}
      {projects.length > 1 && (
        <section className="rounded-lg border border-gray-200 bg-white p-6">
          <h2 className="mb-3 text-lg font-semibold text-gray-900">Switch Project</h2>
          <div className="space-y-1.5">
            {projects.map((p) => (
              <Link
                key={p.projectId}
                to={`/${p.projectId}/board`}
                className={cn(
                  'flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors',
                  p.projectId === projectId
                    ? 'bg-indigo-50 font-medium text-indigo-700'
                    : 'text-gray-700 hover:bg-gray-50',
                )}
              >
                <FolderOpen className="h-4 w-4 shrink-0 text-gray-400" />
                <span className="flex-1">{p.name}</span>
                <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium text-gray-500">
                  {p.mode === 'local' ? 'Local' : 'Google'}
                </span>
                {p.projectId !== projectId && (
                  <ChevronRight className="h-3.5 w-3.5 text-gray-400" />
                )}
              </Link>
            ))}
          </div>
          <Link
            to="/"
            className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 hover:text-indigo-700"
          >
            <Plus className="h-3 w-3" />
            New project
          </Link>
        </section>
      )}

      {/* Column management */}
      <section className="rounded-lg border border-gray-200 bg-white p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">Status Columns</h2>
          <button
            onClick={addColumn}
            className="inline-flex items-center gap-1.5 rounded-md bg-gray-100 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-200"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Column
          </button>
        </div>

        <ul className="space-y-2" role="list">
          {editingColumns.map((col, index) => (
            <li
              key={col.id}
              className="flex items-center gap-3 rounded-md border border-gray-200 bg-gray-50 px-3 py-2"
            >
              <GripVertical className="h-4 w-4 shrink-0 text-gray-300" aria-hidden="true" />
              <label htmlFor={`col-color-${col.id}`} className="sr-only">
                Color for {col.title}
              </label>
              <div className="relative">
                <input
                  id={`col-color-${col.id}`}
                  type="color"
                  value={col.color}
                  onChange={(e) => updateColumn(index, { color: e.target.value })}
                  className="absolute inset-0 cursor-pointer opacity-0"
                />
                <span
                  className="flex h-6 w-6 items-center justify-center rounded-md border border-gray-200"
                  style={{ backgroundColor: col.color }}
                >
                  <Palette className="h-3 w-3 text-white mix-blend-difference" aria-hidden="true" />
                </span>
              </div>
              <label htmlFor={`col-title-${col.id}`} className="sr-only">
                Column title
              </label>
              <input
                id={`col-title-${col.id}`}
                type="text"
                value={col.title}
                onChange={(e) => updateColumn(index, { title: e.target.value })}
                className="flex-1 rounded border border-gray-200 bg-white px-2 py-1 text-sm outline-none focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400"
              />
              <button
                onClick={() => removeColumn(index)}
                className="rounded p-1 text-gray-400 hover:bg-red-50 hover:text-red-500"
                aria-label={`Remove ${col.title} column`}
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>

        {hasChanges && (
          <div className="mt-4 flex justify-end gap-2">
            <button
              onClick={() => {
                setEditingColumns(columns);
                setHasChanges(false);
              }}
              className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              onClick={saveColumns}
              className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              Save Changes
            </button>
          </div>
        )}
      </section>

      {/* Danger zone */}
      <section className="rounded-lg border border-red-200 bg-white p-6">
        <h2 className="mb-2 text-lg font-semibold text-red-700">Danger Zone</h2>
        <p className="mb-4 text-sm text-gray-600">
          Disconnect this sheet from PMOG. This will not delete any data in your Google Sheet.
        </p>
        <button
          onClick={handleDisconnect}
          className="rounded-md border border-red-300 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
        >
          Disconnect Sheet
        </button>
      </section>
    </div>
  );
}
