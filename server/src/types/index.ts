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

export interface Project {
  projectId: string;
  sheetId: string;
  name: string;
}

export interface User {
  id: string;
  email: string;
  name: string;
  avatar: string;
  accessToken: string;
  refreshToken: string;
  tokenExpiry?: number; // Unix ms timestamp when accessToken expires
}

export interface SprintConfig {
  durationWeeks: number;
  startDate: string;
}

export interface ProjectData {
  projectId: string;
  name: string;
  tasks: Task[];
  sprintConfig?: SprintConfig;
  createdAt: string;
}

/**
 * Extend Express types so req.user is typed as our User.
 */
declare global {
  namespace Express {
    interface User {
      id: string;
      email: string;
      name: string;
      avatar: string;
      accessToken: string;
      refreshToken: string;
      tokenExpiry?: number;
    }
  }
}
