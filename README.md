# PMOG: Project Management On Google Sheets

A Kanban board, backlog and sprint planner where **your Google Sheet is the database**. Your tasks stay in a spreadsheet you own: no extra database, no vendor lock-in, and anyone on the team can still open the sheet directly.

## Features

- **Kanban board** with drag-and-drop between status columns
- **Backlog** table with search and filters for status, priority and assignee
- **Sprints:** set a sprint length (1 to 4 weeks) and see what's in it
- **Connect a sheet** you already have, or create a new one with the right columns
- **Sign in with Google**, using your own Google account's access to Sheets and Drive
- **Local mode:** projects saved as Excel files on disk, with no Google account needed

## How it works

```
React app (Vite)  ->  Express API  ->  Google Sheets API  ->  your spreadsheet
                      Google OAuth     (one row per task)
```

The sheet needs these columns in the first row: `id`, `title`, `description`, `status`, `priority`, `assignee`, `due_date`, `created_at`, `updated_at`, plus an optional `sprint` column. The API checks the sheet before connecting, so a missing column is reported instead of breaking the board.

## Project layout

| Path | What it is |
|---|---|
| `client/` | React + TypeScript app: board, backlog, sprint and settings pages |
| `server/` | Express API: Google OAuth (Passport), Sheets and Drive access, local Excel storage, tests |
| `api/` | Wraps the Express app as a Vercel serverless function |
| `.github/workflows/deploy.yml` | Type check, tests and build on every push and pull request |

## Run it locally

You need Node.js 20.

```bash
npm install --prefix client && npm install --prefix server
npm run dev --prefix server   # API on http://localhost:3001
npm run dev --prefix client   # app on http://localhost:5173
```

With no Google credentials set, the server starts in **dev mode** with a mock user, so you can try the app straight away. To use real Google Sheets, create an OAuth client in Google Cloud and set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `SESSION_SECRET` and `CLIENT_URL` (see `.env.example`).

Run the tests with `npm test --prefix server`.

## Built with

React · TypeScript · Vite · Tailwind CSS · TanStack Query · Zustand · dnd-kit · Node.js · Express · Passport (Google OAuth) · Google Sheets and Drive APIs · Vitest · Vercel
