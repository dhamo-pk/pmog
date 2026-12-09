import { google, sheets_v4 } from 'googleapis';
import { drive_v3 } from 'googleapis';
import crypto from 'crypto';
import { Task } from '../types';

/**
 * Create an authenticated Google Drive client using the user's OAuth
 * access token.
 */
function createDriveClient(accessToken: string): drive_v3.Drive {
  const auth = new google.auth.OAuth2();
  auth.setCredentials({ access_token: accessToken });
  return google.drive({ version: 'v3', auth });
}

/** Columns that must be present in the first row of the sheet. */
const REQUIRED_COLUMNS = [
  'id',
  'title',
  'description',
  'status',
  'priority',
  'assignee',
  'due_date',
  'created_at',
  'updated_at',
];

/** All recognised columns (required + optional). */
const ALL_COLUMNS = [...REQUIRED_COLUMNS, 'sprint'];

/**
 * Create an authenticated Google Sheets client using the user's OAuth
 * access token.
 */
export function createSheetsClient(accessToken: string): sheets_v4.Sheets {
  const auth = new google.auth.OAuth2();
  auth.setCredentials({ access_token: accessToken });
  return google.sheets({ version: 'v4', auth });
}

/**
 * Validate that the target sheet has the expected header columns.
 */
export async function validateSheet(
  accessToken: string,
  sheetId: string,
): Promise<{ valid: boolean; errors: string[]; columns: string[] }> {
  const sheets = createSheetsClient(accessToken);
  const errors: string[] = [];

  try {
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId: sheetId,
      range: 'Tasks!1:1',
    });

    const headerRow = response.data.values?.[0] ?? [];
    const columns = headerRow.map((c: string) =>
      String(c).trim().toLowerCase(),
    );

    for (const col of REQUIRED_COLUMNS) {
      if (!columns.includes(col)) {
        errors.push(`Missing required column: "${col}"`);
      }
    }

    return { valid: errors.length === 0, errors, columns };
  } catch (err: any) {
    const status = err?.code ?? err?.response?.status;
    if (status === 404) {
      return { valid: false, errors: ['Spreadsheet not found.'], columns: [] };
    }
    if (status === 403) {
      return {
        valid: false,
        errors: ['You do not have access to this spreadsheet.'],
        columns: [],
      };
    }
    return {
      valid: false,
      errors: [`Failed to read spreadsheet: ${err.message ?? err}`],
      columns: [],
    };
  }
}

/**
 * Read all task rows from the sheet (row 1 = headers, rows 2+ = data).
 */
export async function getTasks(
  accessToken: string,
  sheetId: string,
): Promise<Task[]> {
  const sheets = createSheetsClient(accessToken);

  const response = await sheets.spreadsheets.values.get({
    spreadsheetId: sheetId,
    range: 'Tasks',
  });

  const rows = response.data.values;
  if (!rows || rows.length < 2) {
    return [];
  }

  const headers = rows[0].map((h: string) => String(h).trim().toLowerCase());
  const tasks: Task[] = [];

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    const task: Record<string, string> = {};
    for (let j = 0; j < headers.length; j++) {
      task[headers[j]] = row[j] ?? '';
    }
    // Generate an id for rows that don't have one
    if (!task.id) {
      task.id = `row-${i}`;
    }
    tasks.push(task as unknown as Task);
  }

  return tasks;
}

/**
 * Append a new task row to the sheet.
 * Generates a UUID for the id and sets created_at / updated_at.
 */
export async function createTask(
  accessToken: string,
  sheetId: string,
  task: Partial<Task>,
): Promise<Task> {
  const sheets = createSheetsClient(accessToken);
  const now = new Date().toISOString();

  // Read headers to determine column order
  const headerRes = await sheets.spreadsheets.values.get({
    spreadsheetId: sheetId,
    range: 'Tasks!1:1',
  });
  const headers = (headerRes.data.values?.[0] ?? []).map((h: string) =>
    String(h).trim().toLowerCase(),
  );

  const newTask: Task = {
    id: crypto.randomUUID(),
    title: task.title ?? '',
    description: task.description ?? '',
    status: task.status ?? 'To Do',
    priority: task.priority ?? 'Medium',
    assignee: task.assignee ?? '',
    due_date: task.due_date ?? '',
    created_at: now,
    updated_at: now,
    sprint: task.sprint ?? '',
  };

  const taskRecord = newTask as unknown as Record<string, string>;
  const row = headers.map((h: string) => taskRecord[h] ?? '');

  await sheets.spreadsheets.values.append({
    spreadsheetId: sheetId,
    range: 'Tasks',
    valueInputOption: 'USER_ENTERED',
    insertDataOption: 'INSERT_ROWS',
    requestBody: { values: [row] },
  });

  return newTask;
}

