import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { routineApi, goalApi, todoApi } from '../services/api';
import type { Routine, Goal, Todo } from '../types';
import './Dashboard.css';

export default function Dashboard() {
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [todos, setTodos] = useState<Todo[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const [routinesData, goalsData, todosData] = await Promise.all([
        routineApi.getAll(),
        goalApi.getAll(),
        todoApi.getAll(),
      ]);

      if (routinesData.success) setRoutines(routinesData.data);
      if (goalsData.success) setGoals(goalsData.data);
      if (todosData.success) setTodos(todosData.data);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getUpcomingItems = () => {
    type UpcomingItem = {
      type: 'todo' | 'routine';
      title: string;
      id: string;
      dueDate?: string;
      priority?: string;
      time?: string;
    };
    const upcoming: UpcomingItem[] = [];

    // Add incomplete todos
    todos
      .filter((todo) => !todo.completed)
      .slice(0, 3)
      .forEach((todo) => {
        upcoming.push({
          type: 'todo' as const,
          title: todo.title,
          dueDate: todo.dueDate,
          priority: todo.priority,
          id: todo.id,
        });
      });

    // Add routines (show next occurrence)
    routines.slice(0, 2).forEach((routine) => {
      upcoming.push({
        type: 'routine' as const,
        title: routine.title,
        time: routine.time,
        id: routine.id,
      });
    });

    return upcoming.sort((a, b) => {
      if (a.dueDate && b.dueDate) {
        return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
      }
      return 0;
    });
  };

  if (loading) {
    return <div className="loading">Lade Dashboard...</div>;
  }

  const upcomingItems = getUpcomingItems();
  const incompleteTodosCount = todos.filter((t) => !t.completed).length;
  const activeGoalsCount = goals.filter((g) => g.progress < 100).length;

  return (
    <div className="dashboard">
      <h2>Willkommen zurück!</h2>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-number">{routines.length}</div>
          <div className="stat-label">Routinen</div>
          <Link to="/routines" className="stat-link">
            Alle anzeigen
          </Link>
        </div>
        <div className="stat-card">
          <div className="stat-number">{activeGoalsCount}</div>
          <div className="stat-label">Aktive Ziele</div>
          <Link to="/goals" className="stat-link">
            Alle anzeigen
          </Link>
        </div>
        <div className="stat-card">
          <div className="stat-number">{incompleteTodosCount}</div>
          <div className="stat-label">Offene Todos</div>
          <Link to="/todos" className="stat-link">
            Alle anzeigen
          </Link>
        </div>
      </div>

      <div className="dashboard-grid">
        <section className="dashboard-section">
          <div className="section-header">
            <h3>Als nächstes anstehend</h3>
            <Link to="/todos" className="view-all-link">
              Alle anzeigen
            </Link>
          </div>
          {upcomingItems.length === 0 ? (
            <div className="empty-state">
              <p>Keine anstehenden Aufgaben 🎉</p>
            </div>
          ) : (
            <ul className="upcoming-list">
              {upcomingItems.map((item) => (
                <li key={`${item.type}-${item.id}`} className="upcoming-item">
                  <div className="item-type-badge">{item.type === 'todo' ? '📝' : '🔄'}</div>
                  <div className="item-content">
                    <span className="item-title">{item.title}</span>
                    {item.dueDate && (
                      <span className="item-date">
                        {new Date(item.dueDate).toLocaleDateString('de-CH')}
                      </span>
                    )}
                    {item.time && <span className="item-time">⏰ {item.time}</span>}
                    {item.priority && (
                      <span className={`priority-badge priority-${item.priority}`}>
                        {item.priority === 'high'
                          ? 'Hoch'
                          : item.priority === 'medium'
                            ? 'Mittel'
                            : 'Niedrig'}
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="dashboard-section">
          <div className="section-header">
            <h3>Aktive Ziele</h3>
            <Link to="/goals" className="view-all-link">
              Alle anzeigen
            </Link>
          </div>
          {goals.filter((g) => g.progress < 100).length === 0 ? (
            <div className="empty-state">
              <p>Keine aktiven Ziele</p>
            </div>
          ) : (
            <ul className="goals-list">
              {goals
                .filter((g) => g.progress < 100)
                .slice(0, 3)
                .map((goal) => (
                  <li key={goal.id} className="goal-item">
                    <div className="goal-info">
                      <span className="goal-title">{goal.title}</span>
                      <span className="goal-progress">{goal.progress}%</span>
                    </div>
                    <div className="progress-bar">
                      <div
                        className="progress-fill"
                        style={{ width: `${goal.progress}%` }}
                      />
                    </div>
                  </li>
                ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
