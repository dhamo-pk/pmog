import { useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useProjectStore } from '@/stores/project-store';

export interface FilterState {
  search: string;
  status: string;
  priority: string;
  assignee: string;
}

interface TaskFiltersProps {
  filters: FilterState;
  onFiltersChange: (filters: FilterState) => void;
  assignees: string[];
}

export function TaskFilters({ filters, onFiltersChange, assignees }: TaskFiltersProps) {
  const [showFilters, setShowFilters] = useState(false);
  const columns = useProjectStore((s) => s.columns);

  const hasActiveFilters = filters.status || filters.priority || filters.assignee;

  const update = (partial: Partial<FilterState>) => {
    onFiltersChange({ ...filters, ...partial });
  };

  const clearAll = () => {
    onFiltersChange({ search: '', status: '', priority: '', assignee: '' });
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" aria-hidden="true" />
          <label htmlFor="task-search" className="sr-only">Search tasks</label>
          <input
            id="task-search"
            type="search"
            placeholder="Search tasks..."
            value={filters.search}
            onChange={(e) => update({ search: e.target.value })}
            className="h-8 w-full rounded-md border border-gray-200 bg-white pl-8 pr-3 text-sm outline-none placeholder:text-gray-400 focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400"
          />
        </div>
        <button
          onClick={() => setShowFilters(!showFilters)}
          className={cn(
            'inline-flex h-8 items-center gap-1.5 rounded-md border px-3 text-sm transition-colors',
            showFilters || hasActiveFilters
              ? 'border-indigo-300 bg-indigo-50 text-indigo-600'
              : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50',
          )}
          aria-expanded={showFilters}
          aria-controls="filter-panel"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
          Filter
        </button>
        {hasActiveFilters && (
          <button
            onClick={clearAll}
            className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-xs text-gray-500 hover:text-gray-700"
          >
            <X className="h-3 w-3" aria-hidden="true" />
            Clear
          </button>
        )}
      </div>

      {showFilters && (
        <div id="filter-panel" className="flex flex-wrap items-center gap-2" role="group" aria-label="Task filters">
          <label htmlFor="filter-status" className="sr-only">Filter by status</label>
          <select
            id="filter-status"
            value={filters.status}
            onChange={(e) => update({ status: e.target.value })}
            className="h-8 rounded-md border border-gray-200 bg-white px-2 text-sm text-gray-700 outline-none focus:border-indigo-400"
          >
            <option value="">All statuses</option>
            {columns.map((col) => (
              <option key={col.id} value={col.title}>
                {col.title}
              </option>
            ))}
          </select>

          <label htmlFor="filter-priority" className="sr-only">Filter by priority</label>
          <select
            id="filter-priority"
            value={filters.priority}
            onChange={(e) => update({ priority: e.target.value })}
            className="h-8 rounded-md border border-gray-200 bg-white px-2 text-sm text-gray-700 outline-none focus:border-indigo-400"
          >
            <option value="">All priorities</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>

          <label htmlFor="filter-assignee" className="sr-only">Filter by assignee</label>
          <select
            id="filter-assignee"
            value={filters.assignee}
            onChange={(e) => update({ assignee: e.target.value })}
            className="h-8 rounded-md border border-gray-200 bg-white px-2 text-sm text-gray-700 outline-none focus:border-indigo-400"
          >
            <option value="">All assignees</option>
            {assignees.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
}
