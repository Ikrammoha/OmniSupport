import { getComplianceColor } from "../../utils/sla";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Clock,
  AlertCircle,
  CheckCircle,
  Search,
  RefreshCw,
} from "lucide-react";

import { ticketApi } from "../../api/tickets";
import { reportsApi } from "../../api/reports";
import "../../styles/tickets.css";

export default function SLAMonitoring() {
  const [tickets, setTickets] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function fetchTickets() {
    let page = 1;
    let results = [];

    while (true) {
      const data = await ticketApi.list({
        page,
        ordering: "resolution_due_at",
      });

      results = [...results, ...data.results];

      if (!data.next) {
        return results;
      }

      page += 1;
    }
  }

  async function loadData() {
    setLoading(true);
    setError("");

    try {
      const [ticketData, reportData] = await Promise.all([
        fetchTickets(),
        reportsApi.serviceMetrics(),
      ]);

      setTickets(
        ticketData.filter(
          (ticket) =>
            ticket.response_due_at &&
            ticket.resolution_due_at
        )
      );

      setMetrics(reportData);
    } catch {
      setError("Unable to load SLA monitoring data.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  function formatDate(value) {
    return value
      ? new Date(value).toLocaleString()
      : "Not available";
  }

  function getSLAStatus(ticket) {
    if (ticket.sla_breached) {
      return "BREACHED";
    }

    if (ticket.acknowledged_at && ticket.resolved_at) {
      return "COMPLIANT";
    }

    return "WITHIN_SLA";
  }

  const filteredTickets = tickets.filter((ticket) => {
    const query = search.trim().toLowerCase();

    const matchesSearch =
      String(ticket.id).includes(query) ||
      ticket.subject.toLowerCase().includes(query) ||
      (ticket.agent_name || "")
        .toLowerCase()
        .includes(query);

    const matchesFilter =
      filter === "ALL" ||
      (filter === "ESCALATED"
        ? ticket.status === "ESCALATED"
        : getSLAStatus(ticket) === filter);

    return matchesSearch && matchesFilter;
  });

  const cards = [
    {
      label: "Tickets Under SLA",
      value: metrics?.sla.tickets_with_sla ?? 0,
      icon: Clock,
      color: "blue",
    },
    {
      label: "Breached Tickets",
      value: metrics?.sla.breached_tickets ?? 0,
      icon: AlertCircle,
      color: "red",
    },
    {
      label: "Escalated Tickets",
      value: metrics?.escalated_tickets ?? 0,
      icon: AlertCircle,
      color: "orange",
    },
    {
      label: "SLA Compliance",
      value:
        metrics?.sla.compliance_rate != null
          ? `${metrics.sla.compliance_rate}%`
          : "N/A",
      icon: CheckCircle,
      color: getComplianceColor(

    metrics?.sla.compliance_rate

  ),
    },
  ];

  return (
    <div className="ticket-page">
      <div className="page-heading">
        <div>
          <h1>SLA Monitoring</h1>
          <p>
            Monitor service deadlines, breaches and
            support performance.
          </p>
        </div>

        <button
          className="secondary-button"
          onClick={loadData}
          disabled={loading}
        >
          <RefreshCw size={18} />
          Refresh Data
        </button>
      </div>

      {error && (
        <div className="page-error" role="alert">
          {error}
        </div>
      )}

      {metrics && (
        <div className="stats-grid">
          {cards.map(({ label, value, icon: Icon, color }) => (
            <div className="stat-card" key={label}>
              <div className={`stat-icon ${color}`}>
                <Icon size={24} />
              </div>

              <div>
                <p>{label}</p>
                <h2>{value}</h2>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="content-card">
        <div className="card-heading">
          <h2>SLA Ticket Overview</h2>
        </div>

        <div className="ticket-filters">
          <div className="search-field">
            <Search size={18} />

            <input
              type="search"
              placeholder="Search tickets or agents..."
              aria-label="Search SLA tickets"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
            />
          </div>

          <select
            className="form-control filter-select"
            aria-label="Filter SLA status"
            value={filter}
            onChange={(event) =>
              setFilter(event.target.value)
            }
          >
            <option value="ALL">All SLA Statuses</option>
            <option value="BREACHED">Breached</option>
            <option value="WITHIN_SLA">Within SLA</option>
            <option value="COMPLIANT">Compliant</option>
            <option value="ESCALATED">Escalated</option>
          </select>
        </div>

        {loading ? (
          <div className="empty-state" role="status">
            Loading SLA data...
          </div>
        ) : error ? (
          <div className="empty-state">
            SLA data could not be loaded.
          </div>
        ) : filteredTickets.length === 0 ? (
          <div className="empty-state">
            <Clock size={32} />
            <p>No matching SLA tickets found.</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table sla-table management-table">
              <thead>
                <tr>
                  <th>Ticket</th>
                  <th>Subject</th>
                  <th>Agent</th>
                  <th>Priority</th>
                  <th>Response Deadline</th>
                  <th>Resolution Deadline</th>
                  <th>SLA Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredTickets.map((ticket) => {
                  const slaStatus = getSLAStatus(ticket);

                  return (
                    <tr key={ticket.id}>
                      <td data-label="Ticket">#{ticket.id}</td>
                      <td data-label="Subject">{ticket.subject}</td>
                      <td data-label="Agent">
                        {ticket.agent_name || "Unassigned"}
                      </td>
                      <td data-label="Priority">{ticket.priority_name}</td>

                      <td
                        data-label="Response Deadline"
                        className={
                          ticket.response_breached
                            ? "sla-overdue"
                            : ""
                        }
                      >
                        {formatDate(ticket.response_due_at)}
                      </td>

                      <td
                        data-label="Resolution Deadline"
                        className={
                          ticket.resolution_breached
                            ? "sla-overdue"
                            : ""
                        }
                      >
                        {formatDate(ticket.resolution_due_at)}
                      </td>

                      <td data-label="SLA Status">
                        <span
                          className={`status-badge ${
                            slaStatus === "BREACHED"
                              ? "escalated"
                              : slaStatus === "COMPLIANT"
                              ? "resolved"
                              : "in_progress"
                          }`}
                        >
                          {slaStatus === "BREACHED"
                            ? "Breached"
                            : slaStatus === "COMPLIANT"
                            ? "Compliant"
                            : "Within SLA"}
                        </span>
                      </td>

                      <td data-label="Action">
                        <Link
                          className="text-link"
                          to={`/teamlead/tickets/${ticket.id}`}
                          state={{ from: "/teamlead/sla" }}
                        >
                          View Details
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {!loading && !error && (
          <div className="pagination">
            <span>
              {filteredTickets.length} SLA tickets found
            </span>
          </div>
        )}
      </div>
    </div>
  );
}