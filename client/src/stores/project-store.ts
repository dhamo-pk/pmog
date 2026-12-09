import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Project, Column } from '@/types';

interface ProjectState {
  projects: Project[];
  columns: Column[];
  addProject: (project: Project) => void;
  removeProject: (projectId: string) => void;
  setColumns: (columns: Column[]) => void;
}

const DEFAULT_COLUMNS: Column[] = [
  { id: 'todo', title: 'Todo', color: '#797e93' },
  { id: 'in-progress', title: 'In Progress', color: '#fdab3d' },
  { id: 'review', title: 'Waiting for review', color: '#e2445c' },
  { id: 'done', title: 'Done', color: '#00c875' },
  { id: 'stuck', title: 'Stuck', color: '#df2f4a' },
];

export const useProjectStore = create<ProjectState>()(
  persist(
    (set) => ({
      projects: [],
      columns: DEFAULT_COLUMNS,
      addProject: (project) =>
        set((state) => ({
          projects: [...state.projects, project],
        })),
      removeProject: (projectId) =>
        set((state) => ({
          projects: state.projects.filter((p) => p.projectId !== projectId),
        })),
      setColumns: (columns) => set({ columns }),
    }),
    { name: 'pmog-projects' },
  ),
);
