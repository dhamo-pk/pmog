import { useState, useRef, useEffect } from 'react';
import { NavLink, useParams, useNavigate } from 'react-router-dom';
import {
  LayoutGrid, List, Zap, Settings, ChevronLeft, ChevronRight,
  LogOut, ChevronDown, Plus, FolderOpen,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/use-auth';
import { useProjectStore } from '@/stores/project-store';
import { api } from '@/lib/api';
import { AssigneeAvatar } from '@/components/shared/assignee-avatar';

const navItems = [
  { to: 'board', label: 'Board', icon: LayoutGrid },
  { to: 'backlog', label: 'Backlog', icon: List },
  { to: 'sprint', label: 'Sprint', icon: Zap },
  { to: 'settings', label: 'Settings', icon: Settings },
] as const;

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const [showProjectMenu, setShowProjectMenu] = useState(false);
  const { projectId } = useParams<{ projectId: string }>();
  const { user } = useAuth();
  const projects = useProjectStore((s) => s.projects);
  const navigate = useNavigate();
  const menuRef = useRef<HTMLDivElement>(null);

  const currentProject = projects.find((p) => p.projectId === projectId);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowProjectMenu(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleLogout = async () => {
    await api.auth.logout();
    window.location.href = '/login';
  };

  const switchProject = (pid: string) => {
    setShowProjectMenu(false);
    navigate(`/${pid}/board`);
  };

  return (
    <aside
      className={cn(
        'flex h-screen flex-col border-r border-gray-200 bg-slate-900 text-white transition-all duration-200',
        collapsed ? 'w-16' : 'w-60',
      )}
    >
      {/* Logo */}
      <div className="flex h-14 items-center justify-between border-b border-slate-700 px-4">
        {!collapsed && (
          <span className="text-lg font-bold tracking-tight">PMOG</span>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? (
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          ) : (
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 px-2 py-4" aria-label="Main navigation">
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={`/${projectId}/${to}`}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white',
                collapsed && 'justify-center px-2',
              )
            }
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!collapsed && <span>{label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* User menu with project switcher */}
      <div className="border-t border-slate-700 p-3">
        {/* Project switcher */}
        {!collapsed && (
          <div className="relative mb-3" ref={menuRef}>
            <button
              onClick={() => setShowProjectMenu(!showProjectMenu)}
              className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
              aria-label="Switch project"
            >
              <FolderOpen className="h-3.5 w-3.5 shrink-0" />
              <span className="min-w-0 flex-1 truncate text-left text-xs font-medium">
                {currentProject?.name ?? 'Select project'}
              </span>
              <ChevronDown className={cn('h-3 w-3 shrink-0 transition-transform', showProjectMenu && 'rotate-180')} />
            </button>

            {showProjectMenu && (
              <div className="absolute bottom-full left-0 mb-1 w-full rounded-lg border border-slate-600 bg-slate-800 py-1 shadow-lg">
                {projects.length === 0 ? (
                  <div className="px-3 py-2 text-xs text-slate-400">No projects</div>
                ) : (
                  projects.map((p) => (
                    <button
                      key={p.projectId}
                      onClick={() => switchProject(p.projectId)}
                      className={cn(
                        'flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs transition-colors hover:bg-slate-700',
                        p.projectId === projectId
                          ? 'text-indigo-400 font-medium'
                          : 'text-slate-300',
                      )}
                    >
                      <span className="min-w-0 flex-1 truncate">{p.name}</span>
                      {p.mode === 'local' && (
                        <span className="rounded bg-slate-600 px-1 py-0.5 text-[10px] text-slate-400">local</span>
                      )}
                    </button>
                  ))
                )}
                <div className="border-t border-slate-700 mt-1 pt-1">
                  <button
                    onClick={() => {
                      setShowProjectMenu(false);
                      navigate('/');
                    }}
                    className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs text-slate-400 hover:bg-slate-700 hover:text-white"
                  >
                    <Plus className="h-3 w-3" />
                    New project
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* User info */}
        {user && (
          <div className={cn('flex items-center gap-2', collapsed && 'justify-center')}>
            <AssigneeAvatar name={user.name} avatarUrl={user.avatar} size="md" />
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{user.name}</p>
                <p className="truncate text-xs text-slate-400">{user.email}</p>
              </div>
            )}
            {!collapsed && (
              <button
                onClick={handleLogout}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
                aria-label="Sign out"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
