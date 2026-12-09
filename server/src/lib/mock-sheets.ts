import crypto from 'crypto';
import { Task } from '../types';

/**
 * In-memory mock Google Sheets store for local development
 * without OAuth credentials.
 */

const store = new Map<string, Task[]>();

// Seed a demo sheet
const DEMO_SHEET_ID = 'demo';
const now = new Date().toISOString();

store.set(DEMO_SHEET_ID, [
  {
    id: crypto.randomUUID(),
    title: 'Set up project structure',
    description: '',
    status: 'Done',
    priority: 'High',
    assignee: 'dev@pmog.local',
    due_date: '2026-04-10',
    created_at: now,
    updated_at: now,
    sprint: 'Sprint 1',
  },
  {
    id: crypto.randomUUID(),
    title: 'Design Kanban board UI',
    description: '',
    status: 'In Progress',
    priority: 'High',
    assignee: 'dev@pmog.local',
    due_date: '2026-04-12',
    created_at: now,
    updated_at: now,
    sprint: 'Sprint 1',
  },
  {
    id: crypto.randomUUID(),
    title: 'Implement Google Sheets integration',
    description: '',
    status: 'In Progress',
    priority: 'Medium',
    assignee: 'dev@pmog.local',
    due_date: '2026-04-14',
    created_at: now,
    updated_at: now,
    sprint: 'Sprint 1',
  },
  {
    id: crypto.randomUUID(),
    title: 'Add drag and drop functionality',
    description: '',
    status: 'Todo',
    priority: 'Medium',
    assignee: '',
    due_date: '2026-04-15',
    created_at: now,
    updated_at: now,
    sprint: 'Sprint 2',
  },
  {
    id: crypto.randomUUID(),
    title: 'Write unit tests',
    description: '',
    status: 'Todo',
    priority: 'Low',
    assignee: '',
    due_date: '2026-04-18',
    created_at: now,
    updated_at: now,
    sprint: 'Sprint 2',
  },
  {
    id: crypto.randomUUID(),
    title: 'Deploy to production',
    description: '',
    status: 'Todo',
    priority: 'High',
    assignee: '',
    due_date: '2026-04-20',
    created_at: now,
    updated_at: now,
    sprint: 'Sprint 2',
  },
]);

function getSheetTasks(sheetId: string): Task[] {
  if (!store.has(sheetId)) {
    store.set(sheetId, []);
  }
  return store.get(sheetId)!;
}

export async function validateSheet(
  _accessToken: string,
  sheetId: string,
): Promise<{ valid: boolean; errors: string[]; columns: string[] }> {
  const columns = ['id', 'title', 'status', 'priority', 'assignee', 'due_date', 'created_at', 'updated_at', 'sprint'];
  // Accept any sheetId in dev mode
  return { valid: true, errors: [], columns };
}

export async function getTasks(
  _accessToken: string,
  sheetId: string,
): Promise<Task[]> {
  return getSheetTasks(sheetId);
}

export async function createTask(
  _accessToken: string,
  sheetId: string,
  task: Partial<Task>,
): Promise<Task> {
  const tasks = getSheetTasks(sheetId);
  const now = new Date().toISOString();
  const newTask: Task = {
    id: crypto.randomUUID(),
    title: task.title ?? '',
    description: task.description ?? '',
    status: task.status ?? 'Todo',
    priority: task.priority ?? 'Medium',
    assignee: task.assignee ?? '',
    due_date: task.due_date ?? '',
    created_at: now,
    updated_at: now,
    sprint: task.sprint ?? '',
  };
  tasks.push(newTask);
  return newTask;
}

export async function updateTask(
  _accessToken: string,
  sheetId: string,
  taskId: string,
  updates: Partial<Task>,
): Promise<Task> {
  const tasks = getSheetTasks(sheetId);
  const idx = tasks.findIndex((t) => t.id === taskId);
  if (idx === -1) {
    throw Object.assign(new Error('Task not found.'), { statusCode: 404 });
  }
  tasks[idx] = {
    ...tasks[idx],
    ...updates,
    id: taskId,
    updated_at: new Date().toISOString(),
  };
  return tasks[idx];
}

export async function deleteTask(
  _accessToken: string,
  sheetId: string,
  taskId: string,
): Promise<void> {
  const tasks = getSheetTasks(sheetId);
  const idx = tasks.findIndex((t) => t.id === taskId);
  if (idx === -1) {
    throw Object.assign(new Error('Task not found.'), { statusCode: 404 });
  }
  tasks.splice(idx, 1);
}

export async function getPermission(): Promise<'owner' | 'editor' | 'viewer'> {
  return 'owner';
}

/**
 * Mock: List spreadsheets the user has access to.
 */
export async function listSpreadsheets(
  _accessToken: string,
): Promise<
  Array<{
    id: string;
    name: string;
    modifiedTime: string;
    ownedByMe: boolean;
  }>
> {
  return [
    {
      id: 'mock-spreadsheet-alpha',
      name: 'Project Alpha',
      modifiedTime: new Date().toISOString(),
      ownedByMe: true,
    },
    {
      id: 'mock-spreadsheet-sprint',
      name: 'Sprint Board',
      modifiedTime: new Date(Date.now() - 86400000).toISOString(),
      ownedByMe: true,
    },
    {
      id: 'mock-spreadsheet-bugs',
      name: 'Bug Tracker',
      modifiedTime: new Date(Date.now() - 172800000).toISOString(),
      ownedByMe: false,
    },
  ];
}

/**
 * Mock: Get all tabs/sheets in a specific spreadsheet.
 */
export async function getSheetTabs(
  _accessToken: string,
  _sheetId: string,
): Promise<
  Array<{
    sheetId: number;
    title: string;
    hidden: boolean;
    rowCount: number;
    columnCount: number;
  }>
> {
  return [
    {
      sheetId: 0,
      title: 'Tasks',
      hidden: false,
      rowCount: 1000,
      columnCount: 9,
    },
    {
      sheetId: 1,
      title: 'Archive',
      hidden: false,
      rowCount: 500,
      columnCount: 9,
    },
  ];
}

/**
 * Mock: Check permissions on a specific sheet tab.
 */
export async function checkSheetPermissions(
  _accessToken: string,
  _spreadsheetId: string,
  _tabTitle: string,
): Promise<{
  canEdit: boolean;
  permission: 'owner' | 'editor' | 'viewer';
  protectedRanges: Array<{
    description: string;
    range: string;
    warningOnly: boolean;
  }>;
  hasLockedCells: boolean;
}> {
  return {
    canEdit: true,
    permission: 'owner',
    protectedRanges: [],
    hasLockedCells: false,
  };
}

/**
 * Mock: Create a new spreadsheet with PMOG schema.
 */
export async function createSheet(
  _accessToken: string,
  title: string,
): Promise<{
  spreadsheetId: string;
  spreadsheetUrl: string;
  tabTitle: string;
}> {
  const mockId = `mock-${crypto.randomUUID().slice(0, 8)}`;
  return {
    spreadsheetId: mockId,
    spreadsheetUrl: `https://docs.google.com/spreadsheets/d/${mockId}/edit`,
    tabTitle: 'Tasks',
  };
}
