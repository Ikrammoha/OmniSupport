import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Ticket,
  Clock,
  CheckCircle,
  AlertCircle,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import { ticketApi } from "../../api/tickets";
import "../../styles/tickets.css";

export default function AgentDashboard() {
  const { user } = useAuth();

  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadDashboard() {
      try {
        let page = 1;
        let results = [];

        while (true) {
          const data = await ticketApi.list({
            page,
            ordering: "-created_at",
          });

          results = [...results, ...data.results];

          if (!data.next) break;

          page += 1;
        }

        if (!cancelled) setTickets(results);
      } catch {
        if (!cancelled) {
          setError("Unable to load agent dashboard.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadDashboard();

    return () => {
      cancelled = true;
    };
  }, []);

  const cards = [
    {
      label: "Assigned Tickets",
      value: tickets.length,
      icon: Ticket,
      color: "blue",
    },
    {
      label: "Awaiting Acknowledgement",
      value: tickets.filter(
        (t) =>
          ["ASSIGNED", "ESCALATED"].includes(t.status) &&
          !t.acknowledged_at
      ).length,
      icon: Clock,
      color: "orange",
    },
    {
      label: "In Progress",
      value: tickets.filter(
        (t) => t.status === "IN_PROGRESS"
      ).length,
      icon: CheckCircle,
      color: "green",
    },
    {
      label: "Active SLA Breaches",
      value: tickets.filter(
        (t) =>
          t.sla_breached &&
          !["RESOLVED", "CLOSED"].includes(t.status)
      ).length,
      icon: AlertCircle,
      color: "red",
    },
  ];

  return (
    <div className="ticket-page">
      <div className="page-heading">
        <div>
          <h1>
            Welcome, {user.first_name || user.username}
          </h1>

          <p>
            Manage assigned tickets and provide customer support.
          </p>
        </div>

        <Link
          to="/agent/tickets"
          className="primary-button"
        >
          <Ticket size={18} />
          Assigned Tickets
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
              <h2>Recent Assigned Tickets</h2>

              <Link
                to="/agent/tickets"
                className="text-link"
              >
                View all tickets
              </Link>
            </div>

            {tickets.length === 0 ? (
              <div className="empty-state">
                <Ticket size={36} />
                <h3>No assigned tickets</h3>
                <p>New assignments will appear here.</p>
              </div>
            ) : (
              <div className="table-wrapper">
                <table className="data-table management-table responsive-ticket-table">
                  <thead>
                    <tr>
                      <th>Ticket ID</th>
                      <th>Subject</th>
                      <th>Customer</th>
                      <th>Status</th>
                      <th>Priority</th>
                      <th>SLA</th>
                      <th>Action</th>
                    </tr>
                  </thead>

                  <tbody>
                    {tickets.slice(0, 5).map((ticket) => (
                      <tr key={ticket.id}>
                        <td data-label="Ticket ID">#{ticket.id}</td>
                        <td data-label="Subject">{ticket.subject}</td>
                        <td data-label="Customer">{ticket.customer_name}</td>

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

                        <td data-label="SLA">
                          <span
                            className={`status-badge ${
                              ticket.sla_breached
                                ? "escalated"
                                : "resolved"
                            }`}
                          >
                            {ticket.sla_breached
                              ? "Breached"
                              : "No breach"}
                          </span>
                        </td>

                        <td data-label="Action">
                          <Link
                            to={`/agent/tickets/${ticket.id}`}
                            className="text-link"
                          >
                            View Details
                          </Link>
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