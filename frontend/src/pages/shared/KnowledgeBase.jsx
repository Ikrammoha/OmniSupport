import { useEffect, useState } from "react";
import {
  BookOpen,
  Search,
  ArrowRight,
  ArrowLeft,
} from "lucide-react";

import { knowledgeApi } from "../../api/knowledgebase";
import "../../styles/tickets.css";

export default function KnowledgeBase() {
  const [articles, setArticles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);
  const [count, setCount] = useState(0);
  const [hasNext, setHasNext] = useState(false);
  const [selectedArticle, setSelectedArticle] =
    useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [categoryError, setCategoryError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadCategories() {
      try {
        let currentPage = 1;
        let results = [];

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
      setError("");

      try {
        const data = await knowledgeApi.list({
          search,
          category,
          page,
          is_published: true,
          ordering: "-created_at",
        });

        if (!cancelled) {
          setArticles(data.results);
          setCount(data.count);
          setHasNext(Boolean(data.next));
        }
      } catch {
        if (!cancelled) {
          setError("Unable to load knowledge base articles.");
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
  }, [search, category, page]);

  function openArticle(article) {
    setSelectedArticle(article);
    window.scrollTo(0, 0);
  }

  if (selectedArticle) {
    return (
      <div className="ticket-page">
        <button
          type="button"
          className="secondary-button back-link"
          onClick={() => setSelectedArticle(null)}
        >
          <ArrowLeft size={18} />
          Back to Knowledge Base
        </button>

        <section className="content-card">
          <div className="card-heading">
            <h2>{selectedArticle.title}</h2>
          </div>

          <div className="detail-card-body">
            <span className="article-category">
              {selectedArticle.category_name}
            </span>

            <p className="article-content">
              {selectedArticle.content}
            </p>

            <p className="detail-muted">
              Published by {selectedArticle.author_name}
            </p>

            <p className="detail-muted">
              Last updated:{" "}
              {new Date(
                selectedArticle.updated_at
              ).toLocaleDateString()}
            </p>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="ticket-page">
      <div className="page-heading">
        <div>
          <h1>Knowledge Base</h1>
          <p>
            Find helpful guides and answers to common
            support questions.
          </p>
        </div>
      </div>

      <section className="knowledge-banner">
        <BookOpen size={40} />

        <h2>How can we help you?</h2>

        <p>
          Explore our support articles to find the
          information you need.
        </p>
      </section>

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
            aria-label="Filter by category"
            value={category}
            onChange={(event) => {
              setCategory(event.target.value);
              setPage(1);
            }}
          >
            <option value="">All Categories</option>

            {categories.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </div>

        {categoryError && (
          <div className="page-error" role="alert">
            {categoryError}
          </div>
        )}

        {loading ? (
          <div className="empty-state" role="status">
            Loading articles...
          </div>
        ) : error ? (
          <div className="page-error" role="alert">
            {error}
          </div>
        ) : articles.length === 0 ? (
          <div className="empty-state">
            <BookOpen size={36} />
            <h3>No articles found</h3>
            <p>Try another search or category.</p>
          </div>
        ) : (
          <div className="knowledge-grid">
            {articles.map((article) => (
              <article
                key={article.id}
                className="knowledge-card"
              >
                <div className="knowledge-icon">
                  <BookOpen size={24} />
                </div>

                <span className="article-category">
                  {article.category_name}
                </span>

                <h3>{article.title}</h3>

                <p className="article-preview">
                  {article.content.length > 150
                    ? `${article.content.slice(0, 150)}...`
                    : article.content}
                </p>

                <button
                  type="button"
                  className="text-link article-link"
                  onClick={() => openArticle(article)}
                >
                  Read Article
                  <ArrowRight size={17} />
                </button>
              </article>
            ))}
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