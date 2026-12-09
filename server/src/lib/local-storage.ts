import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import XLSX from 'xlsx';
import { Task, ProjectData, SprintConfig } from '../types';

// ---------------------------------------------------------------------------
// Data directory setup
// ---------------------------------------------------------------------------

const DATA_DIR = path.resolve(__dirname, '../../data');
fs.mkdirSync(DATA_DIR, { recursive: true });

// ---------------------------------------------------------------------------
// Column definitions
// ---------------------------------------------------------------------------

const TASK_HEADERS = [
  'id', 'title', 'description', 'status', 'priority',
  'assignee', 'due_date', 'created_at', 'updated_at', 'sprint',
];

const SPRINT_HEADERS = ['durationWeeks', 'startDate'];

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

function sanitizeId(id: string): string {
  const safe = id.replace(/[^a-zA-Z0-9_-]/g, '');
  if (!safe) {
    throw Object.assign(new Error('Invalid project ID.'), { statusCode: 400 });
  }
  return safe;
}

function projectFilePath(projectId: string): string {
  return path.join(DATA_DIR, `${sanitizeId(projectId)}.xlsx`);
}

function sprintFilePath(sheetId: string): string {
  return path.join(DATA_DIR, `sprint-${sanitizeId(sheetId)}.xlsx`);
}

function readWorkbook(filePath: string): XLSX.WorkBook {
  try {
    return XLSX.readFile(filePath);
  } catch (err: any) {
    if (err.code === 'ENOENT') {
      throw Object.assign(new Error('Project not found.'), { statusCode: 404 });
    }
    throw err;
  }
}

function writeWorkbook(wb: XLSX.WorkBook, filePath: string): void {
  const tmpPath = `${filePath}.tmp.${crypto.randomUUID().slice(0, 8)}`;
  XLSX.writeFile(wb, tmpPath);
  fs.renameSync(tmpPath, filePath);
}

function tasksFromSheet(ws: XLSX.WorkSheet): Task[] {
  const rows = XLSX.utils.sheet_to_json<Record<string, string>>(ws, { defval: '' });
  return rows.map((row) => ({
    id: String(row.id ?? ''),
    title: String(row.title ?? ''),
    description: String(row.description ?? ''),
    status: String(row.status ?? 'Todo'),
    priority: (row.priority as Task['priority']) || 'Medium',
    assignee: String(row.assignee ?? ''),
    due_date: String(row.due_date ?? ''),
    created_at: String(row.created_at ?? ''),
    updated_at: String(row.updated_at ?? ''),
    sprint: String(row.sprint ?? ''),
  }));
}

function tasksToSheet(tasks: Task[]): XLSX.WorkSheet {
  const ws = XLSX.utils.json_to_sheet(tasks, { header: TASK_HEADERS });
  ws['!cols'] = [
    { wch: 36 }, { wch: 40 }, { wch: 50 }, { wch: 18 }, { wch: 10 },
    { wch: 25 }, { wch: 12 }, { wch: 24 }, { wch: 24 }, { wch: 12 },
  ];
  return ws;
}

