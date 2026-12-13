import { NavLink } from "react-router-dom";
import { LogOut, X } from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { navigation } from "../utils/navigation";
import logo from "../assets/branding/omniteckno-logo.jpeg";

export default function Sidebar({ isOpen, onClose }) {
  const { user, logout } = useAuth();

  const menuItems = navigation[user.role] || [];

  return (
    <aside className={`sidebar ${isOpen ? "sidebar-open" : ""}`}>
      <div className="sidebar-brand">
        <img src={logo} alt="OmniTeckno" />

        <button
          className="sidebar-close"
          onClick={onClose}
          aria-label="Close navigation"
        >
          <X size={22} />
        </button>

        <h2>OmniSupport</h2>
      </div>

      <div className="sidebar-section-label">
        WORKSPACE
      </div>

      <nav className="sidebar-navigation" aria-label="Main navigation">
        {menuItems.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              end
              onClick={onClose}
              className={({ isActive }) =>
                `sidebar-link ${isActive ? "active" : ""}`
              }
            >
              <Icon size={20} />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <button
          className="sidebar-logout"
          onClick={logout}
        >
          <LogOut size={20} />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
}