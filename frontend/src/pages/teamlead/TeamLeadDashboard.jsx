import { getComplianceColor } from "../../utils/sla";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Ticket,
  Clock,
  AlertCircle,
  CheckCircle,
  Users,
  BarChart3,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import { reportsApi } from "../../api/reports";
import { ticketApi } from "../../api/tickets";
import "../../styles/tickets.css";

export default function TeamLeadDashboard() {
  const { user } = useAuth();

  const [metrics, setMetrics] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const workspace =
    user.role === "ADMIN" ? "admin" : "teamlead";

  useEffect(() => {
    async function loadDashboard() {
      try {
        const [report, recent] = await Promise.all([
          reportsApi.serviceMetrics(),
          ticketApi.list({ ordering: "-created_at" }),
        ]);

        setMetrics(report);
        setTickets(recent.results.slice(0, 5));
      } catch {
        setError("Unable to load dashboard.");
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, []);

  const cards = metrics
    ? [
        {
          label: "Total Tickets",
          value: metrics.total_tickets,
          icon: Ticket,
          color: "blue",
        },
        {
          label: "Active Tickets",
          value: metrics.active_tickets,
          icon: Clock,
          color: "orange",
        },
        {
          label: "Escalated Tickets",
          value: metrics.escalated_tickets,
          icon: AlertCircle,
          color: "red",
        },
        {
          label: "SLA Compliance",
          value:
            metrics.sla.compliance_rate === null
              ? "N/A"
              : `${metrics.sla.compliance_rate}%`,
          icon: CheckCircle,
         color: getComplianceColor(
         metrics.sla.compliance_rate

           ),
        },
      ]
    : [];

  return (
    <div className="ticket-page">
      <div className="page-heading">
        <div>
          <h1>
            Welcome, {user.first_name || user.username}
          </h1>

          <p>
            Monitor support operations and team performance.
          </p>
        </div>

        <Link
          to={`/${workspace}/tickets`}
          className="primary-button"
        >
          <Ticket size={18} />
          Manage Tickets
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

          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-icon green">
                <Users size={24} />
              </div>

              <div>
                <p>Customer Satisfaction</p>
                <h2>
                  {metrics.customer_satisfaction.average_rating
                    ?? "N/A"}
                  /5
                </h2>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon blue">
                <BarChart3 size={24} />
              </div>

              <div>
                <p>Resolved Tickets</p>
                <h2>{metrics.resolved_tickets}</h2>
              </div>
            </div>
          </div>

          <section className="content-card">
            <div className="card-heading">
              <h2>Recent Support Tickets</h2>

              <Link
                to={`/${workspace}/tickets`}
                className="text-link"
              >
                View all tickets
              </Link>
            </div>

            {tickets.length === 0 ? (
              <div className="empty-state">
                <Ticket size={36} />
                <p>No tickets available.</p>
              </div>
            ) : (
              <div className="table-wrapper">
                <table className="data-table management-table responsive-ticket-table">
                  <thead>
                    <tr>
                      <th>Ticket ID</th>
                      <th>Subject</th>
                      <th>Customer</th>
                      <th>Agent</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>

                  <tbody>
                    {tickets.map((ticket) => (
                      <tr key={ticket.id}>
                        <td data-label="Ticket ID">#{ticket.id}</td>
                        <td data-label="Subject">{ticket.subject}</td>
                        <td data-label="Customer">{ticket.customer_name}</td>
                        <td data-label="Agent">
                          {ticket.agent_name || "Unassigned"}
                        </td>

                        <td data-label="Status">
                          <span
                            className={`status-badge ${ticket.status.toLowerCase()}`}
                          >
                            {ticket.status_display}
                          </span>
                        </td>

                        <td data-label="Action">
                          <Link
                            to={`/${workspace}/tickets/${ticket.id}`}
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