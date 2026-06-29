import React, { useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { 
  Plus, Trash2, Search, Calendar, CheckSquare, Square, 
  ExternalLink, Briefcase, User, ShoppingBag, AlertCircle, 
  SlidersHorizontal, Sparkles, Clock, CheckCircle, ListTodo, 
  PlusCircle, X 
} from 'lucide-react';
import './styles.css';

function App() {
  const [todos, setTodos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters state
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [category, setCategory] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');

  // Modal form state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formTitle, setFormTitle] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formDueDate, setFormDueDate] = useState('');
  const [formPriority, setFormPriority] = useState('medium');
  const [formCategory, setFormCategory] = useState('personal');
  const [formSubtasks, setFormSubtasks] = useState([]);
  const [subtaskInput, setSubtaskInput] = useState('');

  // Fetch todos from API
  const fetchTodos = async () => {
    setLoading(true);
    try {
      // Build query string
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (status) params.append('status', status);
      if (priority) params.append('priority', priority);
      if (category) params.append('category', category);
      if (sortBy) params.append('sortBy', sortBy);
      if (sortOrder) params.append('sortOrder', sortOrder);

      const response = await fetch(`/api/todos?${params.toString()}`);
      if (!response.ok) {
        throw new Error('Failed to fetch todos');
      }
      const data = await response.json();
      setTodos(data);
      setError(null);
    } catch (err) {
      console.error(err);
      setError('Could not load tasks. Please make sure the server is running.');
    } finally {
      setLoading(false);
    }
  };

  // Trigger fetch when filters or sorting changes
  useEffect(() => {
    const delayDebounce = setTimeout(() => {
      fetchTodos();
    }, 300); // Debounce search
    return () => clearTimeout(delayDebounce);
  }, [search, status, priority, category, sortBy, sortOrder]);

  // Toggle Todo completion status
  const handleToggleComplete = async (todo) => {
    try {
      const response = await fetch(`/api/todos/${todo.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          completed: !todo.completed,
        }),
      });
      if (!response.ok) {
        throw new Error('Failed to update todo');
      }
      const updated = await response.json();
      setTodos(todos.map(t => t.id === todo.id ? updated : t));
    } catch (err) {
      console.error(err);
      alert('Error updating task');
    }
  };

  // Delete Todo
  const handleDeleteTodo = async (id) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;
    try {
      const response = await fetch(`/api/todos/${id}`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        throw new Error('Failed to delete todo');
      }
      setTodos(todos.filter(t => t.id !== id));
    } catch (err) {
      console.error(err);
      alert('Error deleting task');
    }
  };

  // Add subtask to local form list
  const handleAddSubtask = () => {
    if (!subtaskInput.trim()) return;
    setFormSubtasks([
      ...formSubtasks,
      { id: Date.now().toString(), text: subtaskInput.trim(), completed: false }
    ]);
    setSubtaskInput('');
  };

  // Remove subtask from local form list
  const handleRemoveSubtask = (id) => {
    setFormSubtasks(formSubtasks.filter(s => s.id !== id));
  };

  // Handle Form Submit (Create Todo)
  const handleSubmitTodo = async (e) => {
    e.preventDefault();
    if (!formTitle.trim()) {
      alert('Title is required');
      return;
    }

    try {
      const newTodo = {
        title: formTitle,
        description: formDesc,
        dueDate: formDueDate || null,
        priority: formPriority,
        category: formCategory,
        subtasks: formSubtasks.map(s => ({ text: s.text, completed: s.completed }))
      };

      const response = await fetch('/api/todos', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(newTodo),
      });

      if (!response.ok) {
        throw new Error('Failed to create task');
      }

      setIsModalOpen(false);
      resetForm();
      fetchTodos();
    } catch (err) {
      console.error(err);
      alert('Failed to save task');
    }
  };

  // Reset form inputs
  const resetForm = () => {
    setFormTitle('');
    setFormDesc('');
    setFormDueDate('');
    setFormPriority('medium');
    setFormCategory('personal');
    setFormSubtasks([]);
    setSubtaskInput('');
  };

  // Compute Statistics based on ALL fetched todos (without search/filter overrides for full overview,
  // but let's compute statistics on the current fetched list, or better yet, a separate fetch or local filter calculation)
  // Let's compute them on the current filtered list or fetch all. Since stats are helpful to show overall completion,
  // we'll compute it from the fetched list for now (or let's make it look fantastic based on the loaded list).
  const totalCount = todos.length;
  const completedCount = todos.filter(t => t.completed).length;
  const activeCount = totalCount - completedCount;
  const completionRate = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  
  const overdueCount = todos.filter(t => {
    if (t.completed || !t.dueDate) return false;
    return new Date(t.dueDate) < new Date().setHours(0, 0, 0, 0);
  }).length;

  const getCategoryIcon = (cat) => {
    switch (cat) {
      case 'work': return <Briefcase size={14} />;
      case 'personal': return <User size={14} />;
      case 'shopping': return <ShoppingBag size={14} />;
      default: return <Sparkles size={14} />;
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const isOverdue = (todo) => {
    if (todo.completed || !todo.dueDate) return false;
    return new Date(todo.dueDate) < new Date().setHours(0, 0, 0, 0);
  };

  return (
    <div className="container">
      {/* Header */}
      <header>
        <div className="logo-section">
          <h1><ListTodo size={32} /> QuantumTasks</h1>
          <p>Next-gen task management system</p>
        </div>
        <button className="btn btn-primary" onClick={() => setIsModalOpen(true)}>
          <Plus size={18} /> Create Task
        </button>
      </header>

      {/* Stats Section */}
      <div className="stats-grid">
        <div className="glass-card stat-card">
          <div className="stat-icon"><ListTodo /></div>
          <div className="stat-info">
            <h3>Total Tasks</h3>
            <p>{totalCount}</p>
          </div>
        </div>
        <div className="glass-card stat-card">
          <div className="stat-icon" style={{color: '#34d399', borderColor: 'rgba(52,211,153,0.3)', background: 'rgba(52,211,153,0.1)'}}><CheckCircle /></div>
          <div className="stat-info">
            <h3>Completed</h3>
            <p>{completedCount}</p>
          </div>
        </div>
        <div className="glass-card stat-card">
          <div className="stat-icon" style={{color: '#60a5fa', borderColor: 'rgba(96,165,250,0.3)', background: 'rgba(96,165,250,0.1)'}}><Clock /></div>
          <div className="stat-info">
            <h3>In Progress</h3>
            <p>{activeCount}</p>
          </div>
        </div>
        <div className="glass-card stat-card">
          <div className="stat-icon" style={{color: '#fb7185', borderColor: 'rgba(251,113,133,0.3)', background: 'rgba(251,113,133,0.1)'}}><AlertCircle /></div>
          <div className="stat-info">
            <h3>Overdue</h3>
            <p>{overdueCount}</p>
          </div>
        </div>
      </div>

      {/* Filter and Sorting Controls */}
      <div className="glass-card controls-bar">
        <div className="search-input-wrapper">
          <Search size={18} className="search-icon" />
          <input 
            type="text" 
            placeholder="Search tasks by title or description..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="filters-group">
          {/* Status Filter */}
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="completed">Completed</option>
          </select>

          {/* Priority Filter */}
          <select value={priority} onChange={(e) => setPriority(e.target.value)}>
            <option value="">All Priorities</option>
            <option value="high">High Priority</option>
            <option value="medium">Medium Priority</option>
            <option value="low">Low Priority</option>
          </select>

          {/* Category Filter */}
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">All Categories</option>
            <option value="work">Work</option>
            <option value="personal">Personal</option>
            <option value="shopping">Shopping</option>
            <option value="urgent">Urgent</option>
          </select>

          {/* Sort By Field */}
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="createdAt">Date Created</option>
            <option value="dueDate">Due Date</option>
            <option value="priority">Priority level</option>
            <option value="title">Alphabetical</option>
          </select>

          {/* Sort Order Toggle */}
          <button 
            className="btn btn-secondary" 
            style={{padding: '0.8rem'}}
            title={sortOrder === 'asc' ? 'Ascending' : 'Descending'}
            onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
          >
            <SlidersHorizontal size={16} style={{transform: sortOrder === 'desc' ? 'scaleY(-1)' : 'none'}} />
          </button>
        </div>
      </div>

      {/* Task List Grid */}
      {loading ? (
        <div style={{textAlign: 'center', padding: '3rem', color: 'var(--text-muted)'}}>Loading QuantumTasks...</div>
      ) : error ? (
        <div className="glass-card" style={{color: '#f87171', border: '1px solid rgba(239, 68, 68, 0.3)', padding: '2rem', textAlign: 'center'}}>
          <AlertCircle style={{margin: '0 auto 1rem', display: 'block'}} size={40} />
          <p>{error}</p>
          <button className="btn btn-secondary" style={{marginTop: '1rem'}} onClick={fetchTodos}>Try Again</button>
        </div>
      ) : todos.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">📋</div>
          <h3>No tasks found</h3>
          <p>Create a task or clear filters to see your work dashboard.</p>
          {(search || status || priority || category) && (
            <button className="btn btn-secondary" onClick={() => {
              setSearch('');
              setStatus('');
              setPriority('');
              setCategory('');
            }}>Reset Filters</button>
          )}
        </div>
      ) : (
        <div className="todo-grid">
          {todos.map((todo) => {
            const subtaskTotal = todo.subtasks?.length || 0;
            const subtaskCompleted = todo.subtasks?.filter(s => s.completed).length || 0;
            const progressPct = subtaskTotal > 0 ? Math.round((subtaskCompleted / subtaskTotal) * 100) : 0;
            const overdue = isOverdue(todo);

            return (
              <div key={todo.id} className={`glass-card todo-card ${todo.completed ? 'completed-card' : ''}`}>
                
                {/* Card Title & Checkbox */}
                <div className="todo-header">
                  <div className="todo-title-row">
                    <input 
                      type="checkbox" 
                      className="todo-checkbox"
                      checked={todo.completed} 
                      onChange={() => handleToggleComplete(todo)}
                      title={todo.completed ? "Mark as Active" : "Mark as Completed"}
                    />
                    <h2 className="todo-title">{todo.title}</h2>
                  </div>
                </div>

                {/* Card Description */}
                <p className="todo-desc">{todo.description || 'No description provided.'}</p>

                {/* Badges */}
                <div className="todo-badges">
                  {/* Priority Badge */}
                  <span className={`badge badge-${todo.priority}`}>
                    {todo.priority}
                  </span>

                  {/* Category Badge */}
                  <span className={`badge badge-${todo.category}`}>
                    {getCategoryIcon(todo.category)} {todo.category}
                  </span>
                </div>

                {/* Subtask progress bar */}
                {subtaskTotal > 0 && (
                  <div style={{marginBottom: '1.25rem'}}>
                    <div className="subtasks-summary">
                      <span>Subtasks</span>
                      <span>{subtaskCompleted} / {subtaskTotal} ({progressPct}%)</span>
                    </div>
                    <div className="progress-track">
                      <div className="progress-fill" style={{width: `${progressPct}%`}}></div>
                    </div>
                  </div>
                )}

                {/* Footer Info & Actions */}
                <div className="todo-footer">
                  <div className={`due-date ${overdue ? 'overdue' : ''}`}>
                    <Calendar size={14} /> 
                    <span>
                      {todo.dueDate ? (overdue ? `Overdue: ${formatDate(todo.dueDate)}` : formatDate(todo.dueDate)) : 'No due date'}
                    </span>
                  </div>

                  <div className="todo-actions">
                    {/* View details */}
                    <button 
                      className="btn-icon"
                      title="View details & subtasks"
                      onClick={() => window.location.href = `/todo.html?id=${todo.id}`}
                    >
                      <ExternalLink size={15} />
                    </button>
                    {/* Delete */}
                    <button 
                      className="btn-icon btn-icon-danger"
                      title="Delete task"
                      onClick={() => handleDeleteTodo(todo.id)}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

              </div>
            );
          })}
        </div>
      )}

      {/* Floating Create Task Modal */}
      {isModalOpen && (
        <div className="modal-overlay" onClick={() => setIsModalOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Create New Task</h2>
              <button className="btn-icon" onClick={() => setIsModalOpen(false)}><X size={18} /></button>
            </div>

            <form onSubmit={handleSubmitTodo}>
              {/* Title */}
              <div className="form-group">
                <label>Title <span style={{color: '#f87171'}}>*</span></label>
                <input 
                  type="text" 
                  required 
                  placeholder="Task title..."
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                />
              </div>

              {/* Description */}
              <div className="form-group">
                <label>Description</label>
                <textarea 
                  rows="3" 
                  placeholder="Task details and explanation..."
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                ></textarea>
              </div>

              <div className="form-row">
                {/* Priority */}
                <div className="form-group">
                  <label>Priority</label>
                  <select value={formPriority} onChange={(e) => setFormPriority(e.target.value)}>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>

                {/* Category */}
                <div className="form-group">
                  <label>Category</label>
                  <select value={formCategory} onChange={(e) => setFormCategory(e.target.value)}>
                    <option value="personal">Personal</option>
                    <option value="work">Work</option>
                    <option value="shopping">Shopping</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
              </div>

              {/* Due Date */}
              <div className="form-group">
                <label>Due Date</label>
                <input 
                  type="date" 
                  style={{
                    width: '100%',
                    padding: '0.8rem',
                    background: 'rgba(255, 255, 255, 0.03)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '10px',
                    color: 'var(--text-main)',
                    outline: 'none'
                  }}
                  value={formDueDate}
                  onChange={(e) => setFormDueDate(e.target.value)}
                />
              </div>

              {/* Subtasks Builder */}
              <div className="form-group">
                <label>Subtasks</label>
                
                {/* Subtask input */}
                <div className="subtask-input-row" style={{marginBottom: '0.5rem'}}>
                  <input 
                    type="text" 
                    placeholder="Add a subtask step..." 
                    value={subtaskInput}
                    onChange={(e) => setSubtaskInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddSubtask();
                      }
                    }}
                    style={{flexGrow: 1}}
                  />
                  <button 
                    type="button" 
                    className="btn btn-secondary" 
                    style={{padding: '0.8rem 1rem'}}
                    onClick={handleAddSubtask}
                  >
                    <PlusCircle size={18} />
                  </button>
                </div>

                {/* Added subtasks list */}
                {formSubtasks.length > 0 && (
                  <div className="subtask-form-list">
                    {formSubtasks.map((st) => (
                      <div key={st.id} className="subtask-form-item">
                        <span>{st.text}</span>
                        <button 
                          type="button" 
                          className="btn-icon btn-icon-danger" 
                          style={{width: '24px', height: '24px', borderRadius: '6px'}}
                          onClick={() => handleRemoveSubtask(st.id)}
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Actions */}
              <div style={{display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '1.75rem'}}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Create Task</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

const container = document.getElementById('root');
const root = createRoot(container);
root.render(<App />);
