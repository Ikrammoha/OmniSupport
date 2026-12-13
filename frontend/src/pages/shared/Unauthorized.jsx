import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { getDashboardPath } from "../../utils/roles";

export default function Unauthorized() {
  const { user } = useAuth();

  return (
    <main style={{ padding: "40px" }}>
      <h1>403 — Access Denied</h1>

      <p>
        You do not have permission to access this page.
      </p>

      <Link
        to={user ? getDashboardPath(user.role) : "/login"}
      >
        Return to your dashboard
      </Link>
    </main>
  );
}