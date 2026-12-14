import { useEffect, useState } from "react";
import { Flag, Pencil, Save, X } from "lucide-react";
import { settingsApi } from "../../api/settings";
import "../../styles/tickets.css";

export default function PriorityManagement() {
  const [priorities, setPriorities] = useState([]);
  const [editing, setEditing] = useState(null);
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    async function loadPriorities() {
      try {
        const data = await settingsApi.priorities();
        setPriorities(data.results);
      } catch {
        setError("Unable to load priorities.");
      } finally {
        setLoading(false);
      }
    }

    loadPriorities();
  }, []);

  function handleEdit(priority) {
    setEditing(priority);
    setDescription(priority.description || "");
    setError("");
    setSuccess("");
  }

  function handleCancel() {
    setEditing(null);
    setDescription("");
    setError("");
  }

  async function handleSave(event) {
    event.preventDefault();

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const updated = await settingsApi.updatePriority(
        editing.id,
        {
          description: description.trim(),
        }
      );

      setPriorities((previous) =>
        previous.map((priority) =>
          priority.id === updated.id
            ? updated
            : priority
        )
      );

      setEditing(null);
      setDescription("");
      setSuccess("Priority updated successfully.");
    } catch (error) {
      setError(
        error.response?.data?.description?.[0] ||
          error.response?.data?.detail ||
          "Unable to update priority."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="ticket-page">
      <div className="page-heading">
        <div>
          <h1>Priority Management</h1>
          <p>
            Manage support ticket priority levels
            and their descriptions.
          </p>
        </div>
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

      {editing && (
        <div className="content-card ticket-form-card">
          <div className="card-heading">
            <h2>Edit Priority</h2>

            <button
              type="button"
              className="secondary-button"
              onClick={handleCancel}
              disabled={saving}
              aria-label="Cancel editing"
            >
              <X size={18} />
            </button>
          </div>

          <form
            className="ticket-form"
            onSubmit={handleSave}
          >
            <div className="form-group">
              <label htmlFor="priority-name">
                Priority Level
              </label>

              <input
                id="priority-name"
                className="form-control"
                value={editing.display_name || editing.name}
                readOnly
              />
            </div>

            <div className="form-group">
              <label htmlFor="priority-description">
                Description
              </label>

              <textarea
                id="priority-description"
                className="form-control"
                value={description}
                onChange={(event) =>
                  setDescription(event.target.value)
                }
                rows={4}
                disabled={saving}
              />
            </div>

            <div className="form-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={handleCancel}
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

      <div
        className="content-card"
        style={{ marginTop: editing ? 24 : 0 }}
      >
        <div className="card-heading">
          <h2>Support Priority Levels</h2>
        </div>

        {loading ? (
          <div className="empty-state" role="status">
            Loading priorities...
          </div>
        ) : priorities.length === 0 ? (
          <div className="empty-state">
            <Flag size={36} />
            <p>No priorities found.</p>
          </div>
        ) : (
          <div className="table-wrapper">
           <table className="data-table management-table">
               <thead>
                <tr>
      <            th>ID</th>
                   <th>Priority Level</th>
                   <th>Description</th>
                   <th>Action</th>
                   </tr>
               </thead>

               <tbody>
                 {priorities.map((priority) => (
                    <tr key={priority.id}>
                      <td data-label="ID">#{priority.id}</td>

                      <td data-label="Priority">
                        <span
                          className={`priority-label priority-${priority.name.toLowerCase()}`}
                      >
                          <Flag size={14} />

                          {priority.display_name ||
                            priority.name}
                         </span>
                      </td>

                      <td data-label="Description">
                         {priority.description ||
                           "No description"}
                      </td>

                       <td data-label="Action">
                        <button
                          className="secondary-button"
                          onClick={() => handleEdit(priority)}
                          disabled={saving}
                        >
                         <Pencil size={15} />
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