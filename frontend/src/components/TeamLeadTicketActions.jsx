import { useEffect, useState } from "react";
import { ticketApi } from "../api/tickets";

export default function TeamLeadTicketActions({
  ticket,
  onUpdate,
}) {
  const [categories, setCategories] = useState([]);
  const [priorities, setPriorities] = useState([]);
  const [agents, setAgents] = useState([]);

  const [category, setCategory] = useState("");
  const [priority, setPriority] = useState("");
  const [agent, setAgent] = useState("");

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const canClassify = ticket.status === "OPEN";

  const canAssign = [
    "CLASSIFIED",
    "ASSIGNED",
    "ESCALATED",
    "REOPENED",
  ].includes(ticket.status);

  const canEscalate =
    ticket.sla_breached &&
    [
      "CLASSIFIED",
      "ASSIGNED",
      "ACKNOWLEDGED",
      "IN_PROGRESS",
      "REOPENED",
    ].includes(ticket.status);

  useEffect(() => {
    async function loadOptions() {
      try {
        const [categoryData, priorityData, agentData] =
          await Promise.all([
            ticketApi.categories(),
            ticketApi.priorities(),
            ticketApi.agents(),
          ]);

        setCategories(
          categoryData.filter((c) => c.is_active)
        );
        setPriorities(priorityData);
        setAgents(agentData);
      } catch {
        setError("Unable to load ticket options.");
      } finally {
        setLoading(false);
      }
    }

    loadOptions();
  }, []);

  async function handleAction(action) {
    setError("");
    setSuccess("");

    if (action === "classify" && (!category || !priority)) {
      setError("Select a category and priority.");
      return;
    }

    if (action === "assign" && !agent) {
      setError("Select a support agent.");
      return;
    }

    if (
      action === "escalate" &&
      !window.confirm("Escalate this overdue ticket?")
    ) {
      return;
    }

    setBusy(true);

    try {
      let updatedTicket;

      if (action === "classify") {
        updatedTicket = await ticketApi.classify(
          ticket.id,
          Number(category),
          Number(priority)
        );
      } else if (action === "assign") {
        updatedTicket = await ticketApi.assign(
          ticket.id,
          Number(agent)
        );
      } else {
        updatedTicket = await ticketApi.escalate(ticket.id);
      }

      setAgent("");
      setSuccess("Ticket updated successfully.");

      try {
        await onUpdate(updatedTicket);
      } catch {
        setError("Action saved. Please reload the page.");
      }
    } catch (err) {
      const detail = err.response?.data?.detail;

      setError(
        typeof detail === "string"
          ? detail
          : "Unable to update ticket. Check your selections."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="content-card">
      <div className="card-heading">
        <h2>Management Actions</h2>
      </div>

      <div className="detail-card-body">
        {error && (
          <div className="page-error" role="alert">
            {error}
          </div>
        )}

        {success && (
          <div className="page-success" role="status">
            {success}
          </div>
        )}

        {loading ? (
          <p role="status">Loading options...</p>
        ) : (
          <div className="agent-actions">
            {canClassify && (
              <>
                <label htmlFor="category">Category</label>

                <select
                  id="category"
                  className="form-control"
                  value={category}
                  disabled={busy}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  <option value="">Select category</option>

                  {categories.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>

                <label htmlFor="priority">Priority</label>

                <select
                  id="priority"
                  className="form-control"
                  value={priority}
                  disabled={busy}
                  onChange={(e) => setPriority(e.target.value)}
                >
                  <option value="">Select priority</option>

                  {priorities.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.display_name || item.name}
                    </option>
                  ))}
                </select>

                <button
                  className="primary-button"
                  disabled={busy || !category || !priority}
                  onClick={() => handleAction("classify")}
                >
                  Classify Ticket
                </button>
              </>
            )}

            {canAssign && (
              <>
                <label htmlFor="agent">Support Agent</label>

                <select
                  id="agent"
                  className="form-control"
                  value={agent}
                  disabled={busy}
                  onChange={(e) => setAgent(e.target.value)}
                >
                  <option value="">Select agent</option>

                  {agents
                    .filter((item) => item.id !== ticket.assigned_agent)
                    .map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.username}
                      </option>
                    ))}
                </select>

                <button
                  className="primary-button"
                  disabled={busy || !agent}
                  onClick={() => handleAction("assign")}
                >
                  {ticket.assigned_agent
                    ? "Reassign Ticket"
                    : "Assign Ticket"}
                </button>
              </>
            )}

            {canEscalate && (
              <button
                className="primary-button escalate-button"
                disabled={busy}
                onClick={() => handleAction("escalate")}
              >
                Escalate Ticket
              </button>
            )}

            {!canClassify && !canAssign && !canEscalate && (
              <p className="detail-muted">
                No management actions available for this status.
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}