# TaskFlow

A full-stack task manager.

- **Frontend:** React 18 + Vite (`frontend/`)
- **Backend:** Node.js + Express REST API (`backend/`)
- **Storage:** JSON file at `backend/data/db.json` (auto-created; swap in a real DB when you need one)

## Requirements
Node.js 18+

## Run it
```bash
npm run install:all
npm run dev
```
- App: http://localhost:5173
- API: http://localhost:3001

The Vite dev server proxies `/api` to the backend, so there are no CORS issues in development.

## API
| Method | Route             | Body                                   | Notes                 |
|--------|-------------------|----------------------------------------|-----------------------|
| GET    | /api/tasks        |                                        | List all tasks        |
| POST   | /api/tasks        | `{ title, priority?, dueDate? }`       | Create                |
| PUT    | /api/tasks/:id    | any of `title, priority, dueDate, done`| Partial update        |
| DELETE | /api/tasks/:id    |                                        | 204 on success        |

`priority` is `low | medium | high`. Validation errors return `400 { errors: [...] }`.

## Features
Add, edit (double-click a title), complete, delete, filter, priority badges, due dates with overdue highlighting, clear completed, dark mode.

## Production build
```bash
npm run build --prefix frontend   # outputs frontend/dist
npm start --prefix backend
```
Serve `frontend/dist` from any static host (or add `express.static` to the backend).