/**
 * Update an existing task row identified by its id.
 */
export async function updateTask(
  accessToken: string,
  sheetId: string,
  taskId: string,
  updates: Partial<Task>,
): Promise<Task> {
  const sheets = createSheetsClient(accessToken);

  // Read the full sheet to locate the row
  const response = await sheets.spreadsheets.values.get({
    spreadsheetId: sheetId,
    range: 'Tasks',
  });

  const rows = response.data.values;
  if (!rows || rows.length < 2) {
    throw Object.assign(new Error('Task not found.'), { statusCode: 404 });
  }

  const headers = rows[0].map((h: string) => String(h).trim().toLowerCase());
  const idCol = headers.indexOf('id');
  if (idCol === -1) {
    throw Object.assign(new Error('Sheet missing "id" column.'), {
      statusCode: 400,
    });
  }

  let rowIndex = -1;
  for (let i = 1; i < rows.length; i++) {
    if (rows[i][idCol] === taskId) {
      rowIndex = i;
      break;
    }
  }

  if (rowIndex === -1) {
    throw Object.assign(new Error('Task not found.'), { statusCode: 404 });
  }

  // Build updated row
  const existingTask: Record<string, string> = {};
  for (let j = 0; j < headers.length; j++) {
    existingTask[headers[j]] = rows[rowIndex][j] ?? '';
  }

  const merged = {
    ...existingTask,
    ...updates,
    id: taskId, // prevent overwriting id
    updated_at: new Date().toISOString(),
  };

  const updatedRow = headers.map(
    (h: string) => (merged as Record<string, string>)[h] ?? '',
  );

  // Sheets rows are 1-indexed, and our rowIndex is 0-indexed from the values
  // array, so the actual sheet row number is rowIndex + 1.
  const sheetRowNumber = rowIndex + 1;
  await sheets.spreadsheets.values.update({
    spreadsheetId: sheetId,
    range: `Tasks!A${sheetRowNumber}`,
    valueInputOption: 'USER_ENTERED',
    requestBody: { values: [updatedRow] },
  });

  return merged as Task;
}

/**
 * Delete a task row by its id.
 */
export async function deleteTask(
  accessToken: string,
  sheetId: string,
  taskId: string,
): Promise<void> {
  const sheets = createSheetsClient(accessToken);

  // Read all values to find the row index
  const response = await sheets.spreadsheets.values.get({
    spreadsheetId: sheetId,
    range: 'Tasks',
  });

  const rows = response.data.values;
  if (!rows || rows.length < 2) {
    throw Object.assign(new Error('Task not found.'), { statusCode: 404 });
  }

  const headers = rows[0].map((h: string) => String(h).trim().toLowerCase());
  const idCol = headers.indexOf('id');
  if (idCol === -1) {
    throw Object.assign(new Error('Sheet missing "id" column.'), {
      statusCode: 400,
    });
  }

  let rowIndex = -1;
  for (let i = 1; i < rows.length; i++) {
    if (rows[i][idCol] === taskId) {
      rowIndex = i;
      break;
    }
  }

  if (rowIndex === -1) {
    throw Object.assign(new Error('Task not found.'), { statusCode: 404 });
  }

  // We need the numeric sheet ID (gid) for the delete request.
  const meta = await sheets.spreadsheets.get({
    spreadsheetId: sheetId,
    fields: 'sheets.properties',
  });
  const firstSheet = meta.data.sheets?.[0];
  const numericSheetId = firstSheet?.properties?.sheetId ?? 0;

  await sheets.spreadsheets.batchUpdate({
    spreadsheetId: sheetId,
    requestBody: {
      requests: [
        {
          deleteDimension: {
            range: {
              sheetId: numericSheetId,
              dimension: 'ROWS',
              startIndex: rowIndex,
              endIndex: rowIndex + 1,
            },
          },
        },
      ],
    },
  });
}

/**
 * Determine the user's permission level on the spreadsheet.
 */
export async function getPermission(
  accessToken: string,
  sheetId: string,
): Promise<'owner' | 'editor' | 'viewer'> {
  const drive = google.drive({
    version: 'v3',
    auth: (() => {
      const auth = new google.auth.OAuth2();
      auth.setCredentials({ access_token: accessToken });
      return auth;
    })(),
  });

  try {
    const file = await drive.files.get({
      fileId: sheetId,
      fields: 'capabilities',
    });

    const caps = file.data.capabilities;
    if (caps?.canEdit) {
      // Distinguishing owner from editor requires checking ownedByMe
      const ownerCheck = await drive.files.get({
        fileId: sheetId,
        fields: 'ownedByMe',
      });
      return ownerCheck.data.ownedByMe ? 'owner' : 'editor';
    }

    return 'viewer';
  } catch {
    return 'viewer';
  }
}

