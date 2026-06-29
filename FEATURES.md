# QuantumTasks - Features & Specifications

This document outlines the features and functionalities implemented in the QuantumTasks Todo Application, along with design decisions and architecture notes.

---

## 1. Multi-Page Architecture (MPA)

Unlike standard React applications which rely on Client-Side Routers (like React Router) to swap components dynamically within a Single Page Application (SPA) structure, **QuantumTasks is designed as a Multi-Page Application (MPA)**.

### How it works:
- **Multiple Entrypoints**: We configured the bundler (Vite + Rollup) to look for two distinct input HTML files: `index.html` (the Todo Dashboard) and `todo.html` (the Single Todo Detail view).
- **Physical Page Navigations**:
  - When you click "View Details" on a task card, the browser performs a standard physical navigation by loading `/todo.html?id=<uuid>`.
  - When clicking "Back to Dashboard", the browser unmounts the page and reloads `/index.html`.
- **Dedicated Entry Scripts**:
  - `index.html` mounts `src/list.jsx` containing Dashboard state and statistics.
  - `todo.html` mounts `src/detail.jsx` containing single task state, subtasks editor, and detailed metadata.
- **Proxy Server**: When developing locally, Vite's proxy forwards requests under `/api/` to the Node.js Express server running on port 3000, preventing CORS errors and keeping endpoints clean.

---

## 2. Page 1: Todo List Dashboard (`index.html`)

The dashboard provides a premium, responsive layout for managing the complete lifecycle of tasks.

### A. Statistics & Overview Panel
Calculated dynamically based on your tasks:
- **Total Tasks**: Overall number of loaded tasks.
- **Completed**: Number of completed tasks.
- **In Progress**: Count of active/incomplete tasks.
- **Overdue**: Alert count of active tasks whose due date has passed.

### B. Filter & Sort Bar
Provides queries that run on the Express server:
- **Search**: Checks title and description case-insensitively.
- **Status Filter**: Toggles between Active (Incomplete) or Completed tasks.
- **Priority Filter**: Restricts list to tasks marked Low, Medium, or High priority.
- **Category Filter**: Restricts list to Work, Personal, Shopping, or Urgent.
- **Sorting Options**: Sort by date created, due date, priority (High > Medium > Low), or alphabetically by title.
- **Direction Toggle**: Sort order can be quickly inverted (Ascending / Descending).

### C. Task Cards Grid
- **Status Toggling**: Users can check/uncheck the task box directly from the card. Checking a task will update the database, apply a strike-through to the title, and fade the card.
- **Subtask Progress Tracking**: Displays a fraction of subtasks completed (e.g., `2 / 5`) along with a smooth completion progress bar.
- **Color Badges**: Features badges for categories (Work, Personal, Shopping, Urgent) and priority levels (High = red, Medium = amber, Low = blue) for instant scanability.
- **Due Date Alerts**: Displays due date with calendar icon. Active tasks that have passed their due date turn red and read "Overdue: [Date]".
- **Actions**:
  - **View Details**: Redirects to the detail page with query parameter.
  - **Delete Task**: Triggers a prompt to confirm and removes the task from database.

### D. Task Creation Modal
- Launches a floating overlay with blurred background.
- Captures title, optional description, category selection, priority level, and due date.
- **Dynamic Subtasks Builder**: Users can type subtask steps, click "Add Step", and view a list of planned subtasks before final creation.

---

## 3. Page 2: Single Todo View (`todo.html`)

This page provides an isolated environment to focus on a single task, manage complex subtask trees, and update specific fields.

### A. URL Query Parameter Parsing
- On load, the page reads `window.location.search` to get the `?id=UUID` parameter.
- It fetches details directly from `/api/todos/:id`. If the ID is invalid or missing, it shows a user-friendly error card allowing navigation back to the dashboard.

### B. Split Panel Layout
- **Left Panel (Work Area)**:
  - Big title, status badge, category badge, and priority badge.
  - Detailed, line-broken description.
  - **Subtasks Interactive Checklist**: Users can add new subtasks directly, toggle existing ones, or delete them. Every change immediately updates the database.
- **Right Panel (Sidebar Metadata)**:
  - **Overall Task Status Toggles**: Large buttons to switch status between "Active" and "Completed".
  - **Information List**: Displays due date (with overdue state alert), priority, category, created date, and last modified date.
  - **Quick Actions**:
    - **Edit Task Info**: Opens the Edit Modal.
    - **Delete Task**: Removes the task and redirects back to dashboard.

### C. Task Editor Modal
- Allows updating the title, description, category, priority, and due date of the task.
- Saves changes and immediately updates the page layout without reload.

---

## 4. Backend & Database System

The backend is built as a lightweight, robust JSON service.

- **Express Server**: Handles routing, parsing of request bodies, logging via Morgan, and JSON API responses.
- **Transactional File Database**: Saves tasks in `backend/data/todos.json`. It includes async file write operations and auto-generates directories/files on launch if not present.
- **Filter and Search Engine**: Built-in routing handlers parse URL query parameters, map priorities to values for sorting, filter text, and return clean JSON sets.
