import { useState, useEffect } from 'react';
import { routineApi } from '../services/api';
import type { Routine } from '../types';
import './Routines.css';

export default function Routines() {
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingRoutine, setEditingRoutine] = useState<Routine | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    frequency: 'daily' as Routine['frequency'],
    time: '',
  });

  useEffect(() => {
    loadRoutines();
  }, []);

  const loadRoutines = async () => {
    try {
      setLoading(true);
      const response = await routineApi.getAll();
      if (response.success) {
        setRoutines(response.data);
      }
    } catch (error) {
      console.error('Error loading routines:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingRoutine) {
        const response = await routineApi.update(editingRoutine.id, formData);
        if (response.success) {
          loadRoutines();
          resetForm();
        }
      } else {
        const response = await routineApi.create(formData);
        if (response.success) {
          loadRoutines();
          resetForm();
        }
      }
    } catch (error) {
      console.error('Error saving routine:', error);
    }
  };

  const handleEdit = (routine: Routine) => {
    setEditingRoutine(routine);
    setFormData({
      title: routine.title,
      description: routine.description || '',
      frequency: routine.frequency,
      time: routine.time || '',
    });
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Möchten Sie diese Routine wirklich löschen?')) return;
    try {
      const response = await routineApi.delete(id);
      if (response.success) {
        loadRoutines();
      }
    } catch (error) {
      console.error('Error deleting routine:', error);
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      frequency: 'daily',
      time: '',
    });
    setEditingRoutine(null);
    setShowForm(false);
  };

  const getFrequencyLabel = (freq: string) => {
    switch (freq) {
      case 'daily':
        return 'Täglich';
      case 'weekly':
        return 'Wöchentlich';
      case 'custom':
        return 'Benutzerdefiniert';
      default:
        return freq;
    }
  };

  if (loading) {
    return <div className="loading">Lade Routinen...</div>;
  }

  return (
    <div className="routines-page">
      <div className="page-header">
        <h2>Routinen</h2>
        <button
          className="btn btn-primary"
          onClick={() => setShowForm(!showForm)}
        >
          {showForm ? 'Abbrechen' : '+ Neue Routine'}
        </button>
      </div>

      {showForm && (
        <form className="routine-form" onSubmit={handleSubmit}>
          <h3>{editingRoutine ? 'Routine bearbeiten' : 'Neue Routine erstellen'}</h3>

          <div className="form-group">
            <label htmlFor="title">Titel *</label>
            <input
              type="text"
              id="title"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              required
              placeholder="z.B. Morgendliche Routine"
            />
          </div>

          <div className="form-group">
            <label htmlFor="description">Beschreibung</label>
            <textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={3}
              placeholder="Beschreibe die Routine..."
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="frequency">Häufigkeit</label>
              <select
                id="frequency"
                value={formData.frequency}
                onChange={(e) =>
                  setFormData({ ...formData, frequency: e.target.value as Routine['frequency'] })
                }
              >
                <option value="daily">Täglich</option>
                <option value="weekly">Wöchentlich</option>
                <option value="custom">Benutzerdefiniert</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="time">Uhrzeit</label>
              <input
                type="time"
                id="time"
                value={formData.time}
                onChange={(e) => setFormData({ ...formData, time: e.target.value })}
              />
            </div>
          </div>

          <div className="form-actions">
            <button type="button" className="btn btn-secondary" onClick={resetForm}>
              Abbrechen
            </button>
            <button type="submit" className="btn btn-primary">
              {editingRoutine ? 'Speichern' : 'Erstellen'}
            </button>
          </div>
        </form>
      )}

      {routines.length === 0 ? (
        <div className="empty-state">
          <p>Noch keine Routinen vorhanden. Erstelle deine erste Routine!</p>
        </div>
      ) : (
        <div className="routines-grid">
          {routines.map((routine) => (
            <div key={routine.id} className="routine-card">
              <div className="routine-header">
                <h3>{routine.title}</h3>
                <div className="routine-actions">
                  <button
                    className="btn-icon"
                    onClick={() => handleEdit(routine)}
                    title="Bearbeiten"
                  >
                    ✏️
                  </button>
                  <button
                    className="btn-icon btn-danger"
                    onClick={() => handleDelete(routine.id)}
                    title="Löschen"
                  >
                    🗑️
                  </button>
                </div>
              </div>

              {routine.description && (
                <p className="routine-description">{routine.description}</p>
              )}

              <div className="routine-meta">
                <span className="meta-item">
                  <strong>Häufigkeit:</strong> {getFrequencyLabel(routine.frequency)}
                </span>
                {routine.time && (
                  <span className="meta-item">
                    <strong>Uhrzeit:</strong> {routine.time}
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
