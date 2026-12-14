import { Link } from "react-router-dom";
import { ShieldAlert, ArrowLeft } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { getDashboardPath } from "../../utils/roles";
import logo from "../../assets/branding/omniteckno-logo.jpeg";
import "../../styles/unauthorized.css";

export default function Unauthorized() {
  const { user, loading } = useAuth();

  const dashboard = user
    ? getDashboardPath(user.role)
    : "/login";

  const destination =
    dashboard === "/unauthorized" ? "/login" : dashboard;

  return (
    <main className="access-denied-page">
      <section className="access-denied-card">
        <div className="access-denied-brand">
          <img src={logo} alt="OmniTeckno" />
          <h2>OmniSupport</h2>
        </div>

        <div className="access-denied-content">
          <div className="access-denied-icon">
            <ShieldAlert size={44} aria-hidden="true" />
          </div>

          <span className="access-denied-code">403</span>

          <h1>Access Denied</h1>

          <p>
            You do not have permission to access this page.
            Please contact your administrator if you believe
            you should have access.
          </p>

          {loading ? (
            <p role="status">Checking your session...</p>
          ) : (
            <Link
              to={destination}
              className="access-denied-button"
            >
              <ArrowLeft size={18} />
              {destination === "/login"
                ? "Return to Login"
                : "Return to Dashboard"}
            </Link>
          )}
        </div>

        <footer className="access-denied-footer">
          OmniSupport · Customer Service Management
        </footer>
      </section>
    </main>
  );
}