/**
 * List all Google Spreadsheets the user has access to via Drive.
 * Returns up to 50 spreadsheets sorted by most-recently modified.
 */
export async function listSpreadsheets(
  accessToken: string,
): Promise<
  Array<{
    id: string;
    name: string;
    modifiedTime: string;
    ownedByMe: boolean;
  }>
> {
  const drive = createDriveClient(accessToken);

  const response = await drive.files.list({
    q: "mimeType='application/vnd.google-apps.spreadsheet' and trashed=false",
    fields: 'files(id,name,modifiedTime,ownedByMe)',
    orderBy: 'modifiedTime desc',
    pageSize: 50,
  });

  const files = response.data.files ?? [];
  return files.map((f) => ({
    id: f.id!,
    name: f.name!,
    modifiedTime: f.modifiedTime!,
    ownedByMe: f.ownedByMe ?? false,
  }));
}

/**
 * Get all tabs/sheets in a specific spreadsheet, with metadata.
 */
export async function getSheetTabs(
  accessToken: string,
  sheetId: string,
): Promise<
  Array<{
    sheetId: number;
    title: string;
    hidden: boolean;
    rowCount: number;
    columnCount: number;
  }>
> {
  const sheets = createSheetsClient(accessToken);

  const response = await sheets.spreadsheets.get({
    spreadsheetId: sheetId,
    fields: 'sheets.properties',
  });

  const sheetsData = response.data.sheets ?? [];
  return sheetsData.map((s) => ({
    sheetId: s.properties?.sheetId ?? 0,
    title: s.properties?.title ?? '',
    hidden: s.properties?.hidden ?? false,
    rowCount: s.properties?.gridProperties?.rowCount ?? 0,
    columnCount: s.properties?.gridProperties?.columnCount ?? 0,
  }));
}

/**
 * Check detailed permissions on a specific sheet tab, including
 * protected ranges and whether the user can edit.
 */
export async function checkSheetPermissions(
  accessToken: string,
  spreadsheetId: string,
  tabTitle: string,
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
  const sheets = createSheetsClient(accessToken);

  // Fetch protected ranges and sheet properties in one call
  const response = await sheets.spreadsheets.get({
    spreadsheetId,
    fields: 'sheets.properties,sheets.protectedRanges',
  });

  // Find the target tab
  const targetSheet = response.data.sheets?.find(
    (s) => s.properties?.title === tabTitle,
  );

  if (!targetSheet) {
    throw Object.assign(new Error(`Tab "${tabTitle}" not found.`), {
      statusCode: 404,
    });
  }

  // Get the user's permission level via Drive
  const permission = await getPermission(accessToken, spreadsheetId);
  const canEdit = permission === 'owner' || permission === 'editor';

  // Map protected ranges for this specific tab
  const tabSheetId = targetSheet.properties?.sheetId ?? 0;
  const rawProtected = targetSheet.protectedRanges ?? [];

  const protectedRanges = rawProtected.map((pr) => {
    const r = pr.range;
    let rangeStr = tabTitle;
    if (r && r.startRowIndex != null && r.endRowIndex != null) {
      rangeStr = `${tabTitle}!R${r.startRowIndex + 1}:R${r.endRowIndex}`;
      if (r.startColumnIndex != null && r.endColumnIndex != null) {
        rangeStr = `${tabTitle}!R${r.startRowIndex + 1}C${r.startColumnIndex + 1}:R${r.endRowIndex}C${r.endColumnIndex}`;
      }
    }
    return {
      description: pr.description ?? '',
      range: rangeStr,
      warningOnly: pr.warningOnly ?? false,
    };
  });

  const hasLockedCells = protectedRanges.some((pr) => !pr.warningOnly);

  return {
    canEdit,
    permission,
    protectedRanges,
    hasLockedCells,
  };
}

/**
 * Create a new Google Spreadsheet with the PMOG schema headers
 * pre-populated in a "Tasks" tab.
 */
export async function createSheet(
  accessToken: string,
  title: string,
): Promise<{
  spreadsheetId: string;
  spreadsheetUrl: string;
  tabTitle: string;
}> {
  const sheets = createSheetsClient(accessToken);

  const response = await sheets.spreadsheets.create({
    requestBody: {
      properties: {
        title,
      },
      sheets: [
        {
          properties: {
            title: 'Tasks',
          },
        },
      ],
    },
  });

  const spreadsheetId = response.data.spreadsheetId!;
  const spreadsheetUrl = response.data.spreadsheetUrl!;

  // Write the PMOG schema headers to row 1
  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: 'Tasks!A1',
    valueInputOption: 'RAW',
    requestBody: {
      values: [ALL_COLUMNS],
    },
  });

  return {
    spreadsheetId,
    spreadsheetUrl,
    tabTitle: 'Tasks',
  };
}
