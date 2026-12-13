import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getDashboardPath } from "../utils/roles";

export default function PublicRoute() {
  const { user, loading, isAuthenticated } = useAuth();

  if (loading) {
    return <p role="status">Loading your session...</p>;
  }

  if (isAuthenticated) {
    return (
      <Navigate
        to={getDashboardPath(user.role)}
        replace
      />
    );
  }

  return <Outlet />;
}