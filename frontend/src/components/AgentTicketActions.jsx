import { useState } from "react";
import { ticketApi } from "../api/tickets";

export default function AgentTicketActions({
  ticket,
  onUpdate,
}) {
  const [busy, setBusy] = useState(false);
  const [resolution, setResolution] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const canAcknowledge =
    ["ASSIGNED", "ESCALATED"].includes(ticket.status) &&
    !ticket.acknowledged_at;

  const canStart =
    ["ACKNOWLEDGED", "REOPENED"].includes(ticket.status) &&
    ticket.acknowledged_at;

  const canResolve =
    ["IN_PROGRESS", "ESCALATED"].includes(ticket.status) &&
    ticket.acknowledged_at;

  async function handleAction(action) {
    setError("");
    setSuccess("");

    if (action === "resolve" && resolution.trim().length < 10) {
      setError("Enter at least 10 characters for the resolution.");
      return;
    }

    if (
      action === "resolve" &&
      !window.confirm("Mark this ticket as resolved?")
    ) {
      return;
    }

    setBusy(true);

    try {
      let updatedTicket;

      if (action === "acknowledge") {
        updatedTicket = await ticketApi.acknowledge(ticket.id);
      } else if (action === "start") {
        updatedTicket = await ticketApi.startWork(ticket.id);
      } else {
        updatedTicket = await ticketApi.resolve(
          ticket.id,
          resolution.trim()
        );
      }

      setResolution("");
      setSuccess("Ticket updated successfully.");

      try {
        await onUpdate(updatedTicket);
      } catch {
        setError("Action saved. Please reload the conversation.");
      }
    } catch (err) {
      const detail = err.response?.data?.detail;

      setError(
        typeof detail === "string"
          ? detail
          : "Unable to update ticket. Please try again."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="content-card">
      <div className="card-heading">
        <h2>Agent Actions</h2>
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

        <div className="agent-actions">
          {canAcknowledge && (
            <button
              className="primary-button"
              disabled={busy}
              onClick={() => handleAction("acknowledge")}
            >
              Acknowledge Ticket
            </button>
          )}

          {canStart && (
            <button
              className="primary-button"
              disabled={busy}
              onClick={() => handleAction("start")}
            >
              Start Troubleshooting
            </button>
          )}

          {canResolve && (
            <>
              <label htmlFor="resolution">
                Resolution Details
              </label>

              <textarea
                id="resolution"
                className="form-control"
                placeholder="Explain how the issue was resolved..."
                value={resolution}
                onChange={(e) => setResolution(e.target.value)}
                rows={4}
                maxLength={5000}
                disabled={busy}
              />

              <button
                className="primary-button close-ticket-button"
                disabled={busy}
                onClick={() => handleAction("resolve")}
              >
                Resolve Ticket
              </button>
            </>
          )}

          {!canAcknowledge && !canStart && !canResolve && (
            <p className="detail-muted">
              No workflow actions available for this status.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}