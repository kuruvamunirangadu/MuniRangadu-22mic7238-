# QuantumTasks - Multi-Page Todo Application

A modern, high-performance, dark-themed Todo Application built using a **React frontend** configured as a **Multi-Page Application (MPA)** (rather than a Single Page Application SPA) and a **Node.js Express backend** with file-based JSON storage.

---

## Project Structure

```
/
├── backend/
│   ├── data/
│   │   └── todos.json         # Local database storage (JSON format)
│   ├── server.js              # Express API Server
│   └── package.json           # Backend scripts and dependencies
├── frontend/
│   ├── index.html             # Entry point for the Todo List Dashboard
│   ├── todo.html              # Entry point for the Single Todo Detail page (?id=<uuid>)
│   ├── vite.config.js         # Multi-page Rollup config & API Proxy setup
│   ├── package.json           # Frontend dependencies (React, Vite, Lucide icons)
│   └── src/
│       ├── list.jsx           # React app for index.html (Dashboard)
│       ├── detail.jsx         # React app for todo.html (Detail View)
│       └── styles.css         # Custom premium CSS variables, glassmorphism, & layouts
├── README.md                  # Setup and API specifications (this file)
└── FEATURES.md                # Feature specifications and design choices
```

---

## Technology Stack

- **Frontend**: React 18, Vite 5 (configured for Multi-Page entry bundling), Lucide Icons for vector interfaces, custom CSS variables for premium dark layout theme.
- **Backend**: Node.js, Express.js (v4), Cors, Morgan logger, UUID.
- **Database**: Local JSON storage with transactional read/write helpers in the server.

---

## Quick Start & Running instructions

Ensure you have [Node.js](https://nodejs.org/) installed (LTS version recommended).

### 1. Run the Backend Server
Open a terminal in the root folder, navigate to the `backend` directory, install packages, and start the development server:
```bash
cd backend
npm install
npm run dev
```
The server will boot and listen on **port 3000**. It will also initialize the directory `backend/data/` and the storage file `todos.json`.

### 2. Run the Frontend Development Server
Open a second terminal in the root folder, navigate to the `frontend` directory, install packages, and start the Vite dev server:
```bash
cd frontend
npm install
npm run dev
```
Vite will boot and host the front end on **port 5173**. Open your browser to [http://localhost:5173](http://localhost:5173).

---

## API Endpoints Reference

All requests and responses use JSON formatting. The backend runs on port 3000 (proxied via Vite on port 5173 under `/api/*`).

### `GET /api/todos`
Fetch all todos matching the search filters and sort specifications.
- **Query Parameters**:
  - `search` (string): Text filter matching title or description (case-insensitive).
  - `status` (string): Options: `active` (incomplete) or `completed`.
  - `priority` (string): Options: `low`, `medium`, `high`.
  - `category` (string): Options: `work`, `personal`, `shopping`, `urgent`.
  - `sortBy` (string): Field to sort by: `createdAt`, `dueDate`, `priority`, `title`.
  - `sortOrder` (string): Order of sort: `asc` or `desc` (default: `desc`).

### `GET /api/todos/:id`
Fetch details for a single task. Returns `404 Not Found` if the UUID doesn't exist.

### `POST /api/todos`
Create a new task.
- **Payload**:
  ```json
  {
    "title": "Build Multi-page app",
    "description": "Ensure distinct HTML pages are set up in Vite",
    "dueDate": "2026-07-15",
    "priority": "high",
    "category": "work",
    "subtasks": [
      { "text": "Set up server.js", "completed": false },
      { "text": "Create vite.config.js", "completed": false }
    ]
  }
  ```
- **Returns**: Status `201 Created` with the newly formed object including generated UUID and ISO timestamps.

### `PUT /api/todos/:id`
Update an existing task or toggle specific subtask items.
- **Payload**: Provide any fields you want to update (e.g. `completed: true` or updated `subtasks` array).

### `DELETE /api/todos/:id`
Permanently remove a task by its ID.
