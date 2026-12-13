import { useEffect, useState } from "react";
import { Plus, Search, Pencil, Tags } from "lucide-react";
import { settingsApi } from "../../api/settings";
import "../../styles/tickets.css";

const emptyForm = {
  name: "",
  description: "",
  is_active: true,
};

export default function CategoryManagement() {
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [count, setCount] = useState(0);
  const [hasNext, setHasNext] = useState(false);

  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState("");
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function loadCategories() {
      setLoading(true);
      setError("");

      try {
        const params = {
          search,
          page,
          ordering: "name",
        };

        if (status !== "") {
          params.is_active = status;
        }

        const data = await settingsApi.categories(params);

        if (!cancelled) {
          setCategories(data.results);
          setCount(data.count);
          setHasNext(Boolean(data.next));
        }
      } catch {
        if (!cancelled) {
          setError("Unable to load categories.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadCategories();

    return () => {
      cancelled = true;
    };
  }, [search, status, page, revision]);

  function openCreateForm() {
    setEditingId(null);
    setForm({ ...emptyForm });
    setFormError("");
    setSuccess("");
    setShowForm(true);
    window.scrollTo(0, 0);
  }

  function openEditForm(category) {
    setEditingId(category.id);

    setForm({
      name: category.name,
      description: category.description,
      is_active: category.is_active,
    });

    setFormError("");
    setSuccess("");
    setShowForm(true);
    window.scrollTo(0, 0);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm({ ...emptyForm });
    setFormError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setFormError("");
    setSuccess("");

    const name = form.name.trim();

    if (!name) {
      setFormError("Category name is required.");
      return;
    }

    const payload = {
      name,
      description: form.description.trim(),
      is_active: form.is_active,
    };

    setSaving(true);

    try {
      if (editingId !== null) {
        await settingsApi.updateCategory(
          editingId,
          payload
        );

        setSuccess("Category updated successfully.");
      } else {
        await settingsApi.createCategory(payload);

        setSuccess("Category created successfully.");
      }

      closeForm();
      setPage(1);
      setRevision((value) => value + 1);
    } catch (err) {
      const data = err.response?.data;

      const message =
        data?.name?.[0] ||
        data?.description?.[0] ||
        data?.detail ||
        "Unable to save category.";

      setFormError(message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="ticket-page">
      <div className="page-heading">
        <div>
          <h1>Category Management</h1>
          <p>
            Create and manage support ticket categories.
          </p>
        </div>

        <button
          type="button"
          className="primary-button"
          onClick={openCreateForm}
          disabled={saving}
        >
          <Plus size={18} />
          Add Category
        </button>
      </div>

      {success && (
        <div className="page-success" role="status">
          {success}
        </div>
      )}

      {showForm && (
        <section className="content-card settings-form-card">
          <div className="card-heading">
            <h2>
              {editingId !== null
                ? "Edit Category"
                : "Create Category"}
            </h2>
          </div>

          <form
            className="ticket-form"
            onSubmit={handleSubmit}
          >
            {formError && (
              <div className="page-error" role="alert">
                {formError}
              </div>
            )}

            <div className="form-group">
              <label htmlFor="category-name">
                Category Name
              </label>

              <input
                id="category-name"
                className="form-control"
                value={form.name}
                maxLength={100}
                required
                disabled={saving}
                onChange={(event) =>
                  setForm({
                    ...form,
                    name: event.target.value,
                  })
                }
                placeholder="Enter category name"
              />
            </div>

            <div className="form-group">
              <label htmlFor="category-description">
                Description
              </label>

              <textarea
                id="category-description"
                className="form-control"
                value={form.description}
                disabled={saving}
                onChange={(event) =>
                  setForm({
                    ...form,
                    description: event.target.value,
                  })
                }
                placeholder="Describe this category"
              />
            </div>

            <div className="form-group">
              <label htmlFor="category-status">
                Status
              </label>

              <select
                id="category-status"
                className="form-control"
                value={String(form.is_active)}
                disabled={saving}
                onChange={(event) =>
                  setForm({
                    ...form,
                    is_active:
                      event.target.value === "true",
                  })
                }
              >
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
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
                {saving
                  ? "Saving..."
                  : editingId !== null
                    ? "Save Changes"
                    : "Create Category"}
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
              aria-label="Search categories"
              placeholder="Search categories..."
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
          </div>

          <select
            className="form-control filter-select"
            aria-label="Filter categories by status"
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
            Loading categories...
          </div>
        ) : error ? (
          <div className="page-error" role="alert">
            {error}
          </div>
        ) : categories.length === 0 ? (
          <div className="empty-state">
            <Tags size={36} />
            <p>No categories found.</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Category Name</th>
                  <th>Description</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {categories.map((category) => (
                  <tr key={category.id}>
                    <td>#{category.id}</td>

                    <td>
                      <strong>{category.name}</strong>
                    </td>

                    <td>
                      {category.description || "—"}
                    </td>

                    <td>
                      <span
                        className={`status-badge ${
                          category.is_active
                            ? "resolved"
                            : "closed"
                        }`}
                      >
                        {category.is_active
                          ? "Active"
                          : "Inactive"}
                      </span>
                    </td>

                    <td>
                      <button
                        type="button"
                        className="secondary-button"
                        disabled={saving}
                        onClick={() =>
                          openEditForm(category)
                        }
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

        {!loading && !error && (
          <div className="pagination">
            <span>
               {count} {count === 1 ? "category" : "categories"} found
           </span>

            <div className="pagination-buttons">
              <button
                className="secondary-button"
                disabled={page === 1}
                onClick={() =>
                  setPage((value) => value - 1)
                }
              >
                Previous
              </button>

              <span>Page {page}</span>

              <button
                className="secondary-button"
                disabled={!hasNext}
                onClick={() =>
                  setPage((value) => value + 1)
                }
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