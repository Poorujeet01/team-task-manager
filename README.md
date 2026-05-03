# 🚀 Team Task Manager

A full-stack web application for managing projects and tasks with role-based access control.

**Live Demo:** [Add your Railway URL here]  
**GitHub:** [Add your GitHub URL here]

---

## ✨ Features

- 🔐 **Authentication** — Signup & Login with JWT
- 👥 **Role-Based Access** — Admin & Member roles (global + project-level)
- 📁 **Project Management** — Create, edit, delete projects
- ✅ **Task Management** — Create, assign, update, delete tasks
- 📊 **Dashboard** — Stats, overdue tasks, recent activity
- 🎯 **Task Filtering** — Filter by status (Todo/In Progress/Done/Overdue)
- 👤 **Team Management** — Add/remove project members

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite, Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | PostgreSQL + Prisma ORM |
| Auth | JWT (JSON Web Tokens) |
| Deployment | Railway |

---

## 📁 Project Structure

```
team-task-manager/
├── backend/
│   ├── prisma/schema.prisma     # Database schema
│   ├── src/
│   │   ├── controllers/         # Business logic
│   │   ├── middleware/          # JWT auth middleware
│   │   ├── routes/              # API routes
│   │   └── index.js             # Server entry
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/                 # Axios instance
│   │   ├── components/          # Reusable UI components
│   │   ├── context/             # Auth context
│   │   ├── pages/               # Page components
│   │   └── App.jsx              # Routes
│   └── package.json
└── README.md
```

---

## ⚙️ Local Setup

### Prerequisites
- Node.js v18+
- PostgreSQL (installed and running)

### 1. Clone & Install

```bash
git clone <your-repo-url>
cd team-task-manager

# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 2. Configure Backend

```bash
cd backend
cp .env.example .env
```

Edit `.env`:
```env
DATABASE_URL="postgresql://postgres:yourpassword@localhost:5432/teamtaskmanager"
JWT_SECRET="any-random-secret-string-here"
PORT=5000
FRONTEND_URL=http://localhost:5173
```

### 3. Setup Database

```bash
cd backend
npx prisma db push       # Creates all tables
npx prisma generate      # Generates Prisma client
```

### 4. Start Backend

```bash
cd backend
npm run dev
# Running on http://localhost:5000
```

### 5. Configure & Start Frontend

```bash
cd frontend
# No .env needed for local dev (proxy handles /api)
npm run dev
# Running on http://localhost:5173
```

### 6. Open App
Visit `http://localhost:5173` in your browser.

> **Note:** The first user to register automatically becomes **Admin**!

---

## 🚀 Railway Deployment

### Step 1: Push to GitHub
```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/yourusername/team-task-manager.git
git push -u origin main
```

### Step 2: Deploy Backend

1. Go to [railway.app](https://railway.app) and sign in with GitHub
2. Click **New Project → Deploy from GitHub repo**
3. Select your repository
4. Set **Root Directory** to `backend`
5. Add a **PostgreSQL** service to the project
6. Add these Environment Variables in Railway dashboard:
   ```
   JWT_SECRET=your-super-secret-key-here
   FRONTEND_URL=https://your-frontend.railway.app
   DATABASE_URL=  (Railway auto-fills this from PostgreSQL service)
   NODE_ENV=production
   ```
7. Deploy! Railway will run `npx prisma db push && node src/index.js`

### Step 3: Deploy Frontend

1. In same Railway project, click **New Service → GitHub Repo**
2. Set **Root Directory** to `frontend`
3. Add Environment Variable:
   ```
   VITE_API_URL=https://your-backend-service.railway.app/api
   ```
4. Set **Build Command**: `npm run build`
5. Set **Start Command**: `npx serve dist -p $PORT`
   - First install serve: add it to package.json dependencies
6. Deploy!

---

## 📡 API Endpoints

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Get current user |

### Projects
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/projects` | Get all user's projects |
| POST | `/api/projects` | Create project |
| GET | `/api/projects/:id` | Get project details |
| PUT | `/api/projects/:id` | Update project |
| DELETE | `/api/projects/:id` | Delete project |
| POST | `/api/projects/:id/members` | Add member |
| DELETE | `/api/projects/:id/members/:userId` | Remove member |

### Tasks
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/tasks/project/:projectId` | Get project tasks |
| POST | `/api/tasks/project/:projectId` | Create task |
| PUT | `/api/tasks/:id` | Update task |
| DELETE | `/api/tasks/:id` | Delete task |

### Dashboard
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/dashboard` | Get dashboard stats |

---

## 🔐 Role-Based Access

| Action | Admin | Project Admin | Member |
|--------|-------|--------------|--------|
| Create Project | ✅ | ✅ | ✅ |
| Delete Any Project | ✅ | ❌ | ❌ |
| Add/Remove Members | ✅ | ✅ | ❌ |
| Create Task | ✅ | ✅ | ✅ |
| Update Any Task | ✅ | ✅ | Only own |
| View All Projects | ✅ | ❌ | ❌ |

---

## 📸 Screenshots

*Add screenshots of your running app here*

---

## 👨‍💻 Author

**Your Name**  
B.Tech Data Science, Final Year  
[GitHub](https://github.com/yourusername) | [LinkedIn](https://linkedin.com/in/yourprofile)
