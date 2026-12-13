import { useAuth } from "../../context/AuthContext";

export default function DashboardPlaceholder() {
  const { user, logout } = useAuth();

  return (
    <main style={{ padding: "40px" }}>
      <h1>OmniSupport Dashboard</h1>

      <p>Welcome, {user.username}</p>
      <p>Role: {user.role}</p>

      <button onClick={logout}>
        Logout
      </button>
    </main>
  );
}