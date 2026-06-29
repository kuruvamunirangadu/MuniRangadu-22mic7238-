const express = require('express');
const cors = require('cors');
const fs = require('fs').promises;
const path = require('path');
const morgan = require('morgan');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'todos.json');

// Middleware
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

// Serve static assets from frontend build directory
app.use(express.static(path.join(__dirname, '../frontend/dist')));

// Ensure data folder and todos.json file exist
async function initDb() {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    try {
      await fs.access(DATA_FILE);
    } catch {
      // File doesn't exist, create with empty array
      await fs.writeFile(DATA_FILE, JSON.stringify([], null, 2));
      console.log('Database file created successfully.');
    }
  } catch (err) {
    console.error('Error initializing database:', err);
  }
}

// Helper to read todos
async function readTodos() {
  try {
    const data = await fs.readFile(DATA_FILE, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    console.error('Error reading todos file, returning empty array:', err);
    return [];
  }
}

// Helper to write todos
async function writeTodos(todos) {
  try {
    await fs.writeFile(DATA_FILE, JSON.stringify(todos, null, 2), 'utf8');
  } catch (err) {
    console.error('Error writing todos file:', err);
    throw err;
  }
}

// Map priority to numeric values for sorting
const PRIORITY_MAP = {
  high: 3,
  medium: 2,
  low: 1
};

// CRUD API Routes

// 1. GET /api/todos (Read all, with search, filters, and sorting)
app.get('/api/todos', async (req, res) => {
  try {
    let todos = await readTodos();
    const { search, status, priority, category, sortBy, sortOrder } = req.query;

    // Filter by text search (matches title or description case-insensitively)
    if (search) {
      const searchLower = search.toLowerCase();
      todos = todos.filter(
        todo => 
          (todo.title && todo.title.toLowerCase().includes(searchLower)) ||
          (todo.description && todo.description.toLowerCase().includes(searchLower))
      );
    }

    // Filter by status (completed is boolean)
    if (status !== undefined && status !== '') {
      const isCompleted = status === 'completed';
      todos = todos.filter(todo => todo.completed === isCompleted);
    }

    // Filter by priority
    if (priority) {
      todos = todos.filter(todo => todo.priority === priority.toLowerCase());
    }

    // Filter by category
    if (category) {
      todos = todos.filter(todo => todo.category && todo.category.toLowerCase() === category.toLowerCase());
    }

    // Sorting logic
    if (sortBy) {
      const order = sortOrder === 'desc' ? -1 : 1;
      todos.sort((a, b) => {
        let valA = a[sortBy];
        let valB = b[sortBy];

        // Custom priority sorting
        if (sortBy === 'priority') {
          valA = PRIORITY_MAP[a.priority] || 0;
          valB = PRIORITY_MAP[b.priority] || 0;
        }

        // Custom string / date / default sorting
        if (valA === undefined || valA === null) return 1 * order;
        if (valB === undefined || valB === null) return -1 * order;

        if (typeof valA === 'string') {
          return valA.localeCompare(valB) * order;
        }
        return (valA < valB ? -1 : valA > valB ? 1 : 0) * order;
      });
    } else {
      // Default sort: newest created first
      todos.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }

    res.json(todos);
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve todos' });
  }
});

// 2. GET /api/todos/:id (Read single todo)
app.get('/api/todos/:id', async (req, res) => {
  try {
    const todos = await readTodos();
    const todo = todos.find(t => t.id === req.params.id);
    if (!todo) {
      return res.status(404).json({ error: 'Todo not found' });
    }
    res.json(todo);
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve todo' });
  }
});

// 3. POST /api/todos (Create new todo)
app.post('/api/todos', async (req, res) => {
  try {
    const { title, description, dueDate, priority, category, subtasks } = req.body;

    if (!title || typeof title !== 'string' || title.trim() === '') {
      return res.status(400).json({ error: 'Title is required and must be a string' });
    }

    const todos = await readTodos();
    const now = new Date().toISOString();

    const newTodo = {
      id: uuidv4(),
      title: title.trim(),
      description: (description || '').trim(),
      dueDate: dueDate || null,
      priority: (priority || 'medium').toLowerCase(),
      category: (category || 'personal').toLowerCase(),
      completed: false,
      subtasks: Array.isArray(subtasks) 
        ? subtasks.map(s => ({
            id: s.id || uuidv4(),
            text: s.text.trim(),
            completed: !!s.completed
          }))
        : [],
      createdAt: now,
      updatedAt: now
    };

    todos.push(newTodo);
    await writeTodos(todos);

    res.status(201).json(newTodo);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create todo' });
  }
});

// 4. PUT /api/todos/:id (Update todo)
app.put('/api/todos/:id', async (req, res) => {
  try {
    const { title, description, dueDate, priority, category, completed, subtasks } = req.body;
    const todos = await readTodos();
    const index = todos.findIndex(t => t.id === req.params.id);

    if (index === -1) {
      return res.status(404).json({ error: 'Todo not found' });
    }

    const existingTodo = todos[index];
    const now = new Date().toISOString();

    // Fields updates
    if (title !== undefined) {
      if (typeof title !== 'string' || title.trim() === '') {
        return res.status(400).json({ error: 'Title cannot be empty' });
      }
      existingTodo.title = title.trim();
    }

    if (description !== undefined) {
      existingTodo.description = description.trim();
    }

    if (dueDate !== undefined) {
      existingTodo.dueDate = dueDate || null;
    }

    if (priority !== undefined) {
      existingTodo.priority = priority.toLowerCase();
    }

    if (category !== undefined) {
      existingTodo.category = category.toLowerCase();
    }

    if (completed !== undefined) {
      existingTodo.completed = !!completed;
    }

    if (subtasks !== undefined && Array.isArray(subtasks)) {
      existingTodo.subtasks = subtasks.map(s => ({
        id: s.id || uuidv4(),
        text: s.text.trim(),
        completed: !!s.completed
      }));
    }

    existingTodo.updatedAt = now;
    todos[index] = existingTodo;

    await writeTodos(todos);
    res.json(existingTodo);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update todo' });
  }
});

// 5. DELETE /api/todos/:id (Delete todo)
app.delete('/api/todos/:id', async (req, res) => {
  try {
    const todos = await readTodos();
    const index = todos.findIndex(t => t.id === req.params.id);

    if (index === -1) {
      return res.status(404).json({ error: 'Todo not found' });
    }

    todos.splice(index, 1);
    await writeTodos(todos);

    res.json({ message: 'Todo deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete todo' });
  }
});

// Start server after DB init
initDb().then(() => {
  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
});
