# OrbitDesk — Productivity & Knowledge Management Platform

OrbitDesk is a modern, full-stack **MERN** productivity and personal knowledge management workspace built to connect **tasks**, **smart notes**, **focus sessions**, and **real-time analytics** inside one cohesive SaaS workflow.

Instead of treating to-dos and notes as isolated CRUD lists, OrbitDesk lets you attach learning/architecture notes directly to tasks, launch timestamp-accurate Pomodoro focus sessions on those tasks, and measure real momentum from your live MongoDB records.

---

## ✨ Key Features

- **Connected Workflow (Signature Feature):** Link multiple Smart Notes to any Task and navigate bi-directionally between tasks and their linked notes. Deleting a note automatically cleans up task references.
- **Secure Authentication:** Registration, login, logout, and protected routes powered by **HTTP-only JWT cookies**, **bcryptjs** password hashing, **express-validator**, **Helmet**, **express-rate-limit**, and recursive NoSQL sanitization.
- **Live SaaS Dashboard:** Displays welcome banner, live KPI cards (Total, Completed, Pending, Overdue, Today's Focus, Weekly Productivity Score), Today's Focus queue, Upcoming Deadlines, Recent Notes, Task Progress bars, 7-day Weekly Momentum chart, and Quick Capture.
- **Task Management (List + Drag-and-Drop Kanban):** Full CRUD with status, priority (`Low`/`Medium`/`High`/`Urgent`), category, due date, time estimates, tags, search, filtering (`overdue`/`today`/`upcoming`), sorting, 3-column Kanban board with drag-and-drop, and delete confirmation modals.
- **Smart Notes:** Split-pane editor with Markdown formatting toolbar (headings, bold, italic, lists, inline code), safe React-based Markdown rendering (no `dangerouslySetInnerHTML`), debounced autosave + explicit save indicator, search, category filters, pinning, favourites, and related tasks panel.
- **Focus Studio:** Pomodoro timer (25m Focus / 5m Short Break / 15m Long Break — customizable in Profile) anchored to **server timestamps** so elapsed time remains accurate across page refreshes and inactive tabs.
- **Productivity Analytics:** Real-time **Recharts** visualizations powered strictly by MongoDB user data — 14-day trend, most productive weekdays, priority distribution, category breakdown, completion rate, and connected task metrics.
- **Profile & Settings:** Profile editing, password change (verifies current password), focus duration preferences, daily focus goal, and persistent Light / Dark theme toggle.
- **Responsive Design:** Clean Deep Indigo, Violet, and Teal design system supporting Desktop, Laptop, Tablet, and Mobile layouts with collapsible sidebar navigation.

---

## 🛠 Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite 6, JavaScript (ES Modules), React Router DOM 7, Axios, Context API, Custom CSS Design System, Lucide React, Recharts |
| **Backend** | Node.js, Express 4, MongoDB Atlas, Mongoose 8, JWT, bcryptjs, cookie-parser, express-validator, Helmet, CORS, express-rate-limit |
| **Testing** | Vitest, Supertest, MongoDB Memory Server, React Testing Library, jsdom |
| **Deployment** | Vercel (Frontend), Render / Railway (Backend), MongoDB Atlas (Database) |

---

## 📸 Application Screenshots

> _Add your screenshots to `docs/screenshots/` after launching locally or deploying:_
- **Landing Page** — Hero, interactive workspace preview, feature highlights, and light/dark mode
- **Dashboard** — KPI cards, Weekly Momentum chart, Today's Focus, and Quick Capture
- **Tasks (Kanban & List)** — Drag-and-drop columns with linked note badges
- **Smart Notes** — Markdown editor, safe live preview, and Related Tasks links
- **Focus Studio** — Circular progress timer with task selector and session history
- **Productivity Analytics** — 14-day area trend, weekday bar chart, and priority donut chart

---

## 📁 Project Folder Structure

```text
orbitdesk/
├── .gitignore
├── package.json                 # Root helper scripts
├── render.yaml                  # Render Blueprint for backend API
├── README.md
├── server/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── taskController.js
│   │   ├── noteController.js
│   │   ├── focusController.js
│   │   ├── analyticsController.js
│   │   └── userController.js
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   ├── errorMiddleware.js
│   │   ├── rateLimitMiddleware.js
│   │   ├── sanitizeMiddleware.js
│   │   └── validateMiddleware.js
│   ├── models/
│   │   ├── User.js
│   │   ├── Task.js
│   │   ├── Note.js
│   │   └── FocusSession.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── taskRoutes.js
│   │   ├── noteRoutes.js
│   │   ├── focusRoutes.js
│   │   ├── analyticsRoutes.js
│   │   └── userRoutes.js
│   ├── validators/
│   │   └── index.js
│   ├── utils/
│   │   ├── ApiError.js
│   │   ├── asyncHandler.js
│   │   ├── helpers.js
│   │   └── token.js
│   ├── tests/
│   │   └── api.test.js
│   ├── app.js
│   ├── server.js
│   ├── .env.example
│   └── package.json
└── client/
    ├── public/
    │   └── favicon.svg
    ├── index.html
    ├── vite.config.js
    ├── eslint.config.js
    ├── vercel.json
    ├── .env.example
    ├── package.json
    └── src/
        ├── components/
        │   ├── common/          # OrbitLogo, Modal, ConfirmModal, EmptyState, Skeleton, SafeMarkdown
        │   ├── layout/          # AppLayout
        │   └── tasks/           # TaskModal
        ├── context/             # AuthContext, ThemeContext, ToastContext
        ├── hooks/               # useDebounce, useDocumentTitle
        ├── pages/               # Landing, Login, Register, Dashboard, Tasks, Notes, FocusStudio, Analytics, Profile, NotFound
        ├── routes/              # AppRoutes, ProtectedRoute
        ├── services/            # api, authService, taskService, noteService, focusService, analyticsService
        ├── styles/              # variables, global, components, landing, auth, dashboard, tasks, notes, focus
        ├── test/                # setup.js, app.test.jsx
        ├── utils/               # constants, formatters
        ├── App.jsx
        └── main.jsx
```

---

## ⚙️ Local Development Setup

### Prerequisites
- Node.js `v18+` (tested on `v25.9.0`)
- npm `v9+`
- MongoDB Atlas cluster URI (or local MongoDB running at `mongodb://127.0.0.1:27017/orbitdesk`)

### 1. Install Dependencies
```bash
npm --prefix server install
npm --prefix client install
```

### 2. Configure Environment Variables

Copy `server/.env.example` to `server/.env`:
```env
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/orbitdesk?retryWrites=true&w=majority
JWT_SECRET=replace_with_a_long_random_secret_at_least_32_characters
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
NODE_ENV=development
COOKIE_SAMESITE=lax
```

Copy `client/.env.example` to `client/.env`:
```env
VITE_API_URL=http://localhost:5000/api
```

> Note: During local dev, Vite also proxies `/api` to `http://localhost:5000`.

### 3. Run Backend & Frontend
Open two terminals:

```bash
# Terminal 1 — Backend API (http://localhost:5000)
npm run dev:server

# Terminal 2 — Frontend App (http://localhost:5173)
npm run dev:client
```

---

## 🔌 REST API Reference

| Group | Method | Endpoint | Description |
| --- | --- | --- | --- |
| **Health** | `GET` | `/api/health` | Service health check |
| **Auth** | `POST` | `/api/auth/register` | Create account & issue HTTP-only JWT cookie |
| **Auth** | `POST` | `/api/auth/login` | Authenticate user & issue cookie |
| **Auth** | `POST` | `/api/auth/logout` | Clear auth cookie |
| **Auth** | `GET` | `/api/auth/me` | Get authenticated user profile |
| **Tasks** | `GET` | `/api/tasks` | List tasks (search, filter, sort, pagination) |
| **Tasks** | `POST` | `/api/tasks` | Create task (with optional `linkedNotes`) |
| **Tasks** | `GET` | `/api/tasks/:id` | Get task with populated linked notes |
| **Tasks** | `PUT` | `/api/tasks/:id` | Update task fields & linked notes |
| **Tasks** | `PATCH` | `/api/tasks/:id/status` | Move task status & update `completedAt` |
| **Tasks** | `DELETE` | `/api/tasks/:id` | Delete task |
| **Tasks** | `POST` | `/api/tasks/:id/notes/:noteId` | Link a note to a task |
| **Tasks** | `DELETE` | `/api/tasks/:id/notes/:noteId` | Unlink a note from a task |
| **Notes** | `GET` | `/api/notes` | List notes with reverse `linkedTasks` |
| **Notes** | `POST` | `/api/notes` | Create note |
| **Notes** | `GET` | `/api/notes/:id` | Get note with related tasks |
| **Notes** | `PUT` | `/api/notes/:id` | Update note |
| **Notes** | `DELETE` | `/api/notes/:id` | Delete note & clean dangling task links |
| **Notes** | `PATCH` | `/api/notes/:id/pin` | Toggle pin state |
| **Notes** | `PATCH` | `/api/notes/:id/favourite` | Toggle favourite state |
| **Focus** | `GET` | `/api/focus` | Paginated focus session history |
| **Focus** | `GET` | `/api/focus/summary` | Today/week/all-time focus summary |
| **Focus** | `GET` | `/api/focus/active` | Fetch active/paused session (refresh-safe) |
| **Focus** | `POST` | `/api/focus/start` | Start a new Pomodoro session |
| **Focus** | `POST` | `/api/focus/:id/pause` | Pause active session |
| **Focus** | `POST` | `/api/focus/:id/resume` | Resume paused session |
| **Focus** | `POST` | `/api/focus/:id/complete` | Complete or end session |
| **Analytics** | `GET` | `/api/analytics/dashboard` | Live dashboard KPIs & 7-day momentum |
| **Analytics** | `GET` | `/api/analytics/weekly` | 7-day task & focus breakdown |
| **Analytics** | `GET` | `/api/analytics/productivity` | 14-day trend, weekdays, priorities & categories |
| **User** | `GET` | `/api/users/profile` | Current user profile |
| **User** | `PUT` | `/api/users/profile` | Update name, role, bio, preferences |
| **User** | `PATCH` | `/api/users/change-password` | Change password after verifying current |

---

## 🧪 Testing & Verification

```bash
# Run backend integration & security tests (Vitest + Supertest + MongoDB Memory Server)
npm run test:server

# Run frontend tests (Vitest + React Testing Library)
npm run test:client

# Run ESLint on frontend
npm run lint:client

# Build frontend for production
npm run build
```

---

## 🚀 Deployment Guide

### 1. MongoDB Atlas
1. Create a free MongoDB Atlas cluster.
2. Add a database user and copy the connection string (`MONGO_URI`).
3. Configure Network Access (allow Render/Railway outbound IPs or `0.0.0.0/0` for testing).

### 2. Backend (Render or Railway)
1. Push this repository to GitHub.
2. On **Render**, choose **New → Blueprint** (uses `render.yaml`) or create a **Web Service** pointing to `server/`:
   - Build command: `npm install`
   - Start command: `npm start`
   - Health check path: `/api/health`
3. Set environment variables:
   - `NODE_ENV=production`
   - `MONGO_URI=<your MongoDB Atlas URI>`
   - `JWT_SECRET=<strong random secret>`
   - `JWT_EXPIRES_IN=7d`
   - `CLIENT_URL=https://<your-vercel-app>.vercel.app`
   - `COOKIE_SAMESITE=none`

### 3. Frontend (Vercel)
1. Import the GitHub repository into **Vercel**.
2. Set **Root Directory** to `client`.
3. Add environment variable:
   - `VITE_API_URL=https://<your-render-service>.onrender.com/api`
4. Deploy (`client/vercel.json` handles SPA route rewrites automatically).
5. Copy your live Vercel URL back into Render's `CLIENT_URL` variable so CORS and HTTP-only cross-site cookies work smoothly.

---

## 🔮 Future Improvements

- Real-time cross-tab/device sync with WebSockets
- Keyboard command palette (`Ctrl+K`) for instant navigation across tasks and notes
- Recurring tasks and calendar month view
- Export notes as Markdown / PDF
- Optional team workspaces with shared boards
