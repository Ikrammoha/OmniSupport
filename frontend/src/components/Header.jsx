import { Menu, UserCircle } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const roleLabels = {
  CUSTOMER: "Customer",
  AGENT: "Support Agent",
  TEAM_LEAD: "Team Lead",
  ADMIN: "Administrator",
};

export default function Header({ onMenuClick, isMenuOpen }) {
  const { user } = useAuth();

  const fullName =
    `${user.first_name} ${user.last_name}`.trim() ||
    user.username;

  return (
    <header className="dashboard-header">
      <div className="header-left">
        <button
          className="mobile-menu-button"
          onClick={onMenuClick}
          aria-label="Open navigation"
          aria-expanded={isMenuOpen}
        >
          <Menu size={24} />
        </button>

        <div>
          <h1>Support Workspace</h1>
          <p>Customer Service Management</p>
        </div>
      </div>

      <div className="header-user">
        <div className="user-avatar">
          <UserCircle size={28} />
        </div>

        <div className="user-information">
          <strong>{fullName}</strong>
          <span>{roleLabels[user.role] || user.role}</span>
        </div>
      </div>
    </header>
  );
}