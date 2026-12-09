import type { Task, User, DriveSpreadsheet, SheetTab, SheetPermissions, SprintConfig } from '@/types';

const API_BASE = '/api';

async function fetchApi<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...options?.headers },
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({ message: 'Request failed' }));
    throw new Error(error.message || `HTTP ${res.status}`);
  }
  return res.json();
}

export const api = {
  auth: {
    me: () => fetchApi<User>('/auth/me'),
    logout: () => fetchApi<void>('/auth/logout', { method: 'POST' }),
  },
  projects: {
    listSpreadsheets: () =>
      fetchApi<{ spreadsheets: DriveSpreadsheet[] }>('/projects/spreadsheets').then((r) => r.spreadsheets),
    getSheetTabs: (spreadsheetId: string) =>
      fetchApi<{ tabs: SheetTab[] }>(`/projects/${spreadsheetId}/tabs`).then((r) => r.tabs),
    checkPermissions: (spreadsheetId: string, tabTitle: string) =>
      fetchApi<SheetPermissions>(`/projects/${spreadsheetId}/tabs/${encodeURIComponent(tabTitle)}/permissions`),
    createSheet: (title: string) =>
      fetchApi<{ spreadsheetId: string; spreadsheetUrl: string; tabTitle: string }>('/projects/create-sheet', {
        method: 'POST',
        body: JSON.stringify({ title }),
      }),
  },
  sheets: {
    validate: (sheetId: string) =>
      fetchApi<{ valid: boolean; errors: string[] }>(`/sheets/${sheetId}/validate`),
    getTasks: (sheetId: string) =>
      fetchApi<{ tasks: Task[] }>(`/sheets/${sheetId}/tasks`).then((r) => r.tasks),
    createTask: (sheetId: string, task: Partial<Task>) =>
      fetchApi<{ task: Task }>(`/sheets/${sheetId}/tasks`, {
        method: 'POST',
        body: JSON.stringify(task),
      }).then((r) => r.task),
    updateTask: (sheetId: string, taskId: string, updates: Partial<Task>) =>
      fetchApi<{ task: Task }>(`/sheets/${sheetId}/tasks/${taskId}`, {
        method: 'PUT',
        body: JSON.stringify(updates),
      }).then((r) => r.task),
    deleteTask: (sheetId: string, taskId: string) =>
      fetchApi<void>(`/sheets/${sheetId}/tasks/${taskId}`, { method: 'DELETE' }),
    getSprintConfig: (sheetId: string) =>
      fetchApi<{ sprintConfig: SprintConfig | null }>(`/sheets/${sheetId}/sprint`).then((r) => r.sprintConfig),
    setSprintConfig: (sheetId: string, config: SprintConfig) =>
      fetchApi<{ sprintConfig: SprintConfig }>(`/sheets/${sheetId}/sprint`, {
        method: 'POST',
        body: JSON.stringify(config),
      }).then((r) => r.sprintConfig),
  },
  local: {
    createProject: (projectId: string, name: string) =>
      fetchApi<{ project: any }>('/local/projects', {
        method: 'POST',
        body: JSON.stringify({ projectId, name }),
      }),
    getTasks: (projectId: string) =>
      fetchApi<{ tasks: Task[] }>(`/local/projects/${projectId}/tasks`).then((r) => r.tasks),
    createTask: (projectId: string, task: Partial<Task>) =>
      fetchApi<{ task: Task }>(`/local/projects/${projectId}/tasks`, {
        method: 'POST',
        body: JSON.stringify(task),
      }).then((r) => r.task),
    updateTask: (projectId: string, taskId: string, updates: Partial<Task>) =>
      fetchApi<{ task: Task }>(`/local/projects/${projectId}/tasks/${taskId}`, {
        method: 'PUT',
        body: JSON.stringify(updates),
      }).then((r) => r.task),
    deleteTask: (projectId: string, taskId: string) =>
      fetchApi<void>(`/local/projects/${projectId}/tasks/${taskId}`, { method: 'DELETE' }),
    getSprintConfig: (projectId: string) =>
      fetchApi<{ sprintConfig: SprintConfig | null }>(`/local/projects/${projectId}/sprint`).then((r) => r.sprintConfig),
    setSprintConfig: (projectId: string, config: SprintConfig) =>
      fetchApi<{ sprintConfig: SprintConfig }>(`/local/projects/${projectId}/sprint`, {
        method: 'POST',
        body: JSON.stringify(config),
      }).then((r) => r.sprintConfig),
  },
};
