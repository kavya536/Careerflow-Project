# Code0 usage log (CareerFlow)

This file records **actual** development activity for the Frigga Cloud Labs assessment. Nothing here is invented to look like Code0 usage.

## Environment

CareerFlow was implemented inside Cursor using the workspace `E:\kavya project` after the existing tree was confirmed to contain backend scaffolding (Express models/controllers/routes) and **no React application source**.

This agent session had **no Code0 MCP tools, no Code0 CLI, and no Code0 completion API** available to invoke. A search of dynamic tool namespaces for `code0` / `code-0` returned no matches. Because of that, Code0 could not be used as an automated coding assistant from this session. Usage was **not fabricated**.

If your lab requires the Code0 **VS Code/Cursor extension** to be installed in the IDE, install it locally and keep this log as the record of what the coding agent actually did.

## What was built in this session (genuine work)

| Activity | Where | Notes |
| --- | --- | --- |
| Inspected workspace | Root, `backend/`, `frontend/` | Backend API was already sketched; `frontend/src` was missing |
| Application status PATCH | `backend/src/controllers/applicationController.js`, routes, validators | Real endpoint used by the dashboard/list status picker |
| API automated tests | `backend/tests/api.test.js` | MongoDB Memory Server + supertest; no mocked handlers |
| React app (Vite) | `frontend/src/**` | Auth, dashboard, applications, interviews wired to `/api` |
| Frontend helper tests | `frontend/src/constants.test.js` | Node test runner |
| Docs and env template | `README.md`, `.env.example`, `.gitignore` | Atlas / Docker / memory-DB options documented |

## Architecture decisions made during implementation

- JWT in `Authorization: Bearer` with bcrypt password hashes; login compares against a dummy hash when the user is missing so timing is closer for unknown emails.
- Mongoose models: `User`, `Application`, `Interview`. Deleting an application deletes that user’s interviews for it.
- List endpoints persist filters on the server (`search`, `status`, `jobType`, `sort`, `order`, `page`).
- Vite `server.proxy` sends `/api` to `http://localhost:5000` so the UI never uses fake data.

## Commands actually intended for verification

```bash
npm install
npm run install:all
npm test
npm run dev
```

Health check: `GET http://localhost:5000/api/health`.

Later sessions (same workspace, different Cursor accounts) continued from this codebase. Those sessions also had **no Code0 tools**. Work included Docker Mongo healthchecks, Mongoose connection retries, live API/DB QA (`backend/scripts/live-qa.mjs`), and automated `npm test` runs. No Code0 transcripts were invented.

Verified in this session (not Code0): `npm test` — 18 API tests and 3 frontend helper tests passed; `npm run dev` served the API on port 5000 and Vite on port 5173; browser registration created a user; API search `?search=Harbor` and interview create updated dashboard totals.

## How to use Code0 yourself on this repo (if the extension is required)

Open this project in an editor with the Code0 extension enabled, then use it on real files, for example:

- Ask Code0 to explain `backend/src/middleware/auth.js`
- Ask Code0 to review `backend/tests/api.test.js` for missing cases
- Ask Code0 to suggest CSS tweaks in `frontend/src/index.css`

Record those prompts and the files it changed **as they happen**. Do not paste unused or invented snippets into this log.

## Honesty statement

I did not simulate Code0 chat transcripts, ghost-write Code0 “accepted completions,” or claim the extension ran when it was not available in this agent environment.
