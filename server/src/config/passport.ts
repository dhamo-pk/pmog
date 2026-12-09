import passport from 'passport';
import { Strategy as GoogleStrategy, VerifyCallback } from 'passport-google-oauth20';
import { User } from '../types';

/**
 * Configure Passport with Google OAuth 2.0 strategy.
 *
 * Scopes requested:
 *   - profile & email  (basic identity)
 *   - spreadsheets      (read/write Google Sheets on behalf of the user)
 *
 * The full user object (including tokens) is serialised into the session so
 * the access token is available for downstream Google Sheets API calls.
 */
export function configurePassport(): void {
  const clientID = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

  if (!clientID || !clientSecret) {
    throw new Error(
      'Missing GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET environment variables.',
    );
  }

  passport.use(
    new GoogleStrategy(
      {
        clientID,
        clientSecret,
        callbackURL: '/api/auth/google/callback',
        scope: [
          'profile',
          'email',
          'https://www.googleapis.com/auth/spreadsheets',
        ],
      },
      (
        accessToken: string,
        refreshToken: string,
        profile: any,
        done: VerifyCallback,
      ) => {
        const user: User = {
          id: profile.id,
          email: profile.emails?.[0]?.value ?? '',
          name: profile.displayName ?? '',
          avatar: profile.photos?.[0]?.value ?? '',
          accessToken,
          refreshToken,
          tokenExpiry: Date.now() + 3600 * 1000, // Google tokens expire in 1 hour
        };
        done(null, user);
      },
    ),
  );

  // Store the full user object in the session so we have the access token
  // available for Google Sheets API calls.
  passport.serializeUser((user: any, done) => {
    done(null, user);
  });

  passport.deserializeUser((user: any, done) => {
    done(null, user);
  });
}
