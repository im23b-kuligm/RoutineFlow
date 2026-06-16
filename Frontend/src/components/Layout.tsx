import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import './Layout.css';

export default function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="app-layout">
      <header className="app-header">
        <div className="header-content">
          <h1 className="app-title">RoutineFlow</h1>
          <nav className="main-nav">
            <NavLink
              to="/dashboard"
              className={`nav-link ${isActive('/dashboard') ? 'active' : ''}`}
            >
              Dashboard
            </NavLink>
            <NavLink
              to="/routines"
              className={`nav-link ${isActive('/routines') ? 'active' : ''}`}
            >
              Routinen
            </NavLink>
            <NavLink
              to="/goals"
              className={`nav-link ${isActive('/goals') ? 'active' : ''}`}
            >
              Ziele
            </NavLink>
            <NavLink
              to="/todos"
              className={`nav-link ${isActive('/todos') ? 'active' : ''}`}
            >
              Todos
            </NavLink>
          </nav>
          <div className="user-section">
            {user && (
              <>
                <span className="user-name">{user.name}</span>
                <button onClick={logout} className="logout-btn">
                  Abmelden
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="app-main">
        {children}
      </main>

      <footer className="app-footer">
        <p>&copy; 2025 RoutineFlow. Alle Rechte vorbehalten.</p>
      </footer>
    </div>
  );
}
