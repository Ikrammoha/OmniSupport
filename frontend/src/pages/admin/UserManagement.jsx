import { useEffect, useState } from "react";
import { Plus, Search, Pencil, KeyRound, Users } from "lucide-react";

import { usersApi, getAccountError } from "../../api/users";
import "../../styles/tickets.css";

const roleLabels = {
  CUSTOMER: "Customer",
  AGENT: "Support Agent",
  TEAM_LEAD: "Team Lead",
  ADMIN: "Administrator",
};

const emptyForm = {
  username: "",
  first_name: "",
  last_name: "",
  email: "",
  role: "AGENT",
  is_active: true,
  password: "",
  confirm_password: "",
};

export default function UserManagement() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [count, setCount] = useState(0);
  const [hasNext, setHasNext] = useState(false);
  const [revision, setRevision] = useState(0);

  const [mode, setMode] = useState(null);
  const [selectedUser, setSelectedUser] = useState(null);
  const [form, setForm] = useState({ ...emptyForm });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadUsers() {
      setLoading(true);
      setError("");

      try {
        const params = {
          search,
          page,
        };

        if (role) params.role = role;
        if (status !== "") params.is_active = status;

        const data = await usersApi.list(params);

        if (!cancelled) {
          setUsers(data.results);
          setCount(data.count);
          setHasNext(Boolean(data.next));
        }
      } catch (err) {
        if (!cancelled) setError(getAccountError(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadUsers();

    return () => {
      cancelled = true;
    };
  }, [search, role, status, page, revision]);

  function updateField(name, value) {
    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  function openForm(nextMode, user = null) {
    setMode(nextMode);
    setSelectedUser(user);
    setForm({
      ...emptyForm,
      ...(user || {}),
      password: "",
      confirm_password: "",
    });
    setFormError("");
    setSuccess("");
    window.scrollTo(0, 0);
  }

  function closeForm() {
    setMode(null);
    setSelectedUser(null);
    setForm({ ...emptyForm });
    setFormError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError("");
    setSuccess("");

    if (
      mode !== "edit" &&
      form.password !== form.confirm_password
    ) {
      setFormError("Passwords do not match.");
      return;
    }

    if (
      mode === "edit" &&
      selectedUser.is_active &&
      !form.is_active &&
      !window.confirm(
        `Deactivate ${selectedUser.username}? This user will lose access.`
      )
    ) {
      return;
    }

    if (
      mode === "reset" &&
      !window.confirm(
        `Reset the password for ${selectedUser.username}?`
      )
    ) {
      return;
    }

    setSaving(true);

    try {
      if (mode === "create") {
        await usersApi.create({
          username: form.username.trim(),
          first_name: form.first_name.trim(),
          last_name: form.last_name.trim(),
          email: form.email.trim(),
          role: form.role,
          password: form.password,
          confirm_password: form.confirm_password,
        });

        setSuccess("User account created successfully.");
      }

      if (mode === "edit") {
        await usersApi.update(selectedUser.id, {
          first_name: form.first_name.trim(),
          last_name: form.last_name.trim(),
          email: form.email.trim(),
          is_active: form.is_active,
        });

        setSuccess("User account updated successfully.");
      }

      if (mode === "reset") {
        await usersApi.resetPassword(selectedUser.id, {
          password: form.password,
          confirm_password: form.confirm_password,
        });

        setSuccess("Password reset successfully.");
      }

      closeForm();
      setPage(1);
      setRevision((value) => value + 1);
    } catch (err) {
      setFormError(getAccountError(err));
    } finally {
      setSaving(false);
    }
  }

  function renderInput(
    name,
    label,
    type = "text",
    required = true
  ) {
    return (
      <div className="form-group">
        <label htmlFor={`user-${name}`}>{label}</label>

        <input
          id={`user-${name}`}
          className="form-control"
          type={type}
          value={form[name]}
          required={required}
          disabled={
            saving ||
            (name === "username" && mode === "edit")
          }
          minLength={type === "password" ? 8 : undefined}
          maxLength={
            type === "password" ? 128 :
            type === "email" ? 254 : 150
          }
          autoComplete={
            type === "password" ? "new-password" : undefined
          }
          onChange={(event) =>
            updateField(name, event.target.value)
          }
        />
      </div>
    );
  }

  return (
    <div className="ticket-page">
      <div className="page-heading">
        <div>
          <h1>User Management</h1>
          <p>
            Create and manage customer and support staff accounts.
          </p>
        </div>

        <button
          type="button"
          className="primary-button"
          disabled={saving}
          onClick={() => openForm("create")}
        >
          <Plus size={18} />
          Add User
        </button>
      </div>

      {success && (
        <div className="page-success" role="status">
          {success}
        </div>
      )}

      {mode && (
        <section className="content-card settings-form-card">
          <div className="card-heading">
            <h2>
              {mode === "create"
                ? "Create User"
                : mode === "edit"
                  ? "Edit User"
                  : "Reset Password"}
            </h2>
          </div>

          <form className="ticket-form" onSubmit={handleSubmit}>
            {formError && (
              <div className="page-error" role="alert">
                {formError}
              </div>
            )}

            {mode !== "reset" && (
              <>
                {renderInput("username", "Username")}
                {renderInput("first_name", "First Name", "text", mode === "create")}
                {renderInput("last_name", "Last Name", "text", mode === "create")}
                {renderInput("email", "Email Address", "email")}

                <div className="form-group">
                  <label htmlFor="user-role">Role</label>

                  <select
                    id="user-role"
                    className="form-control"
                    value={form.role}
                    disabled={saving || mode === "edit"}
                    onChange={(event) =>
                      updateField("role", event.target.value)
                    }
                  >
                    <option value="CUSTOMER">Customer</option>
                    <option value="AGENT">Support Agent</option>
                    <option value="TEAM_LEAD">Team Lead</option>
                  </select>
                </div>
              </>
            )}

            {mode === "edit" && (
              <div className="form-group">
                <label htmlFor="user-status">Account Status</label>

                <select
                  id="user-status"
                  className="form-control"
                  value={String(form.is_active)}
                  disabled={saving}
                  onChange={(event) =>
                    updateField(
                      "is_active",
                      event.target.value === "true"
                    )
                  }
                >
                  <option value="true">Active</option>
                  <option value="false">Inactive</option>
                </select>
              </div>
            )}

            {mode === "reset" && (
              <p>
                Resetting password for{" "}
                <strong>{selectedUser.username}</strong>
              </p>
            )}

            {mode !== "edit" && (
              <>
                {renderInput("password", "Password", "password")}
                {renderInput(
                  "confirm_password",
                  "Confirm Password",
                  "password"
                )}

                <p className="registration-hint">
                  Use at least 8 characters and avoid common passwords.
                </p>
              </>
            )}

            <div className="form-actions">
              <button
                type="button"
                className="secondary-button"
                disabled={saving}
                onClick={closeForm}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="primary-button"
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : mode === "create"
                    ? "Create User"
                    : mode === "edit"
                      ? "Save Changes"
                      : "Reset Password"}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="content-card">
        <div className="ticket-filters">
          <div className="search-field">
            <Search size={18} />

            <input
              type="search"
              aria-label="Search users"
              placeholder="Search users..."
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
          </div>

          <select
            className="form-control filter-select"
            aria-label="Filter users by role"
            value={role}
            onChange={(event) => {
              setRole(event.target.value);
              setPage(1);
            }}
          >
            <option value="">All Roles</option>
            {Object.entries(roleLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>

          <select
            className="form-control filter-select"
            aria-label="Filter users by status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
          >
            <option value="">All Statuses</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </div>

        {loading ? (
          <div className="empty-state" role="status">
            Loading users...
          </div>
        ) : error ? (
          <div className="page-error" role="alert">
            {error}
          </div>
        ) : users.length === 0 ? (
          <div className="empty-state">
            <Users size={36} />
            <p>No users found.</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table management-table users-table">
              <thead>
                <tr>
                  <th>Username</th>
                  <th>Full Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {users.map((user) => (
                  <tr key={user.id}>
                    <td data-label="Username">
                      <strong>{user.username}</strong>
                    </td>

                    <td data-label="Full Name">
                      {`${user.first_name} ${user.last_name}`.trim() || "—"}
                    </td>

                    <td data-label="Email">
                      {user.email || "—"}
                    </td>

                    <td data-label="Role">
                      {roleLabels[user.role] || user.role}
                    </td>

                    <td data-label="Status">
                      <span
                        className={`status-badge ${
                          user.is_active ? "resolved" : "closed"
                        }`}
                      >
                        {user.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>

                    <td data-label="Actions">
                      {user.role === "ADMIN" ? (
                        <span>Protected</span>
                      ) : (
                        <div className="user-actions">
                          <button
                            type="button"
                            className="secondary-button"
                            disabled={saving}
                            onClick={() => openForm("edit", user)}
                          >
                            <Pencil size={15} />
                            Edit
                          </button>

                          <button
                            type="button"
                            className="secondary-button"
                            disabled={saving}
                            onClick={() => openForm("reset", user)}
                          >
                            <KeyRound size={15} />
                            Reset
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && !error && (
          <div className="pagination">
            <span>
              {count} {count === 1 ? "user" : "users"} found
            </span>

            <div className="pagination-buttons">
              <button
                className="secondary-button"
                disabled={page === 1}
                onClick={() => setPage((value) => value - 1)}
              >
                Previous
              </button>

              <span>Page {page}</span>

              <button
                className="secondary-button"
                disabled={!hasNext}
                onClick={() => setPage((value) => value + 1)}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
