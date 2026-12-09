import { useState, useMemo } from 'react';
import { ChevronDown, ChevronRight, ArrowUpDown, Plus } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { TaskFilters, type FilterState } from '@/components/shared/task-filters';
import { useProjectContext } from '@/components/layout/project-layout';
import { useProjectStore } from '@/stores/project-store';
import { useTaskStore } from '@/stores/task-store';
import { useTasks } from '@/hooks/use-tasks';
import { useCreateTask, useUpdateTask, useDeleteTask } from '@/hooks/use-task-mutations';
import type { Task, Column } from '@/types';

type SortKey = 'title' | 'priority' | 'assignee' | 'due_date';
type SortDir = 'asc' | 'desc';

const priorityOrder: Record<string, number> = { High: 3, Medium: 2, Low: 1 };

export function BacklogTable() {
  const { sheetId, mode } = useProjectContext();
  const columns = useProjectStore((s) => s.columns);
  const tasks = useTaskStore((s) => s.tasks);
  const { isLoading } = useTasks(sheetId, mode);
  const createTask = useCreateTask(sheetId, mode);
  const updateTask = useUpdateTask(sheetId, mode);
  const deleteTask = useDeleteTask(sheetId, mode);

  const [showAddRow, setShowAddRow] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newPriority, setNewPriority] = useState<Task['priority']>('Medium');
  const [newAssignee, setNewAssignee] = useState('');
  const [newDueDate, setNewDueDate] = useState('');
  const [newStatus, setNewStatus] = useState(columns[0]?.title ?? 'Todo');

  const [filters, setFilters] = useState<FilterState>({ search: '', status: '', priority: '', assignee: '' });
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(new Set());
  const [sortKey, setSortKey] = useState<SortKey>('title');
  const [sortDir, setSortDir] = useState<SortDir>('asc');

  const assignees = [...new Set(tasks.map((t) => t.assignee).filter(Boolean))];

  const filteredTasks = useMemo(() => {
    let result = tasks;
    if (filters.search) {
      const q = filters.search.toLowerCase();
      result = result.filter((t) => t.title.toLowerCase().includes(q));
    }
    if (filters.status) result = result.filter((t) => t.status === filters.status);
    if (filters.priority) result = result.filter((t) => t.priority === filters.priority);
    if (filters.assignee) result = result.filter((t) => t.assignee === filters.assignee);
    return result;
  }, [tasks, filters]);

  const sortedTasks = useMemo(() => {
    return [...filteredTasks].sort((a, b) => {
      let cmp = 0;
      switch (sortKey) {
        case 'title':
          cmp = a.title.localeCompare(b.title);
          break;
        case 'priority':
          cmp = (priorityOrder[a.priority] ?? 0) - (priorityOrder[b.priority] ?? 0);
          break;
        case 'assignee':
          cmp = (a.assignee ?? '').localeCompare(b.assignee ?? '');
          break;
        case 'due_date':
          cmp = (a.due_date ?? '').localeCompare(b.due_date ?? '');
          break;
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [filteredTasks, sortKey, sortDir]);

  const groupedTasks = useMemo(() => {
    const groups = new Map<string, Task[]>();
    for (const col of columns) {
      groups.set(col.title, []);
    }
    for (const task of sortedTasks) {
      const existing = groups.get(task.status);
      if (existing) {
        existing.push(task);
      } else {
        const arr = groups.get(task.status) ?? [];
        arr.push(task);
        groups.set(task.status, arr);
      }
    }
    return groups;
  }, [sortedTasks, columns]);

  const toggleGroup = (status: string) => {
    setCollapsedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(status)) next.delete(status);
      else next.add(status);
      return next;
    });
  };

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const handleBulkDelete = () => {
    for (const id of selected) {
      deleteTask.mutate(id);
    }
    setSelected(new Set());
  };

  const todayStr = format(new Date(), 'yyyy-MM-dd');

  const handleAddTask = () => {
    if (!newTitle.trim()) return;
    createTask.mutate({
      title: newTitle.trim(),
      status: newStatus,
      priority: newPriority,
      assignee: newAssignee,
      due_date: newDueDate,
    });
    setNewTitle('');
    setNewPriority('Medium');
    setNewAssignee('');
    setNewDueDate('');
    setNewStatus(columns[0]?.title ?? 'Todo');
    setShowAddRow(false);
  };

  const getColumnColor = (status: string) => {
    return columns.find((c) => c.title === status)?.color ?? '#797e93';
  };

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center" role="status">
        <span className="text-sm text-gray-500">Loading tasks...</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <TaskFilters filters={filters} onFiltersChange={setFilters} assignees={assignees} />
        <div className="flex items-center gap-2">
          {!showAddRow && (
            <button
              onClick={() => setShowAddRow(true)}
              className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-700"
            >
              <Plus className="h-3.5 w-3.5" />
              Add task
            </button>
          )}
          {selected.size > 0 && (
            <button
              onClick={handleBulkDelete}
              className="rounded-md bg-red-500 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-600"
            >
              Delete {selected.size} selected
            </button>
          )}
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
        <table className="w-full text-sm" role="grid">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50">
              <th className="w-10 px-3 py-2">
                <span className="sr-only">Select</span>
              </th>
              {(['title', 'assignee', 'priority', 'due_date'] as const).map((key) => (
                <th key={key} className="px-3 py-2 text-left font-medium text-gray-600">
                  <button
                    onClick={() => toggleSort(key)}
                    className="inline-flex items-center gap-1 hover:text-gray-900"
                  >
                    {key === 'due_date' ? 'Due Date' : key.charAt(0).toUpperCase() + key.slice(1)}
                    <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                  </button>
                </th>
              ))}
              <th className="px-3 py-2 text-left font-medium text-gray-600">Status</th>
            </tr>
          </thead>
          <tbody>
            {[...groupedTasks.entries()].map(([status, groupTasks]) => {
              const isCollapsed = collapsedGroups.has(status);
              return (
                <GroupSection
                  key={status}
                  status={status}
                  color={getColumnColor(status)}
                  tasks={groupTasks}
                  columns={columns}
                  assignees={assignees}
                  isCollapsed={isCollapsed}
                  selected={selected}
                  onToggleGroup={() => toggleGroup(status)}
                  onToggleSelect={toggleSelect}
                  onUpdateTask={(taskId, updates) => updateTask.mutate({ taskId, updates })}
                />
              );
            })}
            {/* Inline add task row */}
            {showAddRow && (
              <tr className="border-t-2 border-indigo-200 bg-indigo-50/50">
                <td className="px-3 py-2" />
                <td className="px-3 py-2">
                  <input
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && newTitle.trim()) handleAddTask();
                      if (e.key === 'Escape') setShowAddRow(false);
                    }}
                    placeholder="Task title..."
                    className="w-full rounded border border-gray-300 px-2 py-1 text-sm outline-none focus:border-indigo-400"
                    autoFocus
                  />
                </td>
                <td className="px-3 py-2">
                  <select
                    value={newAssignee}
                    onChange={(e) => setNewAssignee(e.target.value)}
                    className="w-full rounded border border-gray-300 px-2 py-1 text-sm outline-none focus:border-indigo-400"
                  >
                    <option value="">Unassigned</option>
                    {assignees.map((a) => (
                      <option key={a} value={a}>{a}</option>
                    ))}
                  </select>
                </td>
                <td className="px-3 py-2">
                  <select
                    value={newPriority}
                    onChange={(e) => setNewPriority(e.target.value as Task['priority'])}
                    className="w-full rounded border border-gray-300 px-2 py-1 text-sm outline-none focus:border-indigo-400"
                  >
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </td>
                <td className="px-3 py-2">
                  <input
                    type="date"
                    min={todayStr}
                    value={newDueDate}
                    onChange={(e) => setNewDueDate(e.target.value)}
                    className="w-full rounded border border-gray-300 px-2 py-1 text-sm outline-none focus:border-indigo-400"
                  />
                </td>
                <td className="px-3 py-2">
                  <div className="flex items-center gap-1">
                    <select
                      value={newStatus}
                      onChange={(e) => setNewStatus(e.target.value)}
                      className="rounded border border-gray-300 px-2 py-1 text-sm outline-none focus:border-indigo-400"
                    >
                      {columns.map((col) => (
                        <option key={col.id} value={col.title}>{col.title}</option>
                      ))}
                    </select>
                    <button
                      onClick={handleAddTask}
                      disabled={!newTitle.trim()}
                      className="rounded bg-indigo-600 px-2 py-1 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-40"
                    >
                      Add
                    </button>
                    <button
                      onClick={() => setShowAddRow(false)}
                      className="rounded px-2 py-1 text-xs text-gray-500 hover:bg-gray-100"
                    >
                      Cancel
                    </button>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

