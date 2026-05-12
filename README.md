# ⚡ TaskFlow — Team Task Manager

A full-stack web application for managing projects, assigning tasks, and tracking progress with role-based access control.

![TaskFlow](https://img.shields.io/badge/Stack-React%20%2B%20Node.js%20%2B%20SQLite-5B5FFA)
![License](https://img.shields.io/badge/License-MIT-green)

---

## 🚀 Features

- **Authentication** — JWT-based signup/login with secure password hashing
- **Projects** — Create, manage, and delete projects with custom colors
- **Task Management** — Kanban board (Todo / In Progress / Done) + List view
- **Role-based Access Control** — Admin and Member roles per project
- **Team Management** — Add/remove members, assign roles
- **Dashboard** — Stats overview, priority tasks, active projects
- **Due Dates & Priorities** — High/Medium/Low priority with overdue detection
- **Responsive UI** — Works on desktop and mobile

---

## 🛠 Tech Stack

| Layer      | Technology                          |
|-----------|--------------------------------------|
| Frontend  | React 18, React Router v6, Vite      |
| Backend   | Node.js, Express.js                  |
| Database  | SQLite (via better-sqlite3)          |
| Auth      | JWT (jsonwebtoken) + bcryptjs        |
| Deployment| Railway                              |

---

## 📦 Project Structure

```
team-task-manager/
├── backend/
│   ├── src/
│   │   ├── db/database.js          # SQLite schema & init
│   │   ├── middleware/auth.js      # JWT middleware
│   │   └── routes/
│   │       ├── auth.js             # POST /api/auth/signup|login
│   │       ├── projects.js         # Full CRUD + members
│   │       ├── tasks.js            # Full CRUD + dashboard stats
│   │       └── users.js            # User search
│   └── server.js                   # Express app entry point
├── frontend/
│   └── src/
│       ├── api/index.js            # Centralized API client
│       ├── contexts/AuthContext.jsx
│       ├── components/
│       │   ├── Layout.jsx          # Sidebar + topbar shell
│       │   └── Modal.jsx
│       └── pages/
│           ├── Login.jsx
│           ├── Signup.jsx
│           ├── Dashboard.jsx       # Stats + overview
│           ├── Projects.jsx        # Projects grid
│           ├── ProjectDetail.jsx   # Kanban board + members
│           └── MyTasks.jsx         # Filtered task list
├── railway.toml                    # Railway deployment config
├── .env.example
└── README.md
```

---

## ⚙️ Local Setup

### Prerequisites
- Node.js 18+
- npm

### 1. Clone & Install

```bash
git clone <your-repo-url>
cd team-task-manager

# Install all dependencies
npm install
npm run install:all
```

### 2. Configure Environment

```bash
cp .env.example backend/.env
```

Edit `backend/.env`:
```env
PORT=5000
JWT_SECRET=your-long-random-secret-key-here
NODE_ENV=development
FRONTEND_URL=http://localhost:5173
```

### 3. Run Development Servers

```bash
# Install concurrently first
npm install

# Run both backend + frontend simultaneously
npm run dev
```

Or run separately:
```bash
# Terminal 1 — Backend (port 5000)
npm run dev:backend

# Terminal 2 — Frontend (port 5173)
npm run dev:frontend
```

### 4. Open App

Visit: **http://localhost:5173**

---

## 🌐 Deploy to Railway

### Step 1: Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/your-username/team-task-manager
git push -u origin main
```

### Step 2: Create Railway Project

1. Go to [railway.app](https://railway.app) and sign in
2. Click **"New Project"** → **"Deploy from GitHub repo"**
3. Select your repository

### Step 3: Set Environment Variables

In Railway dashboard → Variables tab, add:

```
NODE_ENV=production
JWT_SECRET=your-super-secret-production-key-min-32-chars
PORT=5000
```

### Step 4: Deploy

Railway auto-deploys on every push to main. The `railway.toml` handles:
- Building the React frontend (`npm run build`)
- Installing backend dependencies
- Starting the Express server which serves the built frontend

### Step 5: Live URL

Railway provides a public URL like `https://your-app.railway.app` — that's your live URL!

---

## 🔐 API Endpoints

### Auth
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/auth/signup` | Register new user |
| POST | `/api/auth/login` | Login, returns JWT |
| GET | `/api/auth/me` | Get current user |

### Projects
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/projects` | List user's projects |
| POST | `/api/projects` | Create project |
| GET | `/api/projects/:id` | Project details + members |
| PUT | `/api/projects/:id` | Update (admin only) |
| DELETE | `/api/projects/:id` | Delete (admin only) |
| POST | `/api/projects/:id/members` | Add member (admin only) |
| DELETE | `/api/projects/:id/members/:uid` | Remove member |
| PUT | `/api/projects/:id/members/:uid/role` | Change role |

### Tasks
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/tasks?project_id=x` | List tasks |
| POST | `/api/tasks` | Create task |
| PUT | `/api/tasks/:id` | Update task |
| DELETE | `/api/tasks/:id` | Delete task |
| GET | `/api/tasks/dashboard` | Dashboard stats |

### Users
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/users/search?q=email` | Search users |

---

## 🗄 Database Schema

```sql
users          — id, name, email, password (hashed), avatar_color
projects       — id, name, description, color, owner_id
project_members— project_id, user_id, role (admin|member)
tasks          — id, title, description, project_id, assignee_id,
                 status (todo|in_progress|done), priority (low|medium|high),
                 due_date, created_by
```

---

## 📋 Submission Checklist

- [x] Live URL (Railway)
- [x] GitHub repository
- [x] README (this file)
- [ ] 3–5 min demo video

---

## 📄 License

MIT
