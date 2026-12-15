import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, LoaderCircle } from "lucide-react";

import { usersApi, getAccountError } from "../../api/users";
import logo from "../../assets/branding/omniteckno-logo.jpeg";
import "../../styles/login.css";

const fields = [
  { name: "first_name", label: "First Name", type: "text", autoComplete: "given-name" },
  { name: "last_name", label: "Last Name", type: "text", autoComplete: "family-name" },
  { name: "username", label: "Username", type: "text", autoComplete: "username" },
  { name: "email", label: "Email Address", type: "email", autoComplete: "email" },
  { name: "password", label: "Password", type: "password", autoComplete: "new-password" },
  { name: "confirm_password", label: "Confirm Password", type: "password", autoComplete: "new-password" },
];

export default function Register() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    username: "",
    email: "",
    password: "",
    confirm_password: "",
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (form.password !== form.confirm_password) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);

    try {
      await usersApi.register({
        ...form,
        username: form.username.trim(),
        email: form.email.trim(),
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
      });

      navigate("/login", {
        replace: true,
        state: {
          registrationSuccess:
            "Account created successfully. You can now sign in.",
        },
      });
    } catch (err) {
      setError(getAccountError(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="login-page registration-page">
      <section className="login-brand">
        <img src={logo} alt="OmniTeckno" />

        <h1>OmniSupport</h1>

        <p>
          Customer Support Ticketing and
          SLA Management System
        </p>
      </section>

      <section className="login-content">
        <div className="login-card registration-card">
          <span className="login-label">
            CUSTOMER SUPPORT PLATFORM
          </span>

          <h2>Create your account</h2>

          <p className="login-description">
            Register to submit and track your support requests.
          </p>

          {error && (
            <div className="login-error" role="alert">
              <AlertCircle size={18} />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="registration-fields">
              {fields.map((field) => (
                <div className="form-group" key={field.name}>
                  <label htmlFor={field.name}>
                    {field.label}
                  </label>

                  <div className="input-wrapper">
                    <input
                      id={field.name}
                      type={field.type}
                      autoComplete={field.autoComplete}
                      value={form[field.name]}
                      required
                      disabled={submitting}
                      minLength={
                        field.type === "password" ? 8 : undefined
                      }
                      maxLength={
                        field.type === "password" ? 128 :
                        field.type === "email" ? 254 : 150
                      }
                      onChange={(event) =>
                        setForm({
                          ...form,
                          [field.name]: event.target.value,
                        })
                      }
                    />
                  </div>
                </div>
              ))}
            </div>

            <p className="registration-hint">
              Use at least 8 characters and avoid common passwords.
            </p>

            <button
              type="submit"
              className="login-button"
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <LoaderCircle size={18} className="spinner" />
                  Creating account...
                </>
              ) : (
                "Create Account"
              )}
            </button>
          </form>

          <p className="auth-switch">
            Already have an account?{" "}
            <Link to="/login">Sign in</Link>
          </p>

          <footer className="login-footer">
            OmniSupport | Powered by OmniTeckno
          </footer>
        </div>
      </section>
    </main>
  );
}
