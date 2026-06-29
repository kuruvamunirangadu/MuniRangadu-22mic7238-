import React, { useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { 
  ArrowLeft, Calendar, AlertCircle, Trash2, Edit, CheckCircle, 
  Clock, Plus, X, Briefcase, User, ShoppingBag, Sparkles, 
  PlusCircle, Save, FileText 
} from 'lucide-react';
import './styles.css';

function App() {
  const [todo, setTodo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Edit mode state
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editDueDate, setEditDueDate] = useState('');
  const [editPriority, setEditPriority] = useState('medium');
  const [editCategory, setEditCategory] = useState('personal');

  // Subtask local entry
  const [newSubtaskText, setNewSubtaskText] = useState('');

  // Extract ID from URL query parameters (e.g. ?id=UUID)
  const getTodoId = () => {
    const params = new URLSearchParams(window.location.search);
    return params.get('id');
  };

  const todoId = getTodoId();

  // Fetch single todo details
  const fetchTodo = async () => {
    if (!todoId) {
      setError('No task ID was specified in the URL. Please go back to the dashboard.');
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`/api/todos/${todoId}`);
      if (!response.ok) {
        if (response.status === 404) {
          throw new Error('Task not found. It may have been deleted.');
        }
        throw new Error('Failed to retrieve task details.');
      }
      const data = await response.json();
      setTodo(data);
      
      // Initialize edit fields
      setEditTitle(data.title);
      setEditDesc(data.description || '');
      setEditDueDate(data.dueDate ? data.dueDate.split('T')[0] : '');
      setEditPriority(data.priority);
      setEditCategory(data.category);
      
      setError(null);
    } catch (err) {
      console.error(err);
      setError(err.message || 'Failed to retrieve task details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTodo();
  }, [todoId]);

  // Update specific fields on the server
  const updateTodoOnServer = async (updatedFields) => {
    try {
      const response = await fetch(`/api/todos/${todoId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updatedFields),
      });

      if (!response.ok) {
        throw new Error('Failed to update task');
      }

      const updated = await response.json();
      setTodo(updated);
      return updated;
    } catch (err) {
      console.error(err);
      alert('Error updating task: ' + err.message);
    }
  };

  // Toggle single subtask status
  const handleToggleSubtask = async (subtaskId) => {
    const updatedSubtasks = todo.subtasks.map(s => 
      s.id === subtaskId ? { ...s, completed: !s.completed } : s
    );
    
    // Check if all subtasks are complete and if we should offer completion, 
    // but we will keep them independent and just update subtasks array.
    await updateTodoOnServer({ subtasks: updatedSubtasks });
  };

  // Add new subtask directly
  const handleAddSubtask = async (e) => {
    e.preventDefault();
    if (!newSubtaskText.trim()) return;

    const newSubtask = {
      id: Date.now().toString(), // Will be normalized to uuid on backend
      text: newSubtaskText.trim(),
      completed: false
    };

    const updatedSubtasks = [...(todo.subtasks || []), newSubtask];
    const success = await updateTodoOnServer({ subtasks: updatedSubtasks });
    if (success) {
      setNewSubtaskText('');
    }
  };

  // Delete subtask
  const handleDeleteSubtask = async (subtaskId) => {
    const updatedSubtasks = todo.subtasks.filter(s => s.id !== subtaskId);
    await updateTodoOnServer({ subtasks: updatedSubtasks });
  };

  // Toggle todo overall status (completed / active)
  const handleToggleStatus = async (isCompleted) => {
    await updateTodoOnServer({ completed: isCompleted });
  };

  // Save changes from Edit Mode
  const handleSaveChanges = async (e) => {
    e.preventDefault();
    if (!editTitle.trim()) {
      alert('Title is required');
      return;
    }

    const fields = {
      title: editTitle.trim(),
      description: editDesc.trim(),
      dueDate: editDueDate || null,
      priority: editPriority,
      category: editCategory
    };

    const success = await updateTodoOnServer(fields);
    if (success) {
      setIsEditing(false);
    }
  };

  // Delete task and redirect to dashboard
  const handleDeleteTask = async () => {
    if (!window.confirm('Are you sure you want to permanently delete this task?')) return;
    try {
      const response = await fetch(`/api/todos/${todoId}`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        throw new Error('Failed to delete task');
      }
      alert('Task deleted successfully.');
      window.location.href = '/index.html';
    } catch (err) {
      console.error(err);
      alert('Error deleting task');
    }
  };

  const getCategoryIcon = (cat) => {
    switch (cat) {
      case 'work': return <Briefcase size={14} />;
      case 'personal': return <User size={14} />;
      case 'shopping': return <ShoppingBag size={14} />;
      default: return <Sparkles size={14} />;
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'None';
    const date = new Date(dateStr);
    return date.toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' });
  };

  const formatDateTime = (dateStr) => {
    if (!dateStr) return 'None';
    const date = new Date(dateStr);
    return date.toLocaleString(undefined, { 
      month: 'short', day: 'numeric', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  };

  const isOverdue = () => {
    if (!todo || todo.completed || !todo.dueDate) return false;
    return new Date(todo.dueDate) < new Date().setHours(0, 0, 0, 0);
  };

  return (
    <div className="container">
      {/* Back button */}
      <a href="/index.html" className="back-link">
        <ArrowLeft size={16} /> Back to Dashboard
      </a>

      {loading ? (
        <div style={{textAlign: 'center', padding: '5rem', color: 'var(--text-muted)'}}>Loading task details...</div>
      ) : error ? (
        <div className="glass-card" style={{color: '#f87171', border: '1px solid rgba(239, 68, 68, 0.3)', padding: '3rem', textAlign: 'center', maxWidth: '600px', margin: '2rem auto'}}>
          <AlertCircle style={{margin: '0 auto 1.5rem', display: 'block'}} size={48} />
          <h2 style={{marginBottom: '0.5rem'}}>Error Loading Task</h2>
          <p style={{marginBottom: '1.5rem'}}>{error}</p>
          <a href="/index.html" className="btn btn-secondary">Return to Dashboard</a>
        </div>
      ) : (
        <div className="detail-layout">
          
          {/* Main Card (Left Side) */}
          <div className="glass-card">
            
            {/* Title Header */}
            <div className="detail-main-header">
              <div>
                <h1 className="detail-title">{todo.title}</h1>
                <div style={{display: 'flex', gap: '0.5rem', marginTop: '0.75rem', flexWrap: 'wrap'}}>
                  <span className={`badge badge-${todo.priority}`}>{todo.priority} Priority</span>
                  <span className={`badge badge-${todo.category}`}>{getCategoryIcon(todo.category)} {todo.category}</span>
                  {todo.completed ? (
                    <span className="badge" style={{background: 'rgba(52, 211, 153, 0.15)', borderColor: 'rgba(52,211,153,0.3)', color: '#34d399'}}>Completed</span>
                  ) : (
                    <span className="badge" style={{background: 'rgba(96, 165, 250, 0.15)', borderColor: 'rgba(96,165,250,0.3)', color: '#60a5fa'}}>Active</span>
                  )}
                  {isOverdue() && (
                    <span className="badge" style={{background: 'rgba(239, 68, 68, 0.15)', borderColor: 'rgba(239,68,68,0.4)', color: '#f87171'}}>Overdue</span>
                  )}
                </div>
              </div>
            </div>

            {/* Description */}
            <div>
              <h2 className="detail-desc-title">Description</h2>
              <p className="detail-desc-content">
                {todo.description || 'No description provided for this task.'}
              </p>
            </div>

            {/* Subtasks Section */}
            <div className="subtasks-section">
              <h3><CheckSquare size={18} /> Subtasks Checklist</h3>
              
              {/* Add Subtask Input Form */}
              <form onSubmit={handleAddSubtask} className="subtask-input-row" style={{marginBottom: '1.5rem'}}>
                <input 
                  type="text" 
                  placeholder="Add a new subtask step..." 
                  value={newSubtaskText}
                  onChange={(e) => setNewSubtaskText(e.target.value)}
                  style={{flexGrow: 1}}
                />
                <button type="submit" className="btn btn-secondary" style={{padding: '0.8rem 1.2rem'}}>
                  <Plus size={16} /> Add Step
                </button>
              </form>

              {/* Subtasks List */}
              {(!todo.subtasks || todo.subtasks.length === 0) ? (
                <p style={{color: 'var(--text-muted)', fontSize: '0.95rem', fontStyle: 'italic', padding: '1rem 0'}}>
                  No subtasks added yet. Use the field above to add steps.
                </p>
              ) : (
                <div>
                  {todo.subtasks.map((st) => (
                    <div key={st.id} className={`detail-subtask-item ${st.completed ? 'sub-completed' : ''}`}>
                      <input 
                        type="checkbox" 
                        className="todo-checkbox"
                        checked={st.completed}
                        onChange={() => handleToggleSubtask(st.id)}
                      />
                      <span className="detail-subtask-text">{st.text}</span>
                      <button 
                        className="btn-icon btn-icon-danger"
                        style={{width: '28px', height: '28px', borderRadius: '6px'}}
                        onClick={() => handleDeleteSubtask(st.id)}
                        title="Delete subtask"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>

          {/* Sidebar / Metadata (Right Side) */}
          <div className="metadata-sidebar">
            
            {/* Status Panel */}
            <div className="glass-card">
              <div className="meta-item">
                <span className="meta-label">Task Status</span>
                <span className={`meta-value ${todo.completed ? 'completed' : 'active'}`}>
                  {todo.completed ? <CheckCircle size={18} /> : <Clock size={18} />}
                  {todo.completed ? 'Completed' : 'Active / In Progress'}
                </span>
                
                {/* Quick Toggle Buttons */}
                <div className="status-buttons">
                  <button 
                    className={`status-btn ${!todo.completed ? 'active-status' : ''}`}
                    onClick={() => handleToggleStatus(false)}
                  >
                    Active
                  </button>
                  <button 
                    className={`status-btn ${todo.completed ? 'active-status' : ''}`}
                    onClick={() => handleToggleStatus(true)}
                  >
                    Completed
                  </button>
                </div>
              </div>
            </div>

            {/* Dates & Priority Details */}
            <div className="glass-card">
              <div className="meta-item">
                <span className="meta-label">Due Date</span>
                <span className={`meta-value ${isOverdue() ? 'overdue' : ''}`} style={{color: isOverdue() ? '#fb7185' : 'inherit'}}>
                  <Calendar size={16} />
                  {formatDate(todo.dueDate)}
                </span>
              </div>

              <div className="meta-item">
                <span className="meta-label">Priority Level</span>
                <span className="meta-value">
                  <span className={`badge badge-${todo.priority}`} style={{fontSize: '0.85rem'}}>
                    {todo.priority}
                  </span>
                </span>
              </div>

              <div className="meta-item">
                <span className="meta-label">Category Group</span>
                <span className="meta-value" style={{textTransform: 'capitalize'}}>
                  {getCategoryIcon(todo.category)}
                  {todo.category}
                </span>
              </div>

              <div className="meta-item">
                <span className="meta-label">Created At</span>
                <span className="meta-value" style={{fontSize: '0.9rem', color: 'var(--text-muted)'}}>
                  {formatDateTime(todo.createdAt)}
                </span>
              </div>

              <div className="meta-item">
                <span className="meta-label">Last Updated</span>
                <span className="meta-value" style={{fontSize: '0.9rem', color: 'var(--text-muted)'}}>
                  {formatDateTime(todo.updatedAt)}
                </span>
              </div>
            </div>

            {/* Quick Actions Panel */}
            <div className="glass-card" style={{display: 'flex', flexDirection: 'column', gap: '0.75rem'}}>
              <button className="btn btn-secondary" onClick={() => setIsEditing(true)}>
                <Edit size={16} /> Edit Task Info
              </button>
              <button className="btn btn-danger" onClick={handleDeleteTask}>
                <Trash2 size={16} /> Delete Task
              </button>
            </div>

          </div>

        </div>
      )}

      {/* Edit Details Modal */}
      {isEditing && (
        <div className="modal-overlay" onClick={() => setIsEditing(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Edit Task Details</h2>
              <button className="btn-icon" onClick={() => setIsEditing(false)}><X size={18} /></button>
            </div>

            <form onSubmit={handleSaveChanges}>
              {/* Title */}
              <div className="form-group">
                <label>Title <span style={{color: '#f87171'}}>*</span></label>
                <input 
                  type="text" 
                  required 
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                />
              </div>

              {/* Description */}
              <div className="form-group">
                <label>Description</label>
                <textarea 
                  rows="4" 
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                ></textarea>
              </div>

              <div className="form-row">
                {/* Priority */}
                <div className="form-group">
                  <label>Priority</label>
                  <select value={editPriority} onChange={(e) => setEditPriority(e.target.value)}>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>

                {/* Category */}
                <div className="form-group">
                  <label>Category</label>
                  <select value={editCategory} onChange={(e) => setEditCategory(e.target.value)}>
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
                  value={editDueDate}
                  onChange={(e) => setEditDueDate(e.target.value)}
                />
              </div>

              {/* Save & Cancel Actions */}
              <div style={{display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '1.75rem'}}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsEditing(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">
                  <Save size={16} /> Save Changes
                </button>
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