interface GroupSectionProps {
  status: string;
  color: string;
  tasks: Task[];
  columns: Column[];
  assignees: string[];
  isCollapsed: boolean;
  selected: Set<string>;
  onToggleGroup: () => void;
  onToggleSelect: (id: string) => void;
  onUpdateTask: (taskId: string, updates: Partial<Task>) => void;
}

function GroupSection({
  status,
  color,
  tasks,
  columns,
  assignees,
  isCollapsed,
  selected,
  onToggleGroup,
  onToggleSelect,
  onUpdateTask,
}: GroupSectionProps) {
  const todayStr = format(new Date(), 'yyyy-MM-dd');

  return (
    <>
      <tr>
        <td colSpan={6} className="p-0">
          <button
            onClick={onToggleGroup}
            className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-semibold text-white"
            style={{ backgroundColor: color }}
            aria-expanded={!isCollapsed}
          >
            {isCollapsed ? (
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            )}
            {status}
            <span className="ml-1 rounded-full bg-white/20 px-2 py-0.5 text-xs">
              {tasks.length}
            </span>
          </button>
        </td>
      </tr>
      {!isCollapsed &&
        tasks.map((task) => (
          <tr
            key={task.id}
            className={cn(
              'border-b border-gray-100 transition-colors hover:bg-gray-50',
              selected.has(task.id) && 'bg-indigo-50',
            )}
          >
            <td className="px-3 py-2">
              <input
                type="checkbox"
                checked={selected.has(task.id)}
                onChange={() => onToggleSelect(task.id)}
                aria-label={`Select task: ${task.title}`}
                className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
              />
            </td>
            {/* Title - inline edit */}
            <td className="px-3 py-2">
              <InlineEditCell
                value={task.title}
                onSave={(v) => onUpdateTask(task.id, { title: v })}
                aria-label="Task title"
              />
            </td>
            {/* Assignee - dropdown */}
            <td className="px-3 py-2">
              <select
                value={task.assignee || ''}
                onChange={(e) => onUpdateTask(task.id, { assignee: e.target.value })}
                className="w-full rounded border border-transparent bg-transparent px-1 py-0.5 text-sm text-gray-700 outline-none hover:border-gray-300 focus:border-indigo-400"
                aria-label="Change assignee"
              >
                <option value="">Unassigned</option>
                {assignees.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </td>
            {/* Priority - dropdown */}
            <td className="px-3 py-2">
              <select
                value={task.priority}
                onChange={(e) => onUpdateTask(task.id, { priority: e.target.value as Task['priority'] })}
                className="rounded border border-transparent bg-transparent px-1 py-0.5 text-sm outline-none hover:border-gray-300 focus:border-indigo-400"
                aria-label="Change priority"
              >
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </td>
            {/* Due date - date input */}
            <td className="px-3 py-2">
              <input
                type="date"
                min={todayStr}
                value={task.due_date || ''}
                onChange={(e) => onUpdateTask(task.id, { due_date: e.target.value })}
                className="rounded border border-transparent bg-transparent px-1 py-0.5 text-sm text-gray-600 outline-none hover:border-gray-300 focus:border-indigo-400"
                aria-label="Change due date"
              />
            </td>
            {/* Status - dropdown */}
            <td className="px-3 py-2">
              <select
                value={task.status}
                onChange={(e) => onUpdateTask(task.id, { status: e.target.value })}
                className="rounded border border-transparent px-1 py-0.5 text-xs font-medium text-white outline-none hover:opacity-80 focus:opacity-80"
                style={{ backgroundColor: columns.find((c) => c.title === task.status)?.color ?? color }}
                aria-label="Change status"
              >
                {columns.map((col) => (
                  <option key={col.id} value={col.title}>
                    {col.title}
                  </option>
                ))}
              </select>
            </td>
          </tr>
        ))}
    </>
  );
}

interface InlineEditCellProps {
  value: string;
  onSave: (value: string) => void;
  'aria-label'?: string;
}

function InlineEditCell({ value, onSave, 'aria-label': ariaLabel }: InlineEditCellProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(value);

  const handleSubmit = () => {
    const trimmed = draft.trim();
    if (trimmed && trimmed !== value) {
      onSave(trimmed);
    } else {
      setDraft(value);
    }
    setIsEditing(false);
  };

  if (isEditing) {
    return (
      <input
        type="text"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={handleSubmit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') handleSubmit();
          if (e.key === 'Escape') {
            setDraft(value);
            setIsEditing(false);
          }
        }}
        className="w-full rounded border border-indigo-300 px-1 py-0.5 text-sm outline-none focus:ring-1 focus:ring-indigo-400"
        aria-label={ariaLabel}
        autoFocus
      />
    );
  }

  return (
    <button
      onClick={() => setIsEditing(true)}
      className="cursor-text text-left font-medium text-gray-900 hover:text-indigo-600"
      aria-label={ariaLabel}
    >
      {value}
    </button>
  );
}
