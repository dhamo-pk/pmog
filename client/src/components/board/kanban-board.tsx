import { useCallback, useMemo, useState } from 'react';
import { DndContext, DragOverlay, PointerSensor, useSensor, useSensors, type DragStartEvent, type DragEndEvent, closestCorners } from '@dnd-kit/core';
import { Loader2, AlertCircle } from 'lucide-react';
import { KanbanColumn } from '@/components/board/kanban-column';
import { TaskCard } from '@/components/board/task-card';
import { TaskFilters, type FilterState } from '@/components/shared/task-filters';
import { useProjectContext } from '@/components/layout/project-layout';
import { useProjectStore } from '@/stores/project-store';
import { useTaskStore } from '@/stores/task-store';
import { useTasks } from '@/hooks/use-tasks';
import { useCreateTask, useUpdateTask, useMoveTask } from '@/hooks/use-task-mutations';
import type { Task } from '@/types';

export function KanbanBoard() {
  const { sheetId, mode } = useProjectContext();
  const columns = useProjectStore((s) => s.columns);
  const tasks = useTaskStore((s) => s.tasks);
  const { isLoading, isError, error } = useTasks(sheetId, mode);
  const createTask = useCreateTask(sheetId, mode);
  const updateTask = useUpdateTask(sheetId, mode);
  const moveTask = useMoveTask(sheetId, mode);

  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const [filters, setFilters] = useState<FilterState>({
    search: '',
    status: '',
    priority: '',
    assignee: '',
  });

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
  );

  const filteredTasks = tasks.filter((task) => {
    if (filters.search && !task.title.toLowerCase().includes(filters.search.toLowerCase())) return false;
    if (filters.status && task.status !== filters.status) return false;
    if (filters.priority && task.priority !== filters.priority) return false;
    if (filters.assignee && task.assignee !== filters.assignee) return false;
    return true;
  });

  const assignees = [...new Set(tasks.map((t) => t.assignee).filter(Boolean))];

  // Build a set of all known column titles (lowercased) for matching
  const columnTitlesLower = useMemo(
    () => new Set(columns.map((c) => c.title.toLowerCase())),
    [columns],
  );

  const getTasksForColumn = useCallback(
    (columnTitle: string, isFirstColumn: boolean) => {
      const titleLower = columnTitle.toLowerCase();
      return filteredTasks.filter((t) => {
        const statusLower = (t.status || '').toLowerCase();
        // Exact or case-insensitive match
        if (statusLower === titleLower) return true;
        // If first column, also catch tasks whose status doesn't match ANY column
        if (isFirstColumn && !columnTitlesLower.has(statusLower)) return true;
        return false;
      });
    },
    [filteredTasks, columnTitlesLower],
  );

  const handleDragStart = (event: DragStartEvent) => {
    const task = tasks.find((t) => t.id === event.active.id);
    setActiveTask(task ?? null);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveTask(null);
    const { active, over } = event;
    if (!over) return;

    const taskId = String(active.id);
    const targetColumnId = String(over.id);
    const targetColumn = columns.find((c) => c.id === targetColumnId);
    if (!targetColumn) return;

    const task = tasks.find((t) => t.id === taskId);
    if (!task || task.status === targetColumn.title) return;

    moveTask.mutate({ taskId, newStatus: targetColumn.title });
  };

  const handleAddTask = (taskData: {
    title: string;
    status: string;
    priority: Task['priority'];
    assignee: string;
    due_date: string;
  }) => {
    createTask.mutate(taskData);
  };

  const handleUpdateTask = (taskId: string, updates: Partial<Task>) => {
    updateTask.mutate({ taskId, updates });
  };

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center" role="status">
        <Loader2 className="h-6 w-6 animate-spin text-indigo-500" aria-hidden="true" />
        <span className="sr-only">Loading tasks...</span>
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

  return (
    <div className="flex flex-col gap-4">
      <TaskFilters filters={filters} onFiltersChange={setFilters} assignees={assignees} />

      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className="flex gap-4 overflow-x-auto pb-4">
          {columns.map((column, index) => (
            <KanbanColumn
              key={column.id}
              column={column}
              tasks={getTasksForColumn(column.title, index === 0)}
              columns={columns}
              assignees={assignees}
              onUpdateTask={handleUpdateTask}
              onAddTask={handleAddTask}
            />
          ))}
        </div>

        <DragOverlay>
          {activeTask ? <TaskCard task={activeTask} assignees={assignees} columns={columns} /> : null}
        </DragOverlay>
      </DndContext>
    </div>
  );
}
