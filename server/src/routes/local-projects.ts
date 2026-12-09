import { Router, Request, Response } from 'express';
import * as localStorage from '../lib/local-storage';

const router = Router();

// ---------------------------------------------------------------------------
// Validation helpers
// ---------------------------------------------------------------------------

const VALID_DURATION_WEEKS = [1, 2, 3, 4];

function isValidISODate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}/.test(value) && !isNaN(Date.parse(value));
}

// ---------------------------------------------------------------------------
// Project endpoints
// ---------------------------------------------------------------------------

/**
 * POST /api/local/projects
 * Create a new local project.
 *
 * Body: { projectId: string, name: string }
 */
router.post('/projects', async (req: Request, res: Response) => {
  try {
    const { projectId, name } = req.body ?? {};

    if (!projectId || typeof projectId !== 'string' || !projectId.trim()) {
      res.status(400).json({ error: '"projectId" is required.' });
      return;
    }
    if (!name || typeof name !== 'string' || !name.trim()) {
      res.status(400).json({ error: '"name" is required.' });
      return;
    }

    const project = await localStorage.createLocalProject(
      projectId.trim(),
      name.trim(),
    );
    res.status(201).json({ project });
  } catch (err: any) {
    handleError(err, res);
  }
});

/**
 * GET /api/local/projects/:projectId
 * Get a local project and its metadata.
 */
router.get('/projects/:projectId', async (req: Request, res: Response) => {
  try {
    const projectId = req.params.projectId as string;
    const project = await localStorage.getLocalProject(projectId);
    res.json({ project });
  } catch (err: any) {
    handleError(err, res);
  }
});

// ---------------------------------------------------------------------------
// Task endpoints
// ---------------------------------------------------------------------------

/**
 * GET /api/local/projects/:projectId/tasks
 * List all tasks in a local project.
 */
router.get(
  '/projects/:projectId/tasks',
  async (req: Request, res: Response) => {
    try {
      const projectId = req.params.projectId as string;
      const tasks = await localStorage.getTasks('', projectId);
      res.json({ tasks });
    } catch (err: any) {
      handleError(err, res);
    }
  },
);

/**
 * POST /api/local/projects/:projectId/tasks
 * Create a new task in a local project.
 *
 * Body: Partial<Task> (title is required)
 */
router.post(
  '/projects/:projectId/tasks',
  async (req: Request, res: Response) => {
    try {
      const body = req.body ?? {};

      if (!body.title || typeof body.title !== 'string' || !body.title.trim()) {
        res.status(400).json({ error: '"title" is required.' });
        return;
      }

      const projectId = req.params.projectId as string;
      const task = await localStorage.createTask('', projectId, body);
      res.status(201).json({ task });
    } catch (err: any) {
      handleError(err, res);
    }
  },
);

/**
 * PUT /api/local/projects/:projectId/tasks/:taskId
 * Update a task in a local project.
 *
 * Body: Partial<Task>
 */
router.put(
  '/projects/:projectId/tasks/:taskId',
  async (req: Request, res: Response) => {
    try {
      const updates = req.body ?? {};

      if (Object.keys(updates).length === 0) {
        res.status(400).json({ error: 'No updates provided.' });
        return;
      }

      const projectId = req.params.projectId as string;
      const taskId = req.params.taskId as string;
      const task = await localStorage.updateTask('', projectId, taskId, updates);
      res.json({ task });
    } catch (err: any) {
      handleError(err, res);
    }
  },
);

/**
 * DELETE /api/local/projects/:projectId/tasks/:taskId
 * Delete a task from a local project.
 */
router.delete(
  '/projects/:projectId/tasks/:taskId',
  async (req: Request, res: Response) => {
    try {
      const projectId = req.params.projectId as string;
      const taskId = req.params.taskId as string;
      await localStorage.deleteTask('', projectId, taskId);
      res.json({ message: 'Task deleted.' });
    } catch (err: any) {
      handleError(err, res);
    }
  },
);

// ---------------------------------------------------------------------------
// Sprint config endpoints
// ---------------------------------------------------------------------------

/**
 * GET /api/local/projects/:projectId/sprint
 * Get sprint configuration for a local project.
 */
router.get(
  '/projects/:projectId/sprint',
  async (req: Request, res: Response) => {
    try {
      const projectId = req.params.projectId as string;
      const config = await localStorage.getSprintConfig(projectId);
      res.json({ sprintConfig: config });
    } catch (err: any) {
      handleError(err, res);
    }
  },
);

/**
 * POST /api/local/projects/:projectId/sprint
 * Set sprint configuration for a local project.
 *
 * Body: { durationWeeks: number, startDate: string }
 */
router.post(
  '/projects/:projectId/sprint',
  async (req: Request, res: Response) => {
    try {
      const { durationWeeks, startDate } = req.body ?? {};

      if (
        typeof durationWeeks !== 'number' ||
        !VALID_DURATION_WEEKS.includes(durationWeeks)
      ) {
        res.status(400).json({
          error: `"durationWeeks" must be one of: ${VALID_DURATION_WEEKS.join(', ')}.`,
        });
        return;
      }

      if (!startDate || typeof startDate !== 'string' || !isValidISODate(startDate)) {
        res.status(400).json({
          error: '"startDate" must be a valid ISO date string.',
        });
        return;
      }

      const projectId = req.params.projectId as string;
      const config = await localStorage.setSprintConfig(projectId, {
        durationWeeks,
        startDate,
      });
      res.json({ sprintConfig: config });
    } catch (err: any) {
      handleError(err, res);
    }
  },
);

// ---------------------------------------------------------------------------
// Error handler
// ---------------------------------------------------------------------------

function handleError(err: any, res: Response): void {
  const statusCode = err.statusCode ?? 500;
  const status =
    typeof statusCode === 'number' && statusCode >= 400 && statusCode < 600
      ? statusCode
      : 500;

  res.status(status).json({
    error: err.message ?? 'An unexpected error occurred.',
  });
}

export default router;
