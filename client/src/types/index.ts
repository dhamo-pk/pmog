export interface Task {
  id: string;
  title: string;
  description: string;
  status: string;
  priority: 'Low' | 'Medium' | 'High';
  assignee: string;
  due_date: string;
  created_at: string;
  updated_at: string;
  sprint?: string;
}

export type ProjectMode = 'local' | 'google';

export interface Project {
  projectId: string;
  sheetId: string;
  name: string;
  mode: ProjectMode;
}

export interface SprintConfig {
  durationWeeks: number;
  startDate: string;
}

export interface User {
  id: string;
  email: string;
  name: string;
  avatar: string;
}

export interface Column {
  id: string;
  title: string;
  color: string;
}

export interface DriveSpreadsheet {
  id: string;
  name: string;
  modifiedTime: string;
  ownedByMe: boolean;
}

export interface SheetTab {
  sheetId: number;
  title: string;
  hidden: boolean;
  rowCount: number;
  columnCount: number;
}

export interface SheetPermissions {
  canEdit: boolean;
  permission: 'owner' | 'editor' | 'viewer';
  protectedRanges: Array<{
    description: string;
    range: string;
    warningOnly: boolean;
  }>;
  hasLockedCells: boolean;
}
