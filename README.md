# Project Portfolio Dashboard

A full-stack web application for Scrum Masters, Tech Managers, and leadership to input project data and visualize it through an interactive dashboard.

## Quick Start

### Prerequisites
- **Node.js v22+** — Required for Vite 8

### 1. Start the Backend
```bash
cd server
npm install
node index.js
```
The API server starts on **http://localhost:3001**

### 2. Start the Frontend
```bash
cd client
npm install
npm run dev
```
The app opens on **http://localhost:5173**

### 3. Login
Use the default admin credentials:
- **Username:** `admin`
- **Password:** `admin123`

## Features

- 📊 **Interactive Dashboard** — KPI cards, pie chart, bar charts, stacked bar chart
- 📝 **Project Form** — Grouped fields with validation, currency formatting, submit/reset
- 📋 **Project Table** — Search, column sorting, pagination, view/edit/delete actions
- 🔍 **Global Filters** — Filter by Business Area, Domain, Project Type, Senior Director
- 📥 **CSV Export** — Export filtered data as CSV
- 🔐 **JWT Auth** — Login/register with role-based access
- 🌙 **Dark/Light Mode** — Toggle in the top bar
- 📱 **Responsive** — Mobile-friendly with collapsible sidebar

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + Vite 8 |
| Styling | Tailwind CSS v4 |
| Charts | Recharts |
| Icons | Lucide React |
| Backend | Node.js + Express |
| Database | SQLite (better-sqlite3) |
| Auth | JWT + bcrypt |
| Export | json2csv |

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/login` | Login |
| POST | `/api/auth/register` | Register |
| GET | `/api/projects` | List projects (search, filter, sort, paginate) |
| GET | `/api/projects/:id` | Get single project |
| POST | `/api/projects` | Create project |
| PUT | `/api/projects/:id` | Update project |
| DELETE | `/api/projects/:id` | Delete project |
| GET | `/api/projects/stats/kpis` | KPI summary |
| GET | `/api/projects/stats/aggregation` | Budget aggregations |
| GET | `/api/export/csv` | Export CSV |

## Database

SQLite with automatic schema creation and 12 sample projects pre-seeded across all business areas and domains.

Default admin user: `admin` / `admin123`
