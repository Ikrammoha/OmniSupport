import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Search, Plus, Ticket } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

import { ticketApi } from "../../api/tickets";
import "../../styles/tickets.css";

export default function MyTickets() {
  const { user } = useAuth();
  const isCustomer = user.role === "CUSTOMER";

  const workspace = {
    CUSTOMER: "customer",
    AGENT: "agent",
    TEAM_LEAD: "teamlead",
    ADMIN: "admin",
  }[user.role];
  const [tickets, setTickets] = useState([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [count, setCount] = useState(0);
  const [hasNext, setHasNext] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadTickets() {
      setLoading(true);
      setError("");

      try {
        const data = await ticketApi.list({
          search,
          status,
          page,
          ordering: "-created_at",
        });

        if (!cancelled) {
          setTickets(data.results);
          setCount(data.count);
          setHasNext(Boolean(data.next));
        }
      } catch {
        if (!cancelled) {
          setError("Unable to load your tickets.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadTickets();

    return () => {
      cancelled = true;
    };
  }, [search, status, page]);

  return (
    <div className="ticket-page">
  <div className="page-heading">
    <div>
      <h1>
        {isCustomer
          ? "My Tickets"
          : user.role === "AGENT"
            ? "Assigned Tickets"
            : "All Tickets"}
      </h1>

      <p>
        {isCustomer
          ? "View and track all your support requests."
          : "View, search and manage support tickets."}
      </p>
    </div>

    {isCustomer && (
      <Link
        to="/customer/tickets/create"
        className="primary-button"
      >
        <Plus size={18} />
        Create Ticket
      </Link>
    )}
  </div>

      <section className="content-card">
        <div className="ticket-filters">
          <div className="search-field">
            <Search size={18} />

            <input
              type="search"
              placeholder="Search tickets..."
              aria-label="Search tickets"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <select
            className="form-control filter-select"
            aria-label="Filter by status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Statuses</option>
            <option value="OPEN">Open</option>
            <option value="CLASSIFIED">Classified</option>
            <option value="ASSIGNED">Assigned</option>
            <option value="ACKNOWLEDGED">Acknowledged</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="ESCALATED">Escalated</option>
            <option value="RESOLVED">Resolved</option>
            <option value="CLOSED">Closed</option>
            <option value="REOPENED">Reopened</option>
          </select>
        </div>

        {loading ? (
          <div className="empty-state" role="status">
            Loading tickets...
          </div>
        ) : error ? (
          <div className="page-error" role="alert">
            {error}
          </div>
        ) : tickets.length === 0 ? (
          <div className="empty-state">
            <Ticket size={36} />
            <h3>No tickets found</h3>
            <p>Try changing your search or filters.</p>
          </div>
        ) : (
          <>
            <div className="table-wrapper">
              <table className="data-table management-table responsive-ticket-table">
                <thead>
                  <tr>
                    <th>Ticket ID</th>
                    <th>Subject</th>
                    {!isCustomer && <th>Customer</th>}
                    <th>Status</th>
                    <th>Priority</th>
                    <th>Created</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {tickets.map((ticket) => (
                    <tr key={ticket.id}>
                      <td data-label="Ticket ID">#{ticket.id}</td>

                      <td data-label="Subject">{ticket.subject}</td>
                      {!isCustomer && <td data-label="Customer">{ticket.customer_name}</td>}

                      <td data-label="Status">
                        <span
                          className={`status-badge ${ticket.status.toLowerCase()}`}
                        >
                          {ticket.status_display}
                        </span>
                      </td>

                      <td data-label="Priority">
                        {ticket.priority_name || "Pending"}
                      </td>

                      <td data-label="Created">
                        {new Date(
                          ticket.created_at
                        ).toLocaleDateString()}
                      </td>

                      <td data-label="Action">
                        <Link
                          className="text-link"
                          to={`/${workspace}/tickets/${ticket.id}`}
                        >
                          View Details
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="pagination">
              <span>{count} tickets found</span>

              <div className="pagination-buttons">
                <button
                  className="secondary-button"
                  disabled={page === 1}
                  onClick={() => setPage(page - 1)}
                >
                  Previous
                </button>

                <span>Page {page}</span>

                <button
                  className="secondary-button"
                  disabled={!hasNext}
                  onClick={() => setPage(page + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}