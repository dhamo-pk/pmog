import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import session from 'express-session';
import cookieParser from 'cookie-parser';
import passport from 'passport';

import { configurePassport } from './config/passport';
import authRoutes from './routes/auth';
import projectRoutes from './routes/projects';
import sheetRoutes from './routes/sheets';
import localProjectRoutes from './routes/local-projects';

const app = express();
const PORT = parseInt(process.env.PORT ?? '3001', 10);
const CLIENT_URL = process.env.CLIENT_URL ?? 'http://localhost:5173';

// ---------------------------------------------------------------------------
// Middleware
// ---------------------------------------------------------------------------

app.use(
  cors({
    origin: CLIENT_URL,
    credentials: true,
  }),
);

app.use(express.json());
app.use(cookieParser());

const DEV_MODE = process.env.NODE_ENV !== 'production' && !process.env.GOOGLE_CLIENT_ID;
if (DEV_MODE) {
  console.log('⚠️  Running in DEV MODE — OAuth disabled, using mock user');
}

const sessionSecret = process.env.SESSION_SECRET ?? 'dev-secret-change-me';

app.use(
  session({
    secret: sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: process.env.NODE_ENV === 'production',
      httpOnly: true,
      maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
      sameSite: 'lax',
    },
  }),
);

// Passport — skip in dev mode if no Google credentials
if (!DEV_MODE) {
  configurePassport();
  app.use(passport.initialize());
  app.use(passport.session());
} else {
  // Inject a mock user for all requests in dev mode
  app.use((req, _res, next) => {
    req.user = {
      id: 'dev-user',
      email: 'dev@pmog.local',
      name: 'Dev User',
      avatar: '',
      accessToken: 'dev-mock-token',
      refreshToken: '',
    };
    req.isAuthenticated = (() => true) as any;
    next();
  });
}

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------

/** Health check */
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/sheets', sheetRoutes);
app.use('/api/local', localProjectRoutes);

// ---------------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------------

// Only listen when running directly (not when imported by Vercel serverless)
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`PMOG server running on http://localhost:${PORT}`);
  });
}

export default app;
