import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Ticket,
  Clock,
  CheckCircle,
  Archive,
  Plus,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import { ticketApi } from "../../api/tickets";
import "../../styles/tickets.css";

export default function CustomerDashboard() {
  const { user } = useAuth();
  const location = useLocation();
  
  useEffect(() => {
  window.scrollTo(0, 0);
}, [location.key]);

  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    resolved: 0,
    closed: 0,
  });

  const [recentTickets, setRecentTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadDashboard() {
      try {
        const [all, resolved, closed] = await Promise.all([
          ticketApi.list({ ordering: "-created_at" }),
          ticketApi.list({ status: "RESOLVED" }),
          ticketApi.list({ status: "CLOSED" }),
        ]);

        setStats({
          total: all.count,
          active: all.count - resolved.count - closed.count,
          resolved: resolved.count,
          closed: closed.count,
        });

        setRecentTickets(all.results.slice(0, 5));
      } catch {
        setError("Unable to load your dashboard.");
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, []);

  const cards = [
    {
      label: "Total Tickets",
      value: stats.total,
      icon: Ticket,
      color: "blue",
    },
    {
      label: "Active Tickets",
      value: stats.active,
      icon: Clock,
      color: "orange",
    },
    {
      label: "Resolved Tickets",
      value: stats.resolved,
      icon: CheckCircle,
      color: "green",
    },
    {
      label: "Closed Tickets",
      value: stats.closed,
      icon: Archive,
      color: "gray",
    },
  ];

  return (
    <div className="ticket-page">
        {location.state?.message && (
   <div className="page-success" role="status">
        {location.state.message}
   </div>
    )}
      <div className="page-heading">
        <div>
          <h1>
            Welcome, {user.first_name || user.username}
          </h1>

          <p>
            Manage your support requests and track their progress.
          </p>
        </div>

        <Link
          to="/customer/tickets/create"
          className="primary-button"
        >
          <Plus size={18} />
          Create Ticket
        </Link>
      </div>

      {loading ? (
        <p role="status">Loading dashboard...</p>
      ) : error ? (
        <div className="page-error" role="alert">
          {error}
        </div>
      ) : (
        <>
          <div className="stats-grid">
            {cards.map((card) => {
              const Icon = card.icon;

              return (
                <div className="stat-card" key={card.label}>
                  <div className={`stat-icon ${card.color}`}>
                    <Icon size={24} />
                  </div>

                  <div>
                    <p>{card.label}</p>
                    <h2>{card.value}</h2>
                  </div>
                </div>
              );
            })}
          </div>

          <section className="content-card">
            <div className="card-heading">
              <h2>Recent Tickets</h2>

              <Link
                to="/customer/tickets"
                className="text-link"
              >
                View all tickets
              </Link>
            </div>

            {recentTickets.length === 0 ? (
              <div className="empty-state">
                <Ticket size={36} />
                <h3>No tickets yet</h3>
                <p>Create a ticket to request support.</p>
              </div>
            ) : (
              <div className="table-wrapper">
                <table className="data-table management-table responsive-ticket-table">
                  <thead>
                    <tr>
                      <th>Ticket ID</th>
                      <th>Subject</th>
                      <th>Status</th>
                      <th>Priority</th>
                      <th>Created</th>
                    </tr>
                  </thead>

                  <tbody>
                    {recentTickets.map((ticket) => (
                      <tr key={ticket.id}>
                        <td data-label="Ticket ID">#{ticket.id}</td>

                        <td data-label="Subject">{ticket.subject}</td>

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
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}