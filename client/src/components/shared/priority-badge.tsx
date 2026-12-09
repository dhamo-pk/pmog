import { cn } from '@/lib/utils';
import type { Task } from '@/types';

interface PriorityBadgeProps {
  priority: Task['priority'];
  className?: string;
}

const priorityConfig: Record<Task['priority'], { label: string; className: string }> = {
  High: { label: 'High', className: 'bg-red-100 text-red-700' },
  Medium: { label: 'Medium', className: 'bg-amber-100 text-amber-700' },
  Low: { label: 'Low', className: 'bg-gray-100 text-gray-600' },
};

export function PriorityBadge({ priority, className }: PriorityBadgeProps) {
  // Normalize priority to handle case mismatches from Google Sheets
  const normalized = (priority?.charAt(0)?.toUpperCase() + priority?.slice(1)?.toLowerCase()) as Task['priority'];
  const config = priorityConfig[normalized] ?? priorityConfig.Medium;

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-sm px-1.5 py-0.5 text-xs font-medium',
        config.className,
        className,
      )}
    >
      {config.label}
    </span>
  );
}
