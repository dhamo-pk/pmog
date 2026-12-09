import { useState } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Plus, X } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { TaskCard } from '@/components/board/task-card';
import type { Task, Column } from '@/types';

interface NewTaskData {
  title: string;
  status: string;
  priority: Task['priority'];
  assignee: string;
  due_date: string;
}

interface KanbanColumnProps {
  column: Column;
  tasks: Task[];
  columns: Column[];
  assignees: string[];
  onUpdateTask?: (taskId: string, updates: Partial<Task>) => void;
  onAddTask?: (task: NewTaskData) => void;
}

export function KanbanColumn({
  column,
  tasks,
  columns,
  assignees,
  onUpdateTask,
  onAddTask,
}: KanbanColumnProps) {
  const [isAddingTask, setIsAddingTask] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newPriority, setNewPriority] = useState<Task['priority']>('Medium');
  const [newAssignee, setNewAssignee] = useState('');
  const [newDueDate, setNewDueDate] = useState('');

  const { setNodeRef, isOver } = useDroppable({ id: column.id });

  const taskIds = tasks.map((t) => t.id);
  const todayStr = format(new Date(), 'yyyy-MM-dd');

  const handleAddSubmit = () => {
    const trimmed = newTitle.trim();
    if (trimmed) {
      onAddTask?.({
        title: trimmed,
        status: column.title,
        priority: newPriority,
        assignee: newAssignee,
        due_date: newDueDate,
      });
    }
    resetForm();
  };

  const resetForm = () => {
    setNewTitle('');
    setNewPriority('Medium');
    setNewAssignee('');
    setNewDueDate('');
    setIsAddingTask(false);
  };

  return (
    <section
      className="flex w-72 shrink-0 flex-col rounded-lg bg-gray-100"
      aria-label={`${column.title} column, ${tasks.length} tasks`}
    >
      {/* Header */}
      <div className="flex items-center gap-2 px-3 py-2.5">
        <span
          className="h-2.5 w-2.5 rounded-full"
          style={{ backgroundColor: column.color }}
          aria-hidden="true"
        />
        <h3 className="flex-1 text-sm font-semibold text-gray-700">
          {column.title}
        </h3>
        <span className="rounded-full bg-gray-200 px-2 py-0.5 text-xs font-medium text-gray-600">
          {tasks.length}
        </span>
      </div>

      {/* Droppable task list */}
      <div
        ref={setNodeRef}
        className={cn(
          'flex flex-1 flex-col gap-2 overflow-y-auto px-2 pb-2',
          isOver && 'rounded-b-lg bg-indigo-50/50',
        )}
        style={{ minHeight: 60 }}
      >
        <SortableContext items={taskIds} strategy={verticalListSortingStrategy}>
          {tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              onUpdate={onUpdateTask}
              assignees={assignees}
              columns={columns}
            />
          ))}
        </SortableContext>
      </div>

      {/* Add task */}
      <div className="px-2 pb-2">
        {isAddingTask ? (
          <div className="space-y-2 rounded-lg border border-gray-200 bg-white p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-gray-500">New task</span>
              <button
                onClick={resetForm}
                className="rounded p-0.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                aria-label="Cancel"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Title */}
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && newTitle.trim()) handleAddSubmit();
                if (e.key === 'Escape') resetForm();
              }}
              placeholder="Task title..."
              className="w-full rounded-md border border-gray-200 px-2 py-1.5 text-sm outline-none placeholder:text-gray-400 focus:border-indigo-400"
              autoFocus
            />

            {/* Priority */}
            <div>
              <label className="mb-0.5 block text-xs text-gray-500">Priority</label>
              <select
                value={newPriority}
                onChange={(e) => setNewPriority(e.target.value as Task['priority'])}
                className="w-full rounded-md border border-gray-200 px-2 py-1 text-sm outline-none focus:border-indigo-400"
              >
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>

            {/* Assignee */}
            <div>
              <label className="mb-0.5 block text-xs text-gray-500">Assignee</label>
              <select
                value={newAssignee}
                onChange={(e) => setNewAssignee(e.target.value)}
                className="w-full rounded-md border border-gray-200 px-2 py-1 text-sm outline-none focus:border-indigo-400"
              >
                <option value="">Unassigned</option>
                {assignees.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>

            {/* Due date */}
            <div>
              <label className="mb-0.5 block text-xs text-gray-500">Due date</label>
              <input
                type="date"
                min={todayStr}
                value={newDueDate}
                onChange={(e) => setNewDueDate(e.target.value)}
                className="w-full rounded-md border border-gray-200 px-2 py-1 text-sm outline-none focus:border-indigo-400"
              />
            </div>

            {/* Submit */}
            <button
              onClick={handleAddSubmit}
              disabled={!newTitle.trim()}
              className="w-full rounded-md bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-indigo-700 disabled:opacity-40"
            >
              Add task
            </button>
          </div>
        ) : (
          <button
            onClick={() => setIsAddingTask(true)}
            className="flex w-full items-center gap-1.5 rounded-md px-2 py-1.5 text-sm text-gray-500 transition-colors hover:bg-gray-200 hover:text-gray-700"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add task
          </button>
        )}
      </div>
    </section>
  );
}