function readProjectMeta(wb: XLSX.WorkBook): { name: string; createdAt: string } {
  const metaSheet = wb.Sheets['_meta'];
  if (metaSheet) {
    const rows = XLSX.utils.sheet_to_json<Record<string, string>>(metaSheet, { defval: '' });
    if (rows.length > 0) {
      return {
        name: String(rows[0].name ?? ''),
        createdAt: String(rows[0].createdAt ?? ''),
      };
    }
  }
  return { name: '', createdAt: '' };
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export async function createLocalProject(
  projectId: string,
  name: string,
): Promise<ProjectData> {
  const filePath = projectFilePath(projectId);

  if (fs.existsSync(filePath)) {
    throw Object.assign(new Error('Project already exists.'), { statusCode: 409 });
  }

  const now = new Date().toISOString();
  const wb = XLSX.utils.book_new();

  // Tasks sheet with headers
  const tasksWs = XLSX.utils.aoa_to_sheet([TASK_HEADERS]);
  tasksWs['!cols'] = [
    { wch: 36 }, { wch: 40 }, { wch: 50 }, { wch: 18 }, { wch: 10 },
    { wch: 25 }, { wch: 12 }, { wch: 24 }, { wch: 24 }, { wch: 12 },
  ];
  XLSX.utils.book_append_sheet(wb, tasksWs, 'Tasks');

  // Meta sheet
  const metaWs = XLSX.utils.json_to_sheet([{ name, createdAt: now }]);
  XLSX.utils.book_append_sheet(wb, metaWs, '_meta');

  writeWorkbook(wb, filePath);
  return { projectId, name, tasks: [], createdAt: now };
}

export async function getLocalProject(projectId: string): Promise<ProjectData> {
  const filePath = projectFilePath(projectId);
  const wb = readWorkbook(filePath);
  const tasks = wb.Sheets['Tasks'] ? tasksFromSheet(wb.Sheets['Tasks']) : [];
  const meta = readProjectMeta(wb);

  let sprintConfig: SprintConfig | undefined;
  const sprintSheet = wb.Sheets['_sprint'];
  if (sprintSheet) {
    const rows = XLSX.utils.sheet_to_json<Record<string, any>>(sprintSheet, { defval: '' });
    if (rows.length > 0) {
      sprintConfig = {
        durationWeeks: Number(rows[0].durationWeeks) || 2,
        startDate: String(rows[0].startDate ?? ''),
      };
    }
  }

  return { projectId, name: meta.name, tasks, sprintConfig, createdAt: meta.createdAt };
}

export async function validateSheet(
  _accessToken: string,
  projectId: string,
): Promise<{ valid: boolean; errors: string[]; columns: string[] }> {
  try {
    readWorkbook(projectFilePath(projectId));
    return { valid: true, errors: [], columns: TASK_HEADERS };
  } catch {
    return { valid: false, errors: ['Project not found.'], columns: [] };
  }
}

export async function getTasks(
  _accessToken: string,
  projectId: string,
): Promise<Task[]> {
  const wb = readWorkbook(projectFilePath(projectId));
  return wb.Sheets['Tasks'] ? tasksFromSheet(wb.Sheets['Tasks']) : [];
}

export async function createTask(
  _accessToken: string,
  projectId: string,
  task: Partial<Task>,
): Promise<Task> {
  const filePath = projectFilePath(projectId);
  const wb = readWorkbook(filePath);
  const tasks = wb.Sheets['Tasks'] ? tasksFromSheet(wb.Sheets['Tasks']) : [];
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
  wb.Sheets['Tasks'] = tasksToSheet(tasks);
  writeWorkbook(wb, filePath);
  return newTask;
}

export async function updateTask(
  _accessToken: string,
  projectId: string,
  taskId: string,
  updates: Partial<Task>,
): Promise<Task> {
  const filePath = projectFilePath(projectId);
  const wb = readWorkbook(filePath);
  const tasks = wb.Sheets['Tasks'] ? tasksFromSheet(wb.Sheets['Tasks']) : [];
  const idx = tasks.findIndex((t) => t.id === taskId);

  if (idx === -1) {
    throw Object.assign(new Error('Task not found.'), { statusCode: 404 });
  }

  tasks[idx] = { ...tasks[idx], ...updates, id: taskId, updated_at: new Date().toISOString() };
  wb.Sheets['Tasks'] = tasksToSheet(tasks);
  writeWorkbook(wb, filePath);
  return tasks[idx];
}

export async function deleteTask(
  _accessToken: string,
  projectId: string,
  taskId: string,
): Promise<void> {
  const filePath = projectFilePath(projectId);
  const wb = readWorkbook(filePath);
  const tasks = wb.Sheets['Tasks'] ? tasksFromSheet(wb.Sheets['Tasks']) : [];
  const idx = tasks.findIndex((t) => t.id === taskId);

  if (idx === -1) {
    throw Object.assign(new Error('Task not found.'), { statusCode: 404 });
  }

  tasks.splice(idx, 1);
  wb.Sheets['Tasks'] = tasksToSheet(tasks);
  writeWorkbook(wb, filePath);
}

export async function getSprintConfig(projectId: string): Promise<SprintConfig | null> {
  const wb = readWorkbook(projectFilePath(projectId));
  const ws = wb.Sheets['_sprint'];
  if (!ws) return null;
  const rows = XLSX.utils.sheet_to_json<Record<string, any>>(ws, { defval: '' });
  if (rows.length === 0) return null;
  return { durationWeeks: Number(rows[0].durationWeeks) || 2, startDate: String(rows[0].startDate ?? '') };
}

export async function setSprintConfig(projectId: string, config: SprintConfig): Promise<SprintConfig> {
  const filePath = projectFilePath(projectId);
  const wb = readWorkbook(filePath);
  const sprintWs = XLSX.utils.json_to_sheet([config], { header: SPRINT_HEADERS });

  if (wb.SheetNames.includes('_sprint')) {
    wb.Sheets['_sprint'] = sprintWs;
  } else {
    XLSX.utils.book_append_sheet(wb, sprintWs, '_sprint');
  }

  writeWorkbook(wb, filePath);
  return config;
}

export async function getPermission(): Promise<'owner' | 'editor' | 'viewer'> {
  return 'owner';
}

// ---------------------------------------------------------------------------
// Sprint config for Google Sheets projects (stored in a local xlsx)
// ---------------------------------------------------------------------------

export async function getSheetSprintConfig(sheetId: string): Promise<SprintConfig | null> {
  const filePath = sprintFilePath(sheetId);
  try {
    const wb = XLSX.readFile(filePath);
    const ws = wb.Sheets['Sprint'];
    if (!ws) return null;
    const rows = XLSX.utils.sheet_to_json<Record<string, any>>(ws, { defval: '' });
    if (rows.length === 0) return null;
    return { durationWeeks: Number(rows[0].durationWeeks) || 2, startDate: String(rows[0].startDate ?? '') };
  } catch (err: any) {
    if (err.code === 'ENOENT') return null;
    throw err;
  }
}

export async function setSheetSprintConfig(sheetId: string, config: SprintConfig): Promise<SprintConfig> {
  const filePath = sprintFilePath(sheetId);
  let wb: XLSX.WorkBook;
  try { wb = XLSX.readFile(filePath); } catch { wb = XLSX.utils.book_new(); }

  const ws = XLSX.utils.json_to_sheet([config], { header: SPRINT_HEADERS });
  if (wb.SheetNames.includes('Sprint')) { wb.Sheets['Sprint'] = ws; }
  else { XLSX.utils.book_append_sheet(wb, ws, 'Sprint'); }

  writeWorkbook(wb, filePath);
  return config;
}

// ---------------------------------------------------------------------------
// Stubs for Drive-related functions (not applicable for local storage)
// ---------------------------------------------------------------------------

export async function listSpreadsheets(): Promise<any[]> { return []; }
export async function getSheetTabs(): Promise<any[]> { return []; }
export async function checkSheetPermissions(): Promise<any> {
  return { canEdit: true, permission: 'owner', protectedRanges: [], hasLockedCells: false };
}
export async function createSheet(): Promise<any> {
  return { spreadsheetId: '', spreadsheetUrl: '', tabTitle: '' };
}
