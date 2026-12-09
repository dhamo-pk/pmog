import { google } from 'googleapis';
import { Request } from 'express';

const EXPIRY_BUFFER_MS = 5 * 60 * 1000; // refresh 5 min before actual expiry

/**
 * Ensure the user's Google access token is still valid.
 * If it has expired (or is about to), use the refresh token to get a new one
 * and update the session in-place.
 *
 * Returns the current (possibly refreshed) access token.
 */
export async function ensureFreshToken(req: Request): Promise<string> {
  const user = req.user as Express.User;

  if (!user?.refreshToken) {
    return user.accessToken;
  }

  const now = Date.now();
  const expiry = user.tokenExpiry ?? 0;

  // Token still valid — return as-is
  if (expiry - EXPIRY_BUFFER_MS > now) {
    return user.accessToken;
  }

  // Token expired or about to expire — refresh it
  const oauth2 = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
  );
  oauth2.setCredentials({ refresh_token: user.refreshToken });

  const { credentials } = await oauth2.refreshAccessToken();

  // Update user object in session
  user.accessToken = credentials.access_token!;
  user.tokenExpiry = credentials.expiry_date ?? now + 3600 * 1000;

  return user.accessToken;
}
