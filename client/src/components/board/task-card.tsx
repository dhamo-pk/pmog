import { useState, useRef, useEffect } from 'react';
import ReactDOM from 'react-dom';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, ChevronDown, X } from 'lucide-react';
import { format, parseISO, isValid } from 'date-fns';
import { cn } from '@/lib/utils';
import { PriorityBadge } from '@/components/shared/priority-badge';
import { AssigneeAvatar } from '@/components/shared/assignee-avatar';
import type { Task, Column } from '@/types';

interface TaskCardProps {
  task: Task;
  onUpdate?: (taskId: string, updates: Partial<Task>) => void;
  assignees?: string[];
  columns?: Column[];
}

export function TaskCard({ task, onUpdate, assignees = [], columns = [] }: TaskCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(task.title);
  const [showPriorityMenu, setShowPriorityMenu] = useState(false);
  const [showAssigneeMenu, setShowAssigneeMenu] = useState(false);
  const [showStatusMenu, setShowStatusMenu] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showOverlay, setShowOverlay] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const priorityBtnRef = useRef<HTMLButtonElement>(null);
  const statusBtnRef = useRef<HTMLButtonElement>(null);
  const dateBtnRef = useRef<HTMLButtonElement>(null);
  const assigneeBtnRef = useRef<HTMLButtonElement>(null);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleTitleSubmit = () => {
    const trimmed = editTitle.trim();
    if (trimmed && trimmed !== task.title) {
      onUpdate?.(task.id, { title: trimmed });
    } else {
      setEditTitle(task.title);
    }
    setIsEditing(false);
  };

  const todayStr = format(new Date(), 'yyyy-MM-dd');

  const formattedDate = (() => {
    if (!task.due_date) return null;
    try {
      const date = parseISO(task.due_date);
      return isValid(date) ? format(date, 'MMM d') : null;
    } catch {
      return null;
    }
  })();

  const handleCardDoubleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setShowOverlay(true);
  };

  return (
    <>
      <article
        ref={setNodeRef}
        style={style}
        className={cn(
          'group relative rounded-lg border border-gray-200 bg-white p-3 shadow-sm transition-shadow hover:shadow-md',
          isDragging && 'opacity-50 shadow-lg',
        )}
        onDoubleClick={handleCardDoubleClick}
        aria-label={`Task: ${task.title}`}
      >
        <div className="flex items-start gap-2">
          {/* Drag handle */}
          <button
            className="mt-0.5 cursor-grab rounded p-0.5 text-gray-300 opacity-0 transition-opacity group-hover:opacity-100 active:cursor-grabbing"
            aria-label="Drag to reorder"
            {...attributes}
            {...listeners}
          >
            <GripVertical className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <div className="min-w-0 flex-1">
            {/* Title — click to edit */}
            {isEditing ? (
              <input
                ref={inputRef}
                type="text"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                onBlur={handleTitleSubmit}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleTitleSubmit();
                  if (e.key === 'Escape') {
                    setEditTitle(task.title);
                    setIsEditing(false);
                  }
                }}
                className="w-full rounded border border-indigo-300 px-1.5 py-0.5 text-sm outline-none focus:ring-1 focus:ring-indigo-400"
                aria-label="Edit task title"
              />
            ) : (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setIsEditing(true);
                }}
                className="w-full cursor-text text-left text-sm font-medium text-gray-900 hover:text-indigo-600"
              >
                {task.title}
              </button>
            )}

            {/* Meta row — each field is clickable */}
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              {/* Priority */}
              <div className="relative">
                <button
                  ref={priorityBtnRef}
                  onClick={(e) => { e.stopPropagation(); setShowPriorityMenu(!showPriorityMenu); }}
                  className="rounded transition-colors hover:bg-gray-100"
                  aria-label="Change priority"
                >
                  <PriorityBadge priority={task.priority} />
                </button>
                {showPriorityMenu && (
                  <Dropdown onClose={() => setShowPriorityMenu(false)} triggerRef={priorityBtnRef}>
                    {(['High', 'Medium', 'Low'] as const).map((p) => (
                      <button
                        key={p}
                        onClick={() => { onUpdate?.(task.id, { priority: p }); setShowPriorityMenu(false); }}
                        className={cn('flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm hover:bg-gray-100', task.priority === p && 'bg-gray-50 font-medium')}
                      >
                        <PriorityBadge priority={p} />
                        <span>{p}</span>
                      </button>
                    ))}
                  </Dropdown>
                )}
              </div>

              {/* Status */}
              {columns.length > 0 && (
                <div className="relative">
                  <button
                    ref={statusBtnRef}
                    onClick={(e) => { e.stopPropagation(); setShowStatusMenu(!showStatusMenu); }}
                    className="inline-flex items-center gap-0.5 rounded-sm px-1.5 py-0.5 text-xs font-medium text-white transition-opacity hover:opacity-80"
                    style={{ backgroundColor: columns.find((c) => c.title === task.status)?.color ?? '#797e93' }}
                    aria-label="Change status"
                  >
                    {task.status}
                    <ChevronDown className="h-2.5 w-2.5" />
                  </button>
                  {showStatusMenu && (
                    <Dropdown onClose={() => setShowStatusMenu(false)} triggerRef={statusBtnRef}>
                      {columns.map((col) => (
                        <button
                          key={col.id}
                          onClick={() => { onUpdate?.(task.id, { status: col.title }); setShowStatusMenu(false); }}
                          className={cn('flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm hover:bg-gray-100', task.status === col.title && 'bg-gray-50 font-medium')}
                        >
                          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: col.color }} />
                          {col.title}
                        </button>
                      ))}
                    </Dropdown>
                  )}
                </div>
              )}

              {/* Date — click to set today, click again to change */}
              <div className="relative">
                <button
                  ref={dateBtnRef}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!task.due_date) {
                      onUpdate?.(task.id, { due_date: todayStr });
                    } else {
                      setShowDatePicker(!showDatePicker);
                    }
                  }}
                  className="inline-flex items-center gap-1 rounded px-1 py-0.5 text-xs text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700"
                  aria-label="Set due date"
                >
                  {formattedDate ? (
                    <time dateTime={task.due_date}>{formattedDate}</time>
                  ) : (
                    <span className="text-gray-400">+ Date</span>
                  )}
                </button>
                {showDatePicker && (
                  <Dropdown onClose={() => setShowDatePicker(false)} triggerRef={dateBtnRef}>
                    <div className="p-2">
                      <input
                        id={`date-${task.id}`}
                        type="date"
                        min={todayStr}
                        value={task.due_date || todayStr}
                        onChange={(e) => { onUpdate?.(task.id, { due_date: e.target.value }); setShowDatePicker(false); }}
                        className="w-full rounded border border-gray-300 px-2 py-1 text-sm outline-none focus:border-indigo-400"
                        autoFocus
                      />
                    </div>
                  </Dropdown>
                )}
              </div>

              <span className="flex-1" />

              {/* Assignee */}
              <div className="relative">
                <button
                  ref={assigneeBtnRef}
                  onClick={(e) => { e.stopPropagation(); setShowAssigneeMenu(!showAssigneeMenu); }}
                  className="rounded-full transition-opacity hover:opacity-80"
                  aria-label="Assign user"
                >
                  {task.assignee ? (
                    <AssigneeAvatar name={task.assignee} />
                  ) : (
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border-2 border-dashed border-gray-300 text-xs text-gray-400 hover:border-gray-400 hover:text-gray-500">+</span>
                  )}
                </button>
                {showAssigneeMenu && (
                  <Dropdown onClose={() => setShowAssigneeMenu(false)} align="right" triggerRef={assigneeBtnRef}>
                    {task.assignee && (
                      <button
                        onClick={() => { onUpdate?.(task.id, { assignee: '' }); setShowAssigneeMenu(false); }}
                        className="flex w-full items-center gap-2 border-b border-gray-100 px-3 py-1.5 text-left text-sm text-red-500 hover:bg-gray-100"
                      >
                        Unassign
                      </button>
                    )}
                    {assignees.length === 0 ? (
                      <div className="px-3 py-2 text-xs text-gray-500">No team members yet</div>
                    ) : (
                      assignees.map((a) => (
                        <button
                          key={a}
                          onClick={() => { onUpdate?.(task.id, { assignee: a }); setShowAssigneeMenu(false); }}
                          className={cn('flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm hover:bg-gray-100', task.assignee === a && 'bg-gray-50 font-medium')}
                        >
                          <AssigneeAvatar name={a} />
                          <span className="truncate">{a}</span>
                        </button>
                      ))
                    )}
                  </Dropdown>
                )}
              </div>
            </div>
          </div>
        </div>
      </article>

      {/* Full edit overlay — opens on double click */}
      {showOverlay && (
        <TaskEditOverlay
          task={task}
          columns={columns}
          assignees={assignees}
          onUpdate={(updates) => onUpdate?.(task.id, updates)}
          onClose={() => setShowOverlay(false)}
        />
      )}
    </>
  );
}

