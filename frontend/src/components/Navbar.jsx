import { Link, NavLink, useNavigate } from "react-router-dom";
import useAuth from "../hooks/useAuth";

function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login");
  }

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="navbar-brand">
          <div className="navbar-logo">B</div>
          <div className="navbar-brand-text">
            <span className="navbar-title">Blog Medium</span>
            <span className="navbar-subtitle">
              Stories, ideas, and perspectives
            </span>
          </div>
        </Link>
        <nav className="navbar-links">
          <NavLink
            to="/"
            className={({ isActive }) =>
              isActive ? "nav-link nav-link-active" : "nav-link"
            }
          >
            Home
          </NavLink>
          {user && (
            <>
              <NavLink
                to="/editor/new"
                className={({ isActive }) =>
                  isActive ? "nav-link nav-link-active" : "nav-link"
                }
              >
                Write
              </NavLink>
              <NavLink
                to="/bookmarks"
                className={({ isActive }) =>
                  isActive ? "nav-link nav-link-active" : "nav-link"
                }
              >
                Bookmarks
              </NavLink>
            </>
          )}
        </nav>
        <div className="navbar-actions">
          {user ? (
            <>
              <button
                type="button"
                onClick={() => navigate(`/profile/${user.id}`)}
              >
                {user.displayName || user.email}
              </button>
              <button type="button" onClick={handleLogout} className="secondary">
                Log out
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => navigate("/login")}
                className="secondary"
              >
                Log in
              </button>
              <button
                type="button"
                onClick={() => navigate("/register")}
              >
                Sign up
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export default Navbar;
