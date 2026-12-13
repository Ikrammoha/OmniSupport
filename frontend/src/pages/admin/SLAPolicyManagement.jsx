import { useEffect, useState } from "react";
import {
  Clock,
  Pencil,
  Save,
  X,
  Plus,
} from "lucide-react";

import { settingsApi } from "../../api/settings";
import "../../styles/tickets.css";

const emptyForm = {
  priority: "",
  response_time_minutes: "",
  resolution_time_minutes: "",
  is_active: true,
};

export default function SLAPolicyManagement() {
  const [policies, setPolicies] = useState([]);
  const [priorities, setPriorities] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadData() {
    setLoading(true);

    try {
      const [policyData, priorityData] = await Promise.all([
        settingsApi.slaPolicies(),
        settingsApi.priorities(),
      ]);

      setPolicies(policyData.results);
      setPriorities(priorityData.results);
    } catch {
      setError("Unable to load SLA policies.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const availablePriorities = priorities.filter(
    (priority) =>
      !policies.some(
        (policy) => policy.priority === priority.id
      )
  );

  function openCreateForm() {
    setEditingId(null);
    setForm({ ...emptyForm });
    setError("");
    setSuccess("");
    setShowForm(true);
    window.scrollTo(0, 0);
  }

  function openEditForm(policy) {
    setEditingId(policy.id);

    setForm({
      priority: policy.priority,
      response_time_minutes:
        policy.response_time_minutes,
      resolution_time_minutes:
        policy.resolution_time_minutes,
      is_active: policy.is_active,
    });

    setError("");
    setSuccess("");
    setShowForm(true);
    window.scrollTo(0, 0);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm({ ...emptyForm });
    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setSuccess("");

    const responseTime = Number(
      form.response_time_minutes
    );

    const resolutionTime = Number(
      form.resolution_time_minutes
    );

    if (!form.priority) {
      setError("Please select a priority.");
      return;
    }

    if (
      !Number.isInteger(responseTime) ||
      !Number.isInteger(resolutionTime) ||
      responseTime <= 0 ||
      resolutionTime <= 0
    ) {
      setError("Both deadlines must be positive whole numbers.");
      return;
    }

    if (resolutionTime < responseTime) {
      setError(
        "Resolution time cannot be shorter than response time."
      );
      return;
    }

    if (
      !form.is_active &&
      !window.confirm(
        "Deactivate this SLA policy? New tickets cannot be classified with this priority until its policy is active."
      )
    ) {
      return;
    }

    setSaving(true);

    const data = {
      priority: Number(form.priority),
      response_time_minutes: responseTime,
      resolution_time_minutes: resolutionTime,
      is_active: form.is_active,
    };

    try {
      if (editingId) {
        await settingsApi.updateSLAPolicy(
          editingId,
          data
        );
      } else {
        await settingsApi.createSLAPolicy(data);
      }

      setSuccess(
        editingId
          ? "SLA policy updated successfully."
          : "SLA policy created successfully."
      );

      closeForm();
      await loadData();
    } catch (err) {
      const details = err.response?.data;

      setError(
        typeof details?.detail === "string"
          ? details.detail
          : details && typeof details === "object"
            ? Object.entries(details)
                .map(([field, message]) =>
                  `${field.replaceAll("_", " ")}: ${
                    Array.isArray(message)
                      ? message.join(" ")
                      : message
                  }`
                )
                .join(" ")
            : "Unable to save SLA policy."
      );
    } finally {
      setSaving(false);
    }
  }

  function formatDuration(minutes) {
    if (minutes < 60) {
      return `${minutes} min`;
    }

    const hours = Math.floor(minutes / 60);
    const remaining = minutes % 60;

    return remaining
      ? `${hours} hrs ${remaining} min`
      : `${hours} hrs`;
  }

  return (
    <div className="ticket-page">
      <div className="page-heading">
        <div>
          <h1>SLA Policy Management</h1>
          <p>
            Configure response and resolution deadlines
            for support ticket priorities.
          </p>
        </div>

        {!loading &&
          !showForm &&
          availablePriorities.length > 0 && (
            <button
              className="primary-button"
              onClick={openCreateForm}
            >
              <Plus size={18} />
              Add SLA Policy
            </button>
          )}
      </div>

      {success && (
        <div className="page-success" role="status">
          {success}
        </div>
      )}

      {error && (
        <div className="page-error" role="alert">
          {error}
        </div>
      )}

      {showForm && (
        <div
          className="content-card ticket-form-card"
          style={{ marginBottom: "24px" }}
        >
          <div className="card-heading">
            <h2>
              {editingId
                ? "Edit SLA Policy"
                : "Create SLA Policy"}
            </h2>

            <button
              className="secondary-button"
              onClick={closeForm}
              disabled={saving}
              aria-label="Close form"
            >
              <X size={18} />
            </button>
          </div>

          <form
            className="ticket-form"
            onSubmit={handleSubmit}
          >
            <div className="form-group">
              <label htmlFor="sla-priority">
                Priority Level
              </label>

              <select
                id="sla-priority"
                className="form-control"
                value={form.priority}
                disabled={Boolean(editingId) || saving}
                required
                onChange={(e) =>
                  setForm({
                    ...form,
                    priority: e.target.value,
                  })
                }
              >
                <option value="">
                  Select priority
                </option>

                {(editingId
                  ? priorities
                  : availablePriorities
                ).map((priority) => (
                  <option
                    key={priority.id}
                    value={priority.id}
                  >
                    {priority.display_name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="response-time">
                Response Time (minutes)
              </label>

              <input
                id="response-time"
                type="number"
                min="1"
                step="1"
                required
                className="form-control"
                value={form.response_time_minutes}
                disabled={saving}
                onChange={(e) =>
                  setForm({
                    ...form,
                    response_time_minutes:
                      e.target.value,
                  })
                }
              />
            </div>

            <div className="form-group">
              <label htmlFor="resolution-time">
                Resolution Time (minutes)
              </label>

              <input
                id="resolution-time"
                type="number"
                min="1"
                step="1"
                required
                className="form-control"
                value={form.resolution_time_minutes}
                disabled={saving}
                onChange={(e) =>
                  setForm({
                    ...form,
                    resolution_time_minutes:
                      e.target.value,
                  })
                }
              />
            </div>

            <div className="form-group">
              <label>
                <input
                  type="checkbox"
                  checked={form.is_active}
                  disabled={saving}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      is_active: e.target.checked,
                    })
                  }
                />{" "}
                Active policy
              </label>
            </div>

            <div className="form-notice">
              Policy changes apply when new tickets
              are classified. Existing ticket deadlines
              remain unchanged.
            </div>

            <div className="form-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={closeForm}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="primary-button"
                disabled={saving}
              >
                <Save size={18} />
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="content-card">
        <div className="card-heading">
          <h2>Service Level Agreement Policies</h2>
        </div>

        {loading ? (
          <div className="empty-state" role="status">
            Loading SLA policies...
          </div>
        ) : policies.length === 0 ? (
          <div className="empty-state">
            <Clock size={36} />
            <h3>No SLA policies found</h3>
            <p>Configure a policy to begin tracking deadlines.</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Priority</th>
                  <th>Response Time</th>
                  <th>Resolution Time</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {policies.map((policy) => (
                  <tr key={policy.id}>
                    <td>
                      <strong>
                        {policy.priority_name}
                      </strong>
                    </td>

                    <td>
                      {formatDuration(
                        policy.response_time_minutes
                      )}
                      <br />
                      <small>
                        {policy.response_time_minutes} min
                      </small>
                    </td>

                    <td>
                      {formatDuration(
                        policy.resolution_time_minutes
                      )}
                      <br />
                      <small>
                        {policy.resolution_time_minutes} min
                      </small>
                    </td>

                    <td>
                      <span
                        className={`status-badge ${
                          policy.is_active
                            ? "resolved"
                            : "closed"
                        }`}
                      >
                        {policy.is_active
                          ? "Active"
                          : "Inactive"}
                      </span>
                    </td>

                    <td>
                      <button
                        className="secondary-button"
                        onClick={() =>
                          openEditForm(policy)
                        }
                        disabled={saving}
                      >
                        <Pencil size={16} />
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}