/* ================================================================
   Full Edit Overlay — all fields editable in a modal
   ================================================================ */

function TaskEditOverlay({
  task,
  columns,
  assignees,
  onUpdate,
  onClose,
}: {
  task: Task;
  columns: Column[];
  assignees: string[];
  onUpdate: (updates: Partial<Task>) => void;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description || '');
  const [status, setStatus] = useState(task.status);
  const [priority, setPriority] = useState(task.priority);
  const [assignee, setAssignee] = useState(task.assignee);
  const [dueDate, setDueDate] = useState(task.due_date || format(new Date(), 'yyyy-MM-dd'));
  const [sprint, setSprint] = useState(task.sprint || '');
  const titleRef = useRef<HTMLInputElement>(null);

  const todayStr = format(new Date(), 'yyyy-MM-dd');

  useEffect(() => {
    titleRef.current?.focus();
    titleRef.current?.select();
  }, []);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [onClose]);

  const handleSave = () => {
    const updates: Partial<Task> = {};
    if (title.trim() && title !== task.title) updates.title = title.trim();
    if (description !== (task.description || '')) updates.description = description;
    if (status !== task.status) updates.status = status;
    if (priority !== task.priority) updates.priority = priority;
    if (assignee !== task.assignee) updates.assignee = assignee;
    if (dueDate !== task.due_date) updates.due_date = dueDate;
    if (sprint !== (task.sprint || '')) updates.sprint = sprint;
    if (Object.keys(updates).length > 0) onUpdate(updates);
    onClose();
  };

  return ReactDOM.createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="w-full max-w-md rounded-xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-3">
          <h3 className="text-sm font-semibold text-gray-900">Edit Task</h3>
          <button onClick={onClose} className="rounded-md p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600" aria-label="Close">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Fields */}
        <div className="space-y-4 px-5 py-4">
          {/* Title */}
          <div>
            <label htmlFor="overlay-title" className="mb-1 block text-xs font-medium text-gray-500">Title</label>
            <input
              ref={titleRef}
              id="overlay-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') handleSave(); }}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-indigo-400 focus:ring-1 focus:ring-indigo-200"
            />
          </div>

          {/* Description */}
          <div>
            <label htmlFor="overlay-desc" className="mb-1 block text-xs font-medium text-gray-500">Description</label>
            <textarea
              id="overlay-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add a description..."
              rows={3}
              className="w-full resize-y rounded-md border border-gray-300 px-3 py-2 text-sm outline-none placeholder:text-gray-400 focus:border-indigo-400 focus:ring-1 focus:ring-indigo-200"
            />
          </div>

          {/* Status + Priority row */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="overlay-status" className="mb-1 block text-xs font-medium text-gray-500">Status</label>
              <select
                id="overlay-status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-indigo-400"
              >
                {columns.map((col) => (
                  <option key={col.id} value={col.title}>{col.title}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="overlay-priority" className="mb-1 block text-xs font-medium text-gray-500">Priority</label>
              <select
                id="overlay-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as Task['priority'])}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-indigo-400"
              >
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
          </div>

          {/* Assignee + Date row */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="overlay-assignee" className="mb-1 block text-xs font-medium text-gray-500">Assignee</label>
              <select
                id="overlay-assignee"
                value={assignee}
                onChange={(e) => setAssignee(e.target.value)}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-indigo-400"
              >
                <option value="">Unassigned</option>
                {assignees.map((a) => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="overlay-date" className="mb-1 block text-xs font-medium text-gray-500">Due date</label>
              <input
                id="overlay-date"
                type="date"
                min={todayStr}
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-indigo-400"
              />
            </div>
          </div>

          {/* Sprint */}
          <div>
            <label htmlFor="overlay-sprint" className="mb-1 block text-xs font-medium text-gray-500">Sprint</label>
            <input
              id="overlay-sprint"
              type="text"
              value={sprint}
              onChange={(e) => setSprint(e.target.value)}
              placeholder="e.g. Sprint 1"
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none placeholder:text-gray-400 focus:border-indigo-400"
            />
          </div>
        </div>

        {/* Metadata */}
        <div className="border-t border-gray-100 px-5 py-3">
          <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-gray-400">Details</p>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
            <dt className="text-gray-400">Task ID</dt>
            <dd className="truncate font-mono text-gray-500">{task.id.slice(0, 8)}</dd>
            <dt className="text-gray-400">Created</dt>
            <dd className="text-gray-500">{task.created_at ? format(parseISO(task.created_at), 'MMM d, yyyy h:mm a') : '--'}</dd>
            <dt className="text-gray-400">Updated</dt>
            <dd className="text-gray-500">{task.updated_at ? format(parseISO(task.updated_at), 'MMM d, yyyy h:mm a') : '--'}</dd>
          </dl>
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-2 border-t border-gray-200 px-5 py-3">
          <button onClick={onClose} className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={!title.trim()}
            className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            Save
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/* ================================================================
   Shared dropdown — portal with triggerRef for correct positioning
   ================================================================ */

function Dropdown({
  children,
  onClose,
  align = 'left',
  triggerRef,
}: {
  children: React.ReactNode;
  onClose: () => void;
  align?: 'left' | 'right';
  triggerRef: React.RefObject<HTMLButtonElement | HTMLDivElement | null>;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);

  useEffect(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    setPos({
      top: rect.bottom + 4,
      left: align === 'right' ? rect.right - 180 : rect.left,
    });
  }, [align, triggerRef]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (
        ref.current && !ref.current.contains(e.target as Node) &&
        triggerRef.current && !triggerRef.current.contains(e.target as Node)
      ) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [onClose, triggerRef]);

  return ReactDOM.createPortal(
    <div
      ref={ref}
      className="fixed z-[9999] min-w-[160px] rounded-lg border border-gray-200 bg-white py-1 shadow-lg"
      style={pos ? { top: pos.top, left: pos.left } : { visibility: 'hidden' as const }}
    >
      {children}
    </div>,
    document.body,
  );
}
