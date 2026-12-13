# ALIGN backend

API for ALIGN, a relationship check-in app: daily questions matched to how long a couple has been married, saved reflections, streaks and weekly summaries.

**Stack:** Node.js 20+, Express 5, MongoDB (Mongoose), JWT auth with bcrypt password hashing, zod validation. No email service is used.

## Setup

1. Create a MongoDB database, for example a free MongoDB Atlas cluster, and copy its connection string.
2. `cp .env.example .env`, then set:
   - `MONGO_URI`: the connection string.
   - `MONGO_DB_NAME`: the database name. Defaults to `align`, and its collections are created automatically.
   - `JWT_SECRET`: 32+ random characters. Generate one with `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`.
   - `CLIENT_URL`: the frontend origin(s), separated by commas.
3. `npm install`
4. `npm run seed` loads the 43 check-in questions. It's safe to run again.
5. `npm run dev`

The server checks its configuration on startup and exits with a clear message if anything is missing.

| Script | What it does |
| --- | --- |
| `npm run dev` | Start with auto-reload |
| `npm start` | Start for production |
| `npm run seed` | Sync questions from `src/data/questions.js` into MongoDB |
| `npm test` | Run the API tests against a throwaway in-memory MongoDB |

## Database

| Collection | Holds |
| --- | --- |
| `users` | Profile, bcrypt password hash, relationship tier, streak, reminder settings |
| `questions` | Check-in questions per tier (`1-3_years`, `5-7_years`, `other`) |
| `checkins` | One document per user per ISO week (`2026-W50`) with an array of responses |

## API

Every route is also available under `/api`, for example `/api/auth/login`. Errors are JSON in the form `{ "message": "...", "error": "..." }` (both keys hold the same text).

Authenticated routes accept either `Authorization: Bearer <token>` or the `alignSession` HTTP-only cookie, which register and login set.

### Auth

| Method | Path | Body |
| --- | --- | --- |
| POST | `/auth/register` | `firstName` (or `name`), `lastName?`, `email`, `password` (8+ chars), `partnerName?`, `yearsMarried`, `timezone?` |
| POST | `/auth/login` | `email`, `password` |
| POST | `/auth/logout` | none |
| GET | `/auth/me` | none |
| PATCH | `/auth/me` | any of `firstName`, `lastName`, `partnerName`, `yearsMarried`, `timezone` |

Register and login return `{ token, user, message }`. Both are rate-limited to 10 attempts per 15 minutes per IP.

### Dashboard and check-ins (all require auth)

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/dashboard` | User plus today's question |
| GET | `/check-ins/questions` | Today's question, locked once answered until tomorrow |
| POST | `/check-ins/response` | `questionId?`, `questionText`, `answerText`, `category?`, `moodScale?` (1–5), `weekIdentifier?` |
| POST | `/check-ins/submit` | `{ responses: [...] }`; unanswered items are skipped |
| GET | `/check-ins/responses` | All of the user's responses, newest first |
| PUT | `/check-ins/response/:id` | `answerText?`, `questionText?`, `category?`, `moodScale?` |
| DELETE | `/check-ins/response/:id` | |
| GET | `/check-ins/summary/:weekIdentifier` | e.g. `2026-W50` |
| GET / PUT | `/check-ins/reminder` | `reminderEnabled`, `reminderTime` (`HH:MM`). Stored only; the backend sends no reminders. |

## Project structure

```txt
src/
  server.js          start-up: env check, DB connect, listen, graceful shutdown
  app.js             Express app (createApp), used by the server and the tests
  config/            env validation, MongoDB connection
  data/questions.js  question bank (seed source + fallback)
  middleware/        auth, validation, errors
  models/            User, Question, CheckIn
  routes/            auth, dashboard, check-ins
  services/          business logic
  validation/        zod request schemas
  utils/             dates, HttpError
scripts/seed.js
tests/
```
