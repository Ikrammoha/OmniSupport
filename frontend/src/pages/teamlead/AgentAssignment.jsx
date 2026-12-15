import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Users, Search } from "lucide-react";

import { ticketApi } from "../../api/tickets";
import "../../styles/tickets.css";

const assignableStatuses = [
  "CLASSIFIED",
  "ASSIGNED",
  "ESCALATED",
  "REOPENED",
];

export default function AgentAssignment() {
  const [tickets, setTickets] = useState([]);
  const [agents, setAgents] = useState([]);
  const [selectedAgents, setSelectedAgents] = useState({});
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      try {
        let page = 1;
        let allTickets = [];

        while (true) {
          const data = await ticketApi.list({ page });

          allTickets = [...allTickets, ...data.results];

          if (!data.next) break;

          page += 1;
        }

        const agentData = await ticketApi.agents();

        if (!cancelled) {
          setTickets(
            allTickets.filter((ticket) =>
              assignableStatuses.includes(ticket.status)
            )
          );

          setAgents(agentData);
        }
      } catch {
        if (!cancelled) {
          setError("Unable to load assignment data.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadData();

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleAssign(ticket) {
    const agentId = selectedAgents[ticket.id];

    if (!agentId) return;

    setError("");
    setSuccess("");
    setSaving(ticket.id);

    try {
      const updatedTicket = await ticketApi.assign(
        ticket.id,
        Number(agentId)
      );

      setTickets((previous) =>
        previous.filter(
          (item) =>
            item.id !== ticket.id ||
            assignableStatuses.includes(updatedTicket.status)
        ).map((item) =>
          item.id === ticket.id ? updatedTicket : item
        )
      );

      setSelectedAgents((previous) => ({
        ...previous,
        [ticket.id]: "",
      }));

      setSuccess(
        `Ticket #${ticket.id} assigned successfully.`
      );
    } catch (err) {
      const detail = err.response?.data?.detail;

      setError(
        typeof detail === "string"
          ? detail
          : "Unable to assign this ticket."
      );
    } finally {
      setSaving(null);
    }
  }

  const filteredTickets = tickets.filter((ticket) => {
    const query = search.toLowerCase().trim();

    const matchesSearch =
      ticket.subject.toLowerCase().includes(query) ||
      String(ticket.id).includes(query) ||
      (ticket.customer_name || "")
        .toLowerCase()
        .includes(query);

    const matchesFilter =
      !filter ||
      (filter === "unassigned" && !ticket.assigned_agent) ||
      (filter === "assigned" && ticket.assigned_agent);

    return matchesSearch && matchesFilter;
  });

  return (
    <div className="ticket-page">
      <div className="page-heading">
        <div>
          <h1>Agent Assignment</h1>
          <p>
            Assign and redistribute support tickets
            among available agents.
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

      <section className="content-card">
        <div className="ticket-filters">
          <div className="search-field">
            <Search size={18} />

            <input
              type="search"
              placeholder="Search tickets..."
              aria-label="Search tickets"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="form-control filter-select"
            aria-label="Filter assignments"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="">All Assignments</option>
            <option value="unassigned">Unassigned</option>
            <option value="assigned">Assigned</option>
          </select>
        </div>

        {loading ? (
          <div className="empty-state" role="status">
            Loading assignments...
          </div>
        ) : filteredTickets.length === 0 ? (
          <div className="empty-state">
            <Users size={36} />
            <h3>No tickets found</h3>
            <p>No matching assignable tickets.</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table management-table responsive-ticket-table">
              <thead>
                <tr>
                  <th>Ticket</th>
                  <th>Subject</th>
                  <th>Status</th>
                  <th>Current Agent</th>
                  <th>Select Agent</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredTickets.map((ticket) => (
                  <tr key={ticket.id}>
                    <td data-label="Ticket">
                      <Link
                        className="text-link"
                        to={`/teamlead/tickets/${ticket.id}`}
                        state={{ from: "/teamlead/assignments" }}
                      >
                        #{ticket.id}
                      </Link>
                    </td>

                    <td data-label="Subject">{ticket.subject}</td>

                    <td data-label="Status">
                      <span
                        className={`status-badge ${ticket.status.toLowerCase()}`}
                      >
                        {ticket.status_display}
                      </span>
                    </td>

                    <td data-label="Current Agent">
                      {ticket.agent_name || "Unassigned"}
                    </td>

                    <td data-label="Select Agent">
                      <select
                        className="form-control assignment-select"
                        aria-label={`Select agent for ticket ${ticket.id}`}
                        value={selectedAgents[ticket.id] || ""}
                        disabled={saving !== null}
                        onChange={(e) =>
                          setSelectedAgents((previous) => ({
                            ...previous,
                            [ticket.id]: e.target.value,
                          }))
                        }
                      >
                        <option value="">Select agent</option>

                        {agents
                          .filter(
                            (agent) =>
                              Number(agent.id) !==
                              Number(ticket.assigned_agent)
                          )
                          .map((agent) => (
                            <option
                              key={agent.id}
                              value={agent.id}
                            >
                              {agent.username}
                            </option>
                          ))}
                      </select>
                    </td>

                    <td data-label="Action">
                      <button
                        className="primary-button"
                        disabled={
                          !selectedAgents[ticket.id] ||
                          saving !== null
                        }
                        onClick={() => handleAssign(ticket)}
                      >
                        {saving === ticket.id
                          ? "Saving..."
                          : ticket.assigned_agent
                            ? "Reassign"
                            : "Assign"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="pagination">
          <span>
            {filteredTickets.length} assignable tickets
          </span>
        </div>
      </section>
    </div>
  );
}