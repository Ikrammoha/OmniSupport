import { useEffect, useState } from "react";
import {
  BookOpen,
  Plus,
  Search,
  Pencil,
  Save,
  X,
  Eye,
  EyeOff,
} from "lucide-react";

import { knowledgeApi } from "../../api/knowledgebase";
import { useAuth } from "../../context/AuthContext";
import { ROLES } from "../../utils/roles";
import "../../styles/tickets.css";

const emptyForm = {
  title: "",
  content: "",
  category: "",
};

export default function KnowledgeBaseManagement() {
  const { user } = useAuth();

  const canPublish =
    user.role === ROLES.ADMIN ||
    user.role === ROLES.TEAM_LEAD;

  const [articles, setArticles] = useState([]);
  const [categories, setCategories] = useState([]);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [count, setCount] = useState(0);
  const [hasNext, setHasNext] = useState(false);

  const [form, setForm] = useState(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [editingArticle, setEditingArticle] = useState(null);
  const [readingArticle, setReadingArticle] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [listError, setListError] = useState("");
  const [categoryError, setCategoryError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadCategories() {
      try {
        let results = [];
        let currentPage = 1;

        while (true) {
          const data = await knowledgeApi.categories({
            page: currentPage,
            is_active: true,
          });

          results = [...results, ...data.results];

          if (!data.next) break;

          currentPage += 1;
        }

        if (!cancelled) {
          setCategories(results);
        }
      } catch {
        if (!cancelled) {
          setCategoryError("Unable to load categories.");
        }
      }
    }

    loadCategories();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadArticles() {
      setLoading(true);
      setListError("");

      try {
        const params = {
          search,
          page,
          ordering: "-created_at",
        };

        if (status !== "") {
          params.is_published = status;
        }

        const data = await knowledgeApi.list(params);

        if (!cancelled) {
          setArticles(data.results);
          setCount(data.count);
          setHasNext(Boolean(data.next));
        }
      } catch {
        if (!cancelled) {
          setListError("Unable to load articles.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadArticles();

    return () => {
      cancelled = true;
    };
  }, [search, status, page, refreshKey]);

  function canEdit(article) {
    return (
      canPublish ||
      (
        article.author === user.id &&
        !article.is_published
      )
    );
  }

  function openCreateForm() {
    setEditingArticle(null);
    setReadingArticle(null);
    setForm({ ...emptyForm });
    setError("");
    setSuccess("");
    setShowForm(true);

    window.scrollTo(0, 0);
  }

  function openEditForm(article) {
    setEditingArticle(article);
    setReadingArticle(null);

    setForm({
      title: article.title,
      content: article.content,
      category: String(article.category),
    });

    setError("");
    setSuccess("");
    setShowForm(true);

    window.scrollTo(0, 0);
  }

  function closeForm() {
    setShowForm(false);
    setEditingArticle(null);
    setForm({ ...emptyForm });
    setError("");
  }

  function openReader(article) {
    closeForm();
    setReadingArticle(article);
    window.scrollTo(0, 0);
  }

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function getErrorMessage(err, fallback) {
    const data = err.response?.data;

    if (typeof data?.detail === "string") {
      return data.detail;
    }

    if (data && typeof data === "object") {
      const messages = Object.values(data)
        .flat()
        .filter((value) => typeof value === "string");

      if (messages.length) {
        return messages.join(" ");
      }
    }

    return fallback;
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (form.title.trim().length < 5) {
      setError("Title must contain at least 5 characters.");
      return;
    }

    if (form.content.trim().length < 20) {
      setError("Content must contain at least 20 characters.");
      return;
    }

    if (!form.category) {
      setError("Please select a category.");
      return;
    }

    setSaving(true);

    const payload = {
      title: form.title.trim(),
      content: form.content.trim(),
      category: Number(form.category),
    };

    try {
      if (editingArticle) {
        await knowledgeApi.update(
          editingArticle.id,
          payload
        );

        setSuccess("Article updated successfully.");
      } else {
        await knowledgeApi.create(payload);

        setSuccess("Draft article created successfully.");
      }

      closeForm();
      setSearch("");
      setStatus("");
      setPage(1);
      setRefreshKey((previous) => previous + 1);
    } catch (err) {
      setError(
        getErrorMessage(err, "Unable to save article.")
      );
    } finally {
      setSaving(false);
    }
  }

  async function handlePublication(article) {
    const action = article.is_published
      ? "unpublish"
      : "publish";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} this article?`
    );

    if (!confirmed) return;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      if (article.is_published) {
        await knowledgeApi.unpublish(article.id);

        setSuccess("Article unpublished successfully.");
      } else {
        await knowledgeApi.publish(article.id);

        setSuccess("Article published successfully.");
      }

      setPage(1);
      setRefreshKey((previous) => previous + 1);
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          `Unable to ${action} article.`
        )
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="ticket-page">
      <div className="page-heading">
        <div>
          <h1>Knowledge Base Management</h1>

          <p>
            Create and manage helpful customer support
            articles.
          </p>
        </div>

        {!showForm && (
          <button
            type="button"
            className="primary-button"
            onClick={openCreateForm}
            disabled={saving}
          >
            <Plus size={20} />
            New Article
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

      {categoryError && (
        <div className="page-error" role="alert">
          {categoryError}
        </div>
      )}

      {showForm && (
        <section className="content-card ticket-form-card kb-panel">
          <div className="card-heading">
            <h2>
              {editingArticle
                ? "Edit Article"
                : "Create Draft Article"}
            </h2>

            <button
              type="button"
              className="secondary-button"
              aria-label="Close article form"
              onClick={closeForm}
              disabled={saving}
            >
              <X size={20} />
            </button>
          </div>

          <form
            className="ticket-form"
            onSubmit={handleSubmit}
          >
            <div className="form-group">
              <label htmlFor="article-title">
                Article Title
              </label>

              <input
                id="article-title"
                name="title"
                className="form-control"
                value={form.title}
                onChange={handleChange}
                maxLength={200}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="article-category">
                Category
              </label>

              <select
                id="article-category"
                name="category"
                className="form-control"
                value={form.category}
                onChange={handleChange}
                required
              >
                <option value="">
                  Select a category
                </option>

                {categories.map((category) => (
                  <option
                    key={category.id}
                    value={category.id}
                  >
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="article-content">
                Article Content
              </label>

              <textarea
                id="article-content"
                name="content"
                className="form-control kb-editor"
                value={form.content}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-notice">
              New articles are saved as drafts.
              Only Team Leads and Administrators can
              publish articles for customers.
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

                {saving
                  ? "Saving..."
                  : editingArticle
                    ? "Save Changes"
                    : "Create Draft"}
              </button>
            </div>
          </form>
        </section>
      )}

      {readingArticle && (
        <section className="content-card kb-panel">
          <div className="card-heading">
            <h2>{readingArticle.title}</h2>

            <button
              type="button"
              className="secondary-button"
              aria-label="Close article"
              onClick={() => setReadingArticle(null)}
            >
              <X size={20} />
            </button>
          </div>

          <div className="detail-card-body">
            <span className="article-category">
              {readingArticle.category_name}
            </span>

            <p className="article-content">
              {readingArticle.content}
            </p>

            <p className="detail-muted">
              Author: {readingArticle.author_name}
            </p>
          </div>
        </section>
      )}

      <section className="content-card">
        <div className="ticket-filters">
          <div className="search-field">
            <Search size={20} />

            <input
              type="search"
              placeholder="Search articles..."
              aria-label="Search articles"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
          </div>

          <select
            className="form-control filter-select"
            aria-label="Filter publication status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
          >
            <option value="">All Statuses</option>
            <option value="true">Published</option>
            <option value="false">Draft</option>
          </select>
        </div>

        {loading ? (
          <div className="empty-state" role="status">
            Loading articles...
          </div>
        ) : listError ? (
          <div className="page-error" role="alert">
            {listError}
          </div>
        ) : articles.length === 0 ? (
          <div className="empty-state">
            <BookOpen size={36} />
            <h3>No articles found</h3>
            <p>Try another search or create an article.</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table kb-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Author</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {articles.map((article) => (
                  <tr key={article.id}>
                    <td data-label="Title">
                      <strong>{article.title}</strong>
                    </td>

                    <td data-label="Category">
                      {article.category_name}
                    </td>

                    <td data-label="Author">
                      {article.author_name}
                    </td>

                    <td data-label="Status">
                      <span
                        className={`status-badge ${
                          article.is_published
                            ? "kb-status-published"
                            : "kb-status-draft"
                        }`}
                      >
                        {article.is_published
                          ? "Published"
                          : "Draft"}
                      </span>
                    </td>

                    <td data-label="Actions">
                      <div className="kb-actions">
                        <button
                          type="button"
                          className="secondary-button"
                          onClick={() => openReader(article)}
                        >
                          <BookOpen size={16} />
                          Read
                        </button>

                        {canEdit(article) && (
                          <button
                            type="button"
                            className="secondary-button"
                            onClick={() =>
                              openEditForm(article)
                            }
                            disabled={saving}
                          >
                            <Pencil size={16} />
                            Edit
                          </button>
                        )}

                        {canPublish && (
                          <button
                            type="button"
                            className="secondary-button"
                            disabled={saving || showForm}
                            onClick={() =>
                              handlePublication(article)
                            }
                          >
                            {article.is_published ? (
                              <EyeOff size={16} />
                            ) : (
                              <Eye size={16} />
                            )}

                            {article.is_published
                              ? "Unpublish"
                              : "Publish"}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="pagination">
          <span>{count} articles found</span>

          <div className="pagination-buttons">
            <button
              type="button"
              className="secondary-button"
              disabled={page === 1 || loading}
              onClick={() => setPage(page - 1)}
            >
              Previous
            </button>

            <span>Page {page}</span>

            <button
              type="button"
              className="secondary-button"
              disabled={!hasNext || loading}
              onClick={() => setPage(page + 1)}
            >
              Next
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}