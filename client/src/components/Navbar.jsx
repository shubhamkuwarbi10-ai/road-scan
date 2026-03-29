import { NavLink, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function Navbar() {
  const { user, logout } = useAuth();

  return (
    <header className="nav-shell">
      <nav className="navbar container">
        <Link to="/" className="brand" aria-label="Road Scan home">
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <path d="M5 17h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              <path d="M9 7l8 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              <path d="M17 15v-6h-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </span>
          <span className="brand-text">
            Road<span>Scan</span>
          </span>
        </Link>

        <div className="nav-links">
          <NavLink to="/" end className={({ isActive }) => (isActive ? "active" : "")}>Reports</NavLink>
          <NavLink to="/submit" className={({ isActive }) => (isActive ? "active" : "")}>Submit</NavLink>
        </div>

        <div className="nav-auth">
          {!user ? (
            <>
              <Link to="/login" className="btn btn-outline">Log in</Link>
              <Link to="/register" className="btn btn-primary">Sign up</Link>
            </>
          ) : (
            <>
              <span className="user-name">{user.firstName}</span>
              <button type="button" className="logout-link" onClick={logout}>Log out</button>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}

export default Navbar;
