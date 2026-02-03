import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import './Layout.css';

export default function Layout() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  async function handleSignOut() {
    await signOut();
    navigate('/login');
  }

  return (
    <div className="layout">
      <header className="layout-header">
        <Link to="/" className="layout-brand">
          AMOS
        </Link>
        <nav className="layout-nav">
          <NavLink to="/" end>
            Dashboard
          </NavLink>
          <NavLink to="/aircraft">Aircraft</NavLink>
          <NavLink to="/tasks">Tasks</NavLink>
          <NavLink to="/compliance">Compliance</NavLink>
          <NavLink to="/settings">Settings</NavLink>
        </nav>
        <div className="layout-user">
          <span className="layout-email">{user?.email}</span>
          <button type="button" onClick={handleSignOut} className="layout-signout">
            Sign out
          </button>
        </div>
      </header>
      <main className="layout-main">
        <Outlet />
      </main>
    </div>
  );
}
