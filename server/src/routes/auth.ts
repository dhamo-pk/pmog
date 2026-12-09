import { Router, Request, Response, NextFunction } from 'express';
import passport from 'passport';

const router = Router();

/**
 * GET /api/auth/google
 * Redirect the user to Google's OAuth 2.0 consent screen.
 */
router.get(
  '/google',
  passport.authenticate('google', {
    scope: [
      'profile',
      'email',
      'https://www.googleapis.com/auth/spreadsheets',
      'https://www.googleapis.com/auth/drive.readonly',
    ],
    accessType: 'offline',
    prompt: 'consent',
  } as any),
);

/**
 * GET /api/auth/google/callback
 * Handle the OAuth callback and redirect to the frontend.
 */
router.get(
  '/google/callback',
  passport.authenticate('google', {
    failureRedirect: `${process.env.CLIENT_URL ?? 'http://localhost:5173'}/login?error=auth_failed`,
  }),
  (_req: Request, res: Response) => {
    res.redirect(process.env.CLIENT_URL ?? 'http://localhost:5173');
  },
);

/**
 * GET /api/auth/me
 * Return the currently authenticated user, or 401 if not signed in.
 */
router.get('/me', (req: Request, res: Response) => {
  if (!req.isAuthenticated || !req.isAuthenticated() || !req.user) {
    res.status(401).json({ error: 'Not authenticated.' });
    return;
  }

  const user = req.user as Express.User;

  // Never expose tokens to the client
  res.json({
    id: user.id,
    email: user.email,
    name: user.name,
    avatar: user.avatar,
  });
});

/**
 * POST /api/auth/logout
 * Destroy the session and sign the user out.
 */
router.post('/logout', (req: Request, res: Response, next: NextFunction) => {
  req.logout((err) => {
    if (err) {
      next(err);
      return;
    }
    req.session.destroy((sessionErr) => {
      if (sessionErr) {
        next(sessionErr);
        return;
      }
      res.clearCookie('connect.sid');
      res.json({ message: 'Logged out successfully.' });
    });
  });
});

export default router;
