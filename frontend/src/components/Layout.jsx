import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Layout() {
  const { user, logout } = useAuth();

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">CF</span>
          <div>
            <strong>CareerFlow</strong>
            <p>Job hunt, organized</p>
          </div>
        </div>
        <nav>
          <NavLink to="/" end>
            Dashboard
          </NavLink>
          <NavLink to="/applications">Applications</NavLink>
          <NavLink to="/applications/new">Add application</NavLink>
          <NavLink to="/interviews">Interviews</NavLink>
          <NavLink to="/interviews/new">Schedule interview</NavLink>
        </nav>
        <div className="sidebar-footer">
          <p className="user-name">{user?.name}</p>
          <p className="muted">{user?.email}</p>
          <button type="button" className="linkish" onClick={logout}>
            Sign out
          </button>
        </div>
      </aside>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
