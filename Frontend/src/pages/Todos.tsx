import { useState, useEffect } from 'react';
import { todoApi } from '../services/api';
import type { Todo } from '../types';
import './Todos.css';

export default function Todos() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [filteredTodos, setFilteredTodos] = useState<Todo[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingTodo, setEditingTodo] = useState<Todo | null>(null);
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    dueDate: '',
    priority: 'medium' as Todo['priority'],
    category: '',
  });

  useEffect(() => {
    loadTodos();
  }, []);

  useEffect(() => {
    filterTodos();
  }, [todos, filter]);

  const loadTodos = async () => {
    try {
      setLoading(true);
      const response = await todoApi.getAll();
      if (response.success) {
        setTodos(response.data);
      }
    } catch (error) {
      console.error('Error loading todos:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterTodos = () => {
    let filtered = [...todos];
    if (filter === 'active') {
      filtered = filtered.filter((t) => !t.completed);
    } else if (filter === 'completed') {
      filtered = filtered.filter((t) => t.completed);
    }
    setFilteredTodos(filtered);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingTodo) {
        const response = await todoApi.update(editingTodo.id, formData);
        if (response.success) {
          loadTodos();
          resetForm();
        }
      } else {
        const response = await todoApi.create({
          ...formData,
          completed: false,
        });
        if (response.success) {
          loadTodos();
          resetForm();
        }
      }
    } catch (error) {
      console.error('Error saving todo:', error);
    }
  };

  const handleEdit = (todo: Todo) => {
    setEditingTodo(todo);
    setFormData({
      title: todo.title,
      description: todo.description || '',
      dueDate: todo.dueDate ? todo.dueDate.split('T')[0] : '',
      priority: todo.priority,
      category: todo.category || '',
    });
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Möchten Sie diese Aufgabe wirklich löschen?')) return;
    try {
      const response = await todoApi.delete(id);
      if (response.success) {
        loadTodos();
      }
    } catch (error) {
      console.error('Error deleting todo:', error);
    }
  };

  const toggleComplete = async (id: string, currentStatus: boolean) => {
    try {
      const response = await todoApi.toggleComplete(id);
      if (response.success) {
        loadTodos();
      }
    } catch (error) {
      console.error('Error toggling todo:', error);
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      dueDate: '',
      priority: 'medium',
      category: '',
    });
    setEditingTodo(null);
    setShowForm(false);
  };

  const getPriorityLabel = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'Hoch';
      case 'medium':
        return 'Mittel';
      case 'low':
        return 'Niedrig';
      default:
        return priority;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('de-CH', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const isOverdue = (dueDate: string) => {
    return new Date(dueDate) < new Date();
  };

  if (loading) {
    return <div className="loading">Lade Todos...</div>;
  }

  return (
    <div className="todos-page">
      <div className="page-header">
        <h2>To-Do's</h2>
        <button
          className="btn btn-primary"
          onClick={() => setShowForm(!showForm)}
        >
          {showForm ? 'Abbrechen' : '+ Neue Aufgabe'}
        </button>
      </div>

      <div className="filter-bar">
        <button
          className={`filter-btn ${filter === 'all' ? 'active' : ''}`}
          onClick={() => setFilter('all')}
        >
          Alle ({todos.length})
        </button>
        <button
          className={`filter-btn ${filter === 'active' ? 'active' : ''}`}
          onClick={() => setFilter('active')}
        >
          Offen ({todos.filter((t) => !t.completed).length})
        </button>
        <button
          className={`filter-btn ${filter === 'completed' ? 'active' : ''}`}
          onClick={() => setFilter('completed')}
        >
          Erledigt ({todos.filter((t) => t.completed).length})
        </button>
      </div>

      {showForm && (
        <form className="todo-form" onSubmit={handleSubmit}>
          <h3>{editingTodo ? 'Aufgabe bearbeiten' : 'Neue Aufgabe erstellen'}</h3>

          <div className="form-group">
            <label htmlFor="title">Titel *</label>
            <input
              type="text"
              id="title"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              required
              placeholder="z.B. E-Mails beantworten"
            />
          </div>

          <div className="form-group">
            <label htmlFor="description">Beschreibung</label>
            <textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={3}
              placeholder="Beschreibe die Aufgabe..."
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="dueDate">Fälligkeitsdatum</label>
              <input
                type="date"
                id="dueDate"
                value={formData.dueDate}
                onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label htmlFor="priority">Priorität</label>
              <select
                id="priority"
                value={formData.priority}
                onChange={(e) =>
                  setFormData({ ...formData, priority: e.target.value as Todo['priority'] })
                }
              >
                <option value="low">Niedrig</option>
                <option value="medium">Mittel</option>
                <option value="high">Hoch</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="category">Kategorie</label>
            <input
              type="text"
              id="category"
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              placeholder="z.B. Arbeit, Privat"
            />
          </div>

          <div className="form-actions">
            <button type="button" className="btn btn-secondary" onClick={resetForm}>
              Abbrechen
            </button>
            <button type="submit" className="btn btn-primary">
              {editingTodo ? 'Speichern' : 'Erstellen'}
            </button>
          </div>
        </form>
      )}

      {filteredTodos.length === 0 ? (
        <div className="empty-state">
          <p>
            {filter === 'completed'
              ? 'Noch keine erledigten Aufgaben.'
              : filter === 'active'
                ? 'Alle Aufgaben erledigt! 🎉'
                : 'Noch keine Aufgaben vorhanden. Erstelle deine erste Aufgabe!'}
          </p>
        </div>
      ) : (
        <div className="todos-list">
          {filteredTodos.map((todo) => (
            <div
              key={todo.id}
              className={`todo-item ${todo.completed ? 'completed' : ''} ${
                todo.dueDate && isOverdue(todo.dueDate) && !todo.completed ? 'overdue' : ''
              }`}
            >
              <input
                type="checkbox"
                checked={todo.completed}
                onChange={() => toggleComplete(todo.id, todo.completed)}
                className="todo-checkbox"
              />

              <div className="todo-content">
                <h4 className="todo-title">{todo.title}</h4>
                {todo.description && <p className="todo-description">{todo.description}</p>}

                <div className="todo-meta">
                  {todo.dueDate && (
                    <span className={`meta-item ${isOverdue(todo.dueDate) && !todo.completed ? 'overdue' : ''}`}>
                      📅 {formatDate(todo.dueDate)}
                    </span>
                  )}
                  <span className={`priority-badge priority-${todo.priority}`}>
                    {getPriorityLabel(todo.priority)}
                  </span>
                  {todo.category && <span className="meta-item">📁 {todo.category}</span>}
                </div>
              </div>

              <div className="todo-actions">
                <button
                  className="btn-icon"
                  onClick={() => handleEdit(todo)}
                  title="Bearbeiten"
                >
                  ✏️
                </button>
                <button
                  className="btn-icon btn-danger"
                  onClick={() => handleDelete(todo.id)}
                  title="Löschen"
                >
                  🗑️
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
