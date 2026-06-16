import { useState, useEffect } from 'react';
import { goalApi } from '../services/api';
import type { Goal } from '../types';
import './Goals.css';

export default function Goals() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    targetDate: '',
    progress: 0,
    category: '',
  });

  useEffect(() => {
    loadGoals();
  }, []);

  const loadGoals = async () => {
    try {
      setLoading(true);
      const response = await goalApi.getAll();
      if (response.success) {
        setGoals(response.data);
      }
    } catch (error) {
      console.error('Error loading goals:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingGoal) {
        const response = await goalApi.update(editingGoal.id, formData);
        if (response.success) {
          loadGoals();
          resetForm();
        }
      } else {
        const response = await goalApi.create(formData);
        if (response.success) {
          loadGoals();
          resetForm();
        }
      }
    } catch (error) {
      console.error('Error saving goal:', error);
    }
  };

  const handleEdit = (goal: Goal) => {
    setEditingGoal(goal);
    setFormData({
      title: goal.title,
      description: goal.description || '',
      targetDate: goal.targetDate ? goal.targetDate.split('T')[0] : '',
      progress: goal.progress,
      category: goal.category || '',
    });
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Möchten Sie dieses Ziel wirklich löschen?')) return;
    try {
      const response = await goalApi.delete(id);
      if (response.success) {
        loadGoals();
      }
    } catch (error) {
      console.error('Error deleting goal:', error);
    }
  };

  const updateProgress = async (id: string, newProgress: number) => {
    try {
      const response = await goalApi.updateProgress(id, newProgress);
      if (response.success) {
        loadGoals();
      }
    } catch (error) {
      console.error('Error updating progress:', error);
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      targetDate: '',
      progress: 0,
      category: '',
    });
    setEditingGoal(null);
    setShowForm(false);
  };

  const getProgressColor = (progress: number) => {
    if (progress < 30) return '#fc8181';
    if (progress < 70) return '#f6ad55';
    return '#68d391';
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('de-CH', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  if (loading) {
    return <div className="loading">Lade Ziele...</div>;
  }

  return (
    <div className="goals-page">
      <div className="page-header">
        <h2>Ziele</h2>
        <button
          className="btn btn-primary"
          onClick={() => setShowForm(!showForm)}
        >
          {showForm ? 'Abbrechen' : '+ Neues Ziel'}
        </button>
      </div>

      {showForm && (
        <form className="goal-form" onSubmit={handleSubmit}>
          <h3>{editingGoal ? 'Ziel bearbeiten' : 'Neues Ziel erstellen'}</h3>

          <div className="form-group">
            <label htmlFor="title">Titel *</label>
            <input
              type="text"
              id="title"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              required
              placeholder="z.B. Ein Buch schreiben"
            />
          </div>

          <div className="form-group">
            <label htmlFor="description">Beschreibung</label>
            <textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={3}
              placeholder="Beschreibe dein Ziel..."
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="targetDate">Zieldatum</label>
              <input
                type="date"
                id="targetDate"
                value={formData.targetDate}
                onChange={(e) => setFormData({ ...formData, targetDate: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label htmlFor="category">Kategorie</label>
              <input
                type="text"
                id="category"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                placeholder="z.B. Beruf, Gesundheit"
              />
            </div>
          </div>

          <div className="form-actions">
            <button type="button" className="btn btn-secondary" onClick={resetForm}>
              Abbrechen
            </button>
            <button type="submit" className="btn btn-primary">
              {editingGoal ? 'Speichern' : 'Erstellen'}
            </button>
          </div>
        </form>
      )}

      {goals.length === 0 ? (
        <div className="empty-state">
          <p>Noch keine Ziele vorhanden. Setze dir dein erstes Ziel!</p>
        </div>
      ) : (
        <div className="goals-grid">
          {goals.map((goal) => (
            <div key={goal.id} className="goal-card">
              <div className="goal-header">
                <div>
                  <h3>{goal.title}</h3>
                  {goal.category && <span className="goal-category">{goal.category}</span>}
                </div>
                <div className="goal-actions">
                  <button
                    className="btn-icon"
                    onClick={() => handleEdit(goal)}
                    title="Bearbeiten"
                  >
                    ✏️
                  </button>
                  <button
                    className="btn-icon btn-danger"
                    onClick={() => handleDelete(goal.id)}
                    title="Löschen"
                  >
                    🗑️
                  </button>
                </div>
              </div>

              {goal.description && (
                <p className="goal-description">{goal.description}</p>
              )}

              <div className="goal-progress-section">
                <div className="progress-header">
                  <span>Fortschritt</span>
                  <span className="progress-percentage">{goal.progress}%</span>
                </div>
                <div className="progress-bar-container">
                  <div
                    className="progress-bar-fill"
                    style={{
                      width: `${goal.progress}%`,
                      background: getProgressColor(goal.progress),
                    }}
                  />
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={goal.progress}
                  onChange={(e) => updateProgress(goal.id, parseInt(e.target.value))}
                  className="progress-slider"
                />
              </div>

              <div className="goal-meta">
                {goal.targetDate && (
                  <span className="meta-item">
                    <strong>Zieldatum:</strong> {formatDate(goal.targetDate)}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
