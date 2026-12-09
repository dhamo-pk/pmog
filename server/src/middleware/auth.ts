import { Request, Response, NextFunction } from 'express';
import { ensureFreshToken } from '../lib/google-token';

/**
 * Middleware that verifies the user is authenticated and has a valid
 * Google OAuth access token stored in the session.
 *
 * If the access token has expired, it will be silently refreshed using
 * the stored refresh token before proceeding.
 *
 * Returns 401 Unauthorized if the check fails.
 */
export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  if (!req.isAuthenticated || !req.isAuthenticated()) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }

  const user = req.user as Express.User | undefined;

  if (!user || !user.accessToken) {
    res.status(401).json({ error: 'Invalid session. Please sign in again.' });
    return;
  }

  try {
    await ensureFreshToken(req);
    next();
  } catch {
    res.status(401).json({ error: 'Session expired. Please sign in again.' });
  }
}
