import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Home,
  Search,
  Trophy,
  Gamepad2,
  Bot,
  User,
  LogOut,
  Menu,
  X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { to: '/home', label: 'Home', icon: Home },
  { to: '/waste-guide', label: 'Waste Guide', icon: Search },
  { to: '/challenges', label: 'Challenges', icon: Trophy },
  { to: '/ecosort', label: 'EcoSort', icon: Gamepad2 },
  { to: '/ecoai', label: 'EcoAI', icon: Bot },
  { to: '/profile', label: 'Profile', icon: User }
];

export default function Navbar() {
  const { user, displayName, signOut } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    try {
      setLoggingOut(true);
      await signOut();
      navigate('/login');
    } catch (err) {
      console.error('Logout failed:', err.message);
    } finally {
      setLoggingOut(false);
      setMenuOpen(false);
    }
  };

  if (!user) return null;

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <NavLink to="/home" className="brand-logo" onClick={() => setMenuOpen(false)}>
          <span>EcoWise</span>
          <span aria-hidden="true">🌱</span>
        </NavLink>

        <nav className="nav-links" aria-label="Main navigation">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              <Icon size={16} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="nav-actions">
          <span className="nav-user-pill" title={displayName}>
            {displayName}
          </span>
          <button
            type="button"
            className="btn-logout"
            onClick={handleLogout}
            disabled={loggingOut}
          >
            <LogOut size={15} />
            <span>{loggingOut ? 'Signing out...' : 'Logout'}</span>
          </button>
        </div>

        <button
          type="button"
          className="mobile-menu-btn"
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      <div className={`mobile-drawer ${menuOpen ? 'open' : ''}`}>
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            onClick={() => setMenuOpen(false)}
          >
            <Icon size={17} />
            <span>{label}</span>
          </NavLink>
        ))}
        <button
          type="button"
          className="btn-logout"
          style={{ marginTop: '0.4rem', justifyContent: 'center' }}
          onClick={handleLogout}
          disabled={loggingOut}
        >
          <LogOut size={16} />
          <span>{loggingOut ? 'Signing out...' : `Logout (${displayName})`}</span>
        </button>
      </div>
    </header>
  );
}
