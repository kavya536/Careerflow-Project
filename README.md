# CareerFlow

## Project Name

**CareerFlow**: a MERN job-application tracker.

## Description

When I apply to many companies at once, it is hard to remember where each application stands, when interviews are scheduled, and what feedback I received. I built CareerFlow to keep all of that in one place. I can register, sign in, manage my applications and interviews, and watch my pipeline on a dashboard. The React UI talks only to the Express API. There are no mock API responses.

## Features & Functionality

- Registration and login with a persisted JWT
- Dashboard with totals, the pipeline, recent applications and upcoming interviews
- Application CRUD with search, filters (status, job type), sort, pagination and inline status change
- Interview CRUD with an upcoming filter and a per-application schedule
- Deleting an application also deletes its related interviews
- Records are scoped to the signed-in user. Another user's id returns 404 (not 403), so the existence of a record is never leaked
- Security: Helmet, CORS with a single configured origin, rate limiting on login and register, input validation with express-validator

## Technologies Used

| Layer | Technology |
|-------|------------|
| Frontend | React 18, Vite, React Router |
| Backend | Node.js, Express, JWT, bcrypt, express-validator, Helmet, CORS, Morgan, express-rate-limit |
| Database | MongoDB through Mongoose |
| Containerization | Docker and Docker Compose (local MongoDB) |
| Testing | Node test runner, Supertest, MongoDB Memory Server (API); Playwright (browser) |

## Application Architecture

```
Browser (React + Vite, :5173)
        |  /api/*  (Vite dev proxy)
        v
Express API (:5000)
  routes -> middleware (auth, validate, rate limit) -> controllers -> Mongoose models
        |
        v
MongoDB (Docker container, or Atlas)
```

Project layout:

```
backend/src          Express API (routes, controllers, models, middleware)
backend/tests        API tests against an in-memory MongoDB
frontend/src         React app (api, components, context, pages)
frontend/e2e         Playwright browser tests (browser-qa.mjs)
docker-compose.yml   Local MongoDB
.env.example         Environment template (copy to .env)
```

The API retries MongoDB connections (default 20 attempts, 1.5 s apart) and does not listen until Mongoose reports connected. Vite proxies `/api` to the backend, so the browser does not need `VITE_API_URL` in development.

### Database schemas

**User:** name (required, max 80), email (required, unique, lowercase), password (hashed, never returned), timestamps.

**Application:** user (ref User), company, role, location, jobType, status (default `applied`), workMode (default `remote`), source (default `other`), salaryMin, salaryMax, jobUrl, notes, appliedDate, timestamps. Indexes on `{user, createdAt}` and `{user, company}`.

**Interview:** user (ref User), application (ref Application), round, mode (default `video`), status (default `scheduled`), outcome (default `pending`), scheduledAt, interviewer, locationOrLink, feedback, timestamps. Index on `{user, scheduledAt}`.

Allowed enum values are defined in `backend/src/constants.js`.

### API overview

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/api/health` | no | 200 when MongoDB is connected, 503 otherwise |
| POST | `/api/auth/register` | no | Create account |
| POST | `/api/auth/login` | no | JWT login |
| GET | `/api/auth/me` | yes | Current user |
| GET | `/api/dashboard` | yes | Counts, recent apps, upcoming interviews |
| GET/POST | `/api/applications` | yes | List (search, status, jobType, sort, order, page) / create |
| GET/PUT/DELETE | `/api/applications/:id` | yes | Read / replace / delete (deletes related interviews) |
| PATCH | `/api/applications/:id/status` | yes | Status only |
| GET/POST | `/api/interviews` | yes | List / create |
| GET/PUT/DELETE | `/api/interviews/:id` | yes | Read / update / delete |

## Setup & Installation

### What you need

1. **Node.js 20+**
2. **MongoDB**, pick one:
   - **Local Docker:** `docker compose up -d`, then set `MONGODB_URI=mongodb://127.0.0.1:27017/careerflow` and leave `USE_MEMORY_DB` unset.
   - **MongoDB Atlas:** create a free cluster, a database user and an IP allowlist, then put the connection string in `MONGODB_URI` (replace `<password>`).
   - **Ephemeral demo (no Atlas or Docker):** set `USE_MEMORY_DB=true`. Data is deleted when the API process stops.
3. **JWT_SECRET** of at least 16 characters. Generate one with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Do not commit `.env`. Do not reuse a production secret in git.

### Install

```bash
copy .env.example .env
# edit .env: JWT_SECRET and MONGODB_URI (or USE_MEMORY_DB=true)

npm install
npm run install:all
```

### Run

Start MongoDB first (Docker), wait until it is healthy, then start the API and the Vite app.

```bash
npm run mongo:up
docker inspect careerflow-mongo --format "{{.State.Health.Status}}"
npm run dev
```

- API health: http://localhost:5000/api/health
- Web app: http://localhost:5173

Do not run `docker compose down -v`. That deletes the MongoDB volume and all stored data.

## Testing

```bash
npm test
```

Backend tests start MongoDB Memory Server and exercise auth, application CRUD, search/filter/sort, interviews, dashboard totals and cross-user authorization. Frontend tests cover display helpers.

Browser tests (Playwright), with MongoDB, the API and the frontend running:

```bash
cd frontend
npm run test:e2e
```

Production build:

```bash
cd frontend
npm run build
```

## Where I Used Code0

> Edit before submitting: each line below is a draft. Keep only the tasks you really did with Code0, correct the wording to match what happened, and remove the `[CONFIRM]` tags.

1. [CONFIRM] I used Code0 to set up the Express backend structure: routes, controllers, middleware and Mongoose models.
2. [CONFIRM] I used Code0 to build the React pages and the login/register flow with protected routes.
3. [CONFIRM] I used Code0 to write the API tests and the Playwright browser test script (`browser-qa.mjs`).
4. [CONFIRM] I used Code0 to find and fix errors that appeared while testing: <describe the real error and fix>.
5. [CONFIRM] I used Code0 to prepare the Docker Compose MongoDB setup and the documentation.

## Screenshots

Add real screenshots to `docs/screenshots/` and link them here:

- Login page: `docs/screenshots/login.png`
- Dashboard: `docs/screenshots/dashboard.png`
- Applications: `docs/screenshots/applications.png`
- Interviews: `docs/screenshots/interviews.png`

## Known Limitations

- CORS allows a single origin (`CLIENT_ORIGIN`).
- The API exits if MongoDB cannot be reached after its connection retries.
- Login and register are rate limited, so repeated failed attempts are blocked for a while.
- `USE_MEMORY_DB=true` loses all data when the API stops.
- Add any other limitations you observe while testing.

## GitHub submission

Keep `.env` out of git (it is listed in `.gitignore`). First commit after you add a remote:

```bash
git init
git add .
git commit -m "Add CareerFlow MERN job tracker"
```
