import { Router, Request, Response } from 'express';
import { requireAuth } from '../middleware/auth';
import * as googleSheets from '../lib/google-sheets';
import * as mockSheets from '../lib/mock-sheets';
import { getSheetSprintConfig, setSheetSprintConfig } from '../lib/local-storage';

const DEV_MODE = process.env.NODE_ENV !== 'production' && !process.env.GOOGLE_CLIENT_ID;
const sheets = DEV_MODE ? mockSheets : googleSheets;
const {
  validateSheet,
  getTasks,
  createTask,
  updateTask,
  deleteTask,
  listSpreadsheets,
  getSheetTabs,
  checkSheetPermissions,
  createSheet,
} = sheets;

const router = Router();

// All sheet routes require authentication
router.use(requireAuth);

/**
 * GET /api/sheets/:sheetId/validate
 * Validate that a sheet has the required PMOG columns.
 */
router.get('/:sheetId/validate', async (req: Request, res: Response) => {
  try {
    const sheetId = req.params.sheetId as string;
    const user = req.user as Express.User;
    const result = await validateSheet(user.accessToken, sheetId);

    if (!result.valid) {
      res.status(400).json(result);
      return;
    }

    res.json(result);
  } catch (err: any) {
    handleGoogleError(err, res);
  }
});

/**
 * GET /api/sheets/:sheetId/tasks
 * Read all task rows from the sheet.
 */
router.get('/:sheetId/tasks', async (req: Request, res: Response) => {
  try {
    const sheetId = req.params.sheetId as string;
    const user = req.user as Express.User;
    const tasks = await getTasks(user.accessToken, sheetId);
    res.json({ tasks });
  } catch (err: any) {
    handleGoogleError(err, res);
  }
});

/**
 * POST /api/sheets/:sheetId/tasks
 * Create a new task (append row to the sheet).
 *
 * Body: Partial<Task> (title is required)
 */
router.post('/:sheetId/tasks', async (req: Request, res: Response) => {
  try {
    const sheetId = req.params.sheetId as string;
    const user = req.user as Express.User;
    const body = req.body ?? {};

    if (!body.title || typeof body.title !== 'string' || !body.title.trim()) {
      res.status(400).json({ error: '"title" is required.' });
      return;
    }

    const task = await createTask(user.accessToken, sheetId, body);
    res.status(201).json({ task });
  } catch (err: any) {
    handleGoogleError(err, res);
  }
});

/**
 * PUT /api/sheets/:sheetId/tasks/:taskId
 * Update an existing task row.
 *
 * Body: Partial<Task>
 */
router.put('/:sheetId/tasks/:taskId', async (req: Request, res: Response) => {
  try {
    const sheetId = req.params.sheetId as string;
    const taskId = req.params.taskId as string;
    const user = req.user as Express.User;
    const updates = req.body ?? {};

    if (Object.keys(updates).length === 0) {
      res.status(400).json({ error: 'No updates provided.' });
      return;
    }

    const task = await updateTask(user.accessToken, sheetId, taskId, updates);
    res.json({ task });
  } catch (err: any) {
    handleGoogleError(err, res);
  }
});

/**
 * DELETE /api/sheets/:sheetId/tasks/:taskId
 * Delete a task row from the sheet.
 */
router.delete(
  '/:sheetId/tasks/:taskId',
  async (req: Request, res: Response) => {
    try {
      const sheetId = req.params.sheetId as string;
      const taskId = req.params.taskId as string;
      const user = req.user as Express.User;
      await deleteTask(user.accessToken, sheetId, taskId);
      res.json({ message: 'Task deleted.' });
    } catch (err: any) {
      handleGoogleError(err, res);
    }
  },
);

/**
 * GET /api/sheets/:sheetId/sprint
 * Read sprint configuration for a Google Sheets project (stored locally).
 */
router.get('/:sheetId/sprint', async (req: Request, res: Response) => {
  try {
    const config = await getSheetSprintConfig(req.params.sheetId as string);
    res.json({ sprintConfig: config });
  } catch (err: any) {
    handleGoogleError(err, res);
  }
});

/**
 * POST /api/sheets/:sheetId/sprint
 * Save sprint configuration for a Google Sheets project (stored locally).
 *
 * Body: { durationWeeks: number, startDate: string }
 */
router.post('/:sheetId/sprint', async (req: Request, res: Response) => {
  try {
    const { durationWeeks, startDate } = req.body ?? {};

    if (
      typeof durationWeeks !== 'number' ||
      ![1, 2, 3, 4].includes(durationWeeks)
    ) {
      res.status(400).json({
        error: '"durationWeeks" must be one of: 1, 2, 3, 4.',
      });
      return;
    }

    if (
      !startDate ||
      typeof startDate !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}/.test(startDate) ||
      isNaN(Date.parse(startDate))
    ) {
      res.status(400).json({
        error: '"startDate" must be a valid ISO date string.',
      });
      return;
    }

    const config = await setSheetSprintConfig(req.params.sheetId as string, {
      durationWeeks,
      startDate,
    });
    res.json({ sprintConfig: config });
  } catch (err: any) {
    handleGoogleError(err, res);
  }
});

/**
 * Map Google API errors to appropriate HTTP status codes.
 */
function handleGoogleError(err: any, res: Response): void {
  const statusCode =
    err.statusCode ??
    err.code ??
    err.response?.status ??
    500;

  const status = typeof statusCode === 'number' && statusCode >= 400 && statusCode < 600
    ? statusCode
    : 500;

  res.status(status).json({
    error: err.message ?? 'An unexpected error occurred.',
  });
}

export default router;
