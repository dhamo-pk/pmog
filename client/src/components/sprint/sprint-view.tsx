import { useMemo } from 'react';
import { Loader2, AlertCircle, Zap } from 'lucide-react';
import { useProjectContext } from '@/components/layout/project-layout';
import { useTaskStore } from '@/stores/task-store';
import { useTasks } from '@/hooks/use-tasks';
import { PriorityBadge } from '@/components/shared/priority-badge';
import { AssigneeAvatar } from '@/components/shared/assignee-avatar';
import { useProjectStore } from '@/stores/project-store';

export function SprintView() {
  const { sheetId, mode } = useProjectContext();
  const tasks = useTaskStore((s) => s.tasks);
  const columns = useProjectStore((s) => s.columns);
  const { isLoading, isError, error } = useTasks(sheetId, mode);

  const sprintGroups = useMemo(() => {
    const groups = new Map<string, typeof tasks>();
    for (const task of tasks) {
      const sprint = task.sprint || 'Unassigned';
      const arr = groups.get(sprint) ?? [];
      arr.push(task);
      groups.set(sprint, arr);
    }
    return groups;
  }, [tasks]);

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center" role="status">
        <Loader2 className="h-6 w-6 animate-spin text-indigo-500" aria-hidden="true" />
        <span className="sr-only">Loading sprint data...</span>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-2 text-red-600" role="alert">
        <AlertCircle className="h-6 w-6" aria-hidden="true" />
        <p className="text-sm">{error?.message ?? 'Failed to load tasks'}</p>
      </div>
    );
  }

  if (tasks.length === 0) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-2 text-gray-400">
        <Zap className="h-8 w-8" aria-hidden="true" />
        <p className="text-sm">No tasks yet. Add tasks from the Board or Backlog view.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {[...sprintGroups.entries()].map(([sprint, sprintTasks]) => {
        const doneTasks = sprintTasks.filter((t) => t.status === 'Done');
        const progress = sprintTasks.length > 0 ? Math.round((doneTasks.length / sprintTasks.length) * 100) : 0;

        return (
          <section key={sprint} className="overflow-hidden rounded-lg border border-gray-200 bg-white">
            <div className="flex items-center justify-between border-b border-gray-200 bg-gray-50 px-4 py-3">
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-indigo-500" aria-hidden="true" />
                <h3 className="text-sm font-semibold text-gray-800">{sprint}</h3>
                <span className="text-xs text-gray-500">
                  {sprintTasks.length} tasks
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs font-medium text-gray-600">{progress}%</span>
                <div
                  className="h-2 w-32 overflow-hidden rounded-full bg-gray-200"
                  role="progressbar"
                  aria-valuenow={progress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`Sprint ${sprint} progress`}
                >
                  <div
                    className="h-full rounded-full bg-indigo-500 transition-all"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            </div>

            <ul className="divide-y divide-gray-100" role="list">
              {sprintTasks.map((task) => {
                const columnColor = columns.find((c) => c.title === task.status)?.color ?? '#797e93';
                return (
                  <li key={task.id} className="flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: columnColor }}
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1 truncate text-sm font-medium text-gray-900">
                      {task.title}
                    </span>
                    <PriorityBadge priority={task.priority} />
                    <span
                      className="rounded-sm px-2 py-0.5 text-xs font-medium text-white"
                      style={{ backgroundColor: columnColor }}
                    >
                      {task.status}
                    </span>
                    {task.assignee && <AssigneeAvatar name={task.assignee} />}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
