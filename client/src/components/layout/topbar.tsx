import { NavLink, useParams } from 'react-router-dom';
import { LayoutGrid, List, Zap } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useProjectStore } from '@/stores/project-store';
import { useAuth } from '@/hooks/use-auth';
import { AssigneeAvatar } from '@/components/shared/assignee-avatar';

const viewTabs = [
  { to: 'board', label: 'Board', icon: LayoutGrid },
  { to: 'backlog', label: 'Backlog', icon: List },
  { to: 'sprint', label: 'Sprint', icon: Zap },
] as const;

export function Topbar() {
  const { projectId } = useParams<{ projectId: string }>();
  const project = useProjectStore((s) => s.projects.find((p) => p.projectId === projectId));
  const { user } = useAuth();

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-gray-200 bg-white px-6">
      {/* Left: Project name */}
      <div className="flex items-center gap-4">
        <h1 className="text-lg font-semibold text-gray-900">
          {project?.name ?? 'Project'}
        </h1>
      </div>

      {/* Center: View toggle */}
      <nav className="flex items-center gap-1 rounded-lg bg-gray-100 p-0.5" aria-label="View switcher">
        {viewTabs.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={`/${projectId}/${to}`}
            className={({ isActive }) =>
              cn(
                'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700',
              )
            }
          >
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Right: User avatar */}
      <div className="flex items-center gap-3">
        {user && (
          <AssigneeAvatar name={user.name} avatarUrl={user.avatar} size="md" />
        )}
      </div>
    </header>
  );
}
