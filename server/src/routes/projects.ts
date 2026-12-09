import { Router, Request, Response } from 'express';
import { requireAuth } from '../middleware/auth';
import * as googleSheets from '../lib/google-sheets';
import * as mockSheets from '../lib/mock-sheets';

const DEV_MODE = process.env.NODE_ENV !== 'production' && !process.env.GOOGLE_CLIENT_ID;
const sheetsLib = DEV_MODE ? mockSheets : googleSheets;

const router = Router();

// All project routes require authentication
router.use(requireAuth);

/**
 * GET /api/projects
 * Return an empty list -- projects are stored client-side.
 * This endpoint exists as a pass-through for validation.
 */
router.get('/', (_req: Request, res: Response) => {
  res.json({ projects: [] });
});

/**
 * POST /api/projects/connect
 * Connect a Google Sheet as a project. Validates the sheet schema before
 * confirming the connection.
 *
 * Body: { sheetId: string, name: string, projectId: string }
 */
router.post('/connect', async (req: Request, res: Response) => {
  try {
    const { sheetId, name, projectId } = req.body ?? {};

    if (!sheetId || typeof sheetId !== 'string') {
      res.status(400).json({ error: '"sheetId" is required and must be a string.' });
      return;
    }
    if (!name || typeof name !== 'string') {
      res.status(400).json({ error: '"name" is required and must be a string.' });
      return;
    }
    if (!projectId || typeof projectId !== 'string') {
      res.status(400).json({ error: '"projectId" is required and must be a string.' });
      return;
    }

    const user = req.user as Express.User;
    const validation = await sheetsLib.validateSheet(user.accessToken, sheetId);

    if (!validation.valid) {
      res.status(400).json({
        error: 'Sheet validation failed.',
        details: validation.errors,
      });
      return;
    }

    const permission = await sheetsLib.getPermission(user.accessToken, sheetId);

    res.json({
      project: { projectId, sheetId, name },
      columns: validation.columns,
      permission,
    });
  } catch (err: any) {
    const status = err?.code ?? err?.response?.status ?? 500;
    res.status(typeof status === 'number' ? status : 500).json({
      error: err.message ?? 'Failed to connect project.',
    });
  }
});

/**
 * GET /api/projects/spreadsheets
 * List all Google Spreadsheets the user has access to via Drive.
 * Returns up to 50 spreadsheets sorted by most-recently modified.
 */
router.get('/spreadsheets', async (req: Request, res: Response) => {
  try {
    const user = req.user as Express.User;
    const spreadsheets = await sheetsLib.listSpreadsheets(user.accessToken);
    res.json({ spreadsheets });
  } catch (err: any) {
    const status = err?.statusCode ?? err?.code ?? err?.response?.status ?? 500;
    const httpStatus = typeof status === 'number' && status >= 400 && status < 600 ? status : 500;
    res.status(httpStatus).json({
      error: err.message ?? 'Failed to list spreadsheets.',
    });
  }
});

/**
 * POST /api/projects/create-sheet
 * Create a new Google Spreadsheet with the PMOG schema headers pre-populated.
 *
 * Body: { title: string }
 */
router.post('/create-sheet', async (req: Request, res: Response) => {
  try {
    const { title } = req.body ?? {};

    if (!title || typeof title !== 'string' || !title.trim()) {
      res.status(400).json({ error: '"title" is required and must be a non-empty string.' });
      return;
    }

    const user = req.user as Express.User;
    const result = await sheetsLib.createSheet(user.accessToken, title.trim());
    res.status(201).json(result);
  } catch (err: any) {
    const status = err?.statusCode ?? err?.code ?? err?.response?.status ?? 500;
    const httpStatus = typeof status === 'number' && status >= 400 && status < 600 ? status : 500;
    res.status(httpStatus).json({
      error: err.message ?? 'Failed to create spreadsheet.',
    });
  }
});

/**
 * GET /api/projects/:spreadsheetId/tabs
 * Get all tabs/sheets in a specific spreadsheet, with metadata
 * (hidden status, row/column counts).
 */
router.get('/:spreadsheetId/tabs', async (req: Request, res: Response) => {
  try {
    const spreadsheetId = req.params.spreadsheetId as string;
    const user = req.user as Express.User;
    const tabs = await sheetsLib.getSheetTabs(user.accessToken, spreadsheetId);
    res.json({ tabs });
  } catch (err: any) {
    const status = err?.statusCode ?? err?.code ?? err?.response?.status ?? 500;
    let httpStatus = typeof status === 'number' && status >= 400 && status < 600 ? status : 500;
    if (status === 404) httpStatus = 404;
    res.status(httpStatus).json({
      error: err.message ?? 'Failed to get sheet tabs.',
    });
  }
});

/**
 * GET /api/projects/:spreadsheetId/tabs/:tabTitle/permissions
 * Check detailed permissions on a specific sheet tab, including
 * protected ranges and edit capability.
 */
router.get('/:spreadsheetId/tabs/:tabTitle/permissions', async (req: Request, res: Response) => {
  try {
    const spreadsheetId = req.params.spreadsheetId as string;
    const tabTitle = req.params.tabTitle as string;
    const user = req.user as Express.User;
    const permissions = await sheetsLib.checkSheetPermissions(
      user.accessToken,
      spreadsheetId,
      tabTitle,
    );
    res.json(permissions);
  } catch (err: any) {
    const status = err?.statusCode ?? err?.code ?? err?.response?.status ?? 500;
    let httpStatus = typeof status === 'number' && status >= 400 && status < 600 ? status : 500;
    if (status === 404) httpStatus = 404;
    if (status === 403) httpStatus = 403;
    res.status(httpStatus).json({
      error: err.message ?? 'Failed to check permissions.',
    });
  }
});

export default router;
