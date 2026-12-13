import { useEffect, useState } from "react";
import { Link, useParams,useLocation  } from "react-router-dom";
import {
  ArrowLeft,
  Clock,
  MessageSquare,
  Send,
  User,
  AlertCircle,
} from "lucide-react";

import TeamLeadTicketActions from "../../components/TeamLeadTicketActions";
import TicketAttachments from "../../components/TicketAttachments";
import { ticketApi } from "../../api/tickets";
import { useAuth } from "../../context/AuthContext";
import "../../styles/tickets.css";
import TicketSurvey from "../../components/TicketSurvey";
import AgentTicketActions from "../../components/AgentTicketActions";

function formatDate(value) {
  return value
    ? new Date(value).toLocaleString()
    : "Not available";
}

export default function TicketDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const location = useLocation();

  const [ticket, setTicket] = useState(null);
  const [comments, setComments] = useState([]);
  const [reply, setReply] = useState("");
  const [isInternal, setIsInternal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [closing, setClosing] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [actionError, setActionError] = useState("");

  const isCustomer = user.role === "CUSTOMER";

  const ticketListPaths = {
    CUSTOMER: "/customer/tickets",
    AGENT: "/agent/tickets",
    TEAM_LEAD: "/teamlead/tickets",
    ADMIN: "/admin/tickets",
  };

  const allowedOrigins  = {
    "/teamlead/sla": "Back to SLA Monitoring",
    "/teamlead/assignments": "Back to Agent Assignment",
  };
  const origin = location.state?.from;

  const hasValidOrigin =
     user.role === "TEAM_LEAD" &&
     Object.hasOwn(allowedOrigins, origin);

  const backPath = hasValidOrigin
    ? origin
    : ticketListPaths[user.role];

  const backLabel = hasValidOrigin
  ? allowedOrigins[origin]
  : "Back to Tickets";

  useEffect(() => {
    let cancelled = false;

    async function loadTicket() {
      setLoading(true);
      setError("");
      setSuccess("");
      setActionError("");

      try {
        const [ticketData, commentData] =
          await Promise.all([
            ticketApi.retrieve(id),
            ticketApi.comments(id),
          ]);

        if (!cancelled) {
          setTicket(ticketData);
          setComments(commentData);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err.response?.status === 404
              ? "Ticket not found or access denied."
              : "Unable to load ticket details."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadTicket();

    return () => {
      cancelled = true;
    };
  }, [id]);

  async function handleReply(event) {
    event.preventDefault();

    setActionError("");
    setSuccess("");

    if (reply.trim().length < 3) {
      setActionError(
        "Please enter at least 3 characters."
      );
      return;
    }

    if (isCustomer && ticket.status === "CLOSED") {
      const confirmed = window.confirm(
        "Sending a reply will reopen this ticket. Continue?"
      );

      if (!confirmed) return;
    }

    setSending(true);

    try {
      await ticketApi.reply(
  id,
  reply.trim(),
  !isCustomer && isInternal
);

      setReply("");
      setSuccess(
  isInternal
    ? "Internal note saved successfully."
    : "Reply sent successfully."
);

setIsInternal(false);

      try {
        const [updatedTicket, updatedComments] =
          await Promise.all([
            ticketApi.retrieve(id),
            ticketApi.comments(id),
          ]);

        setTicket(updatedTicket);
        setComments(updatedComments);
      } catch {
        setActionError(
          "Reply saved, but the page could not refresh. Please reload."
        );
      }
    } catch {
      setActionError(
        "Unable to send your reply. Please try again."
      );
    } finally {
      setSending(false);
    }
  }
  async function handleCloseTicket() {
  const confirmed = window.confirm(
    "Are you satisfied with the resolution? Closing this ticket confirms that your issue has been resolved."
  );

  if (!confirmed) return;

  setClosing(true);
  setActionError("");
  setSuccess("");

  try {
    const updatedTicket = await ticketApi.close(id);

    setTicket(updatedTicket);
    setSuccess("Ticket closed successfully.");

    try {
      const updatedComments = await ticketApi.comments(id);
      setComments(updatedComments);
    } catch {
      setActionError(
        "Ticket closed, but the conversation could not refresh. Please reload."
      );
    }

  } catch (err) {
    const detail = err.response?.data?.detail;

    setActionError(
      typeof detail === "string"
        ? detail
        : "Unable to close this ticket. Please try again."
    );
  } finally {
    setClosing(false);
  }
}

  if (loading) {
    return (
      <div className="empty-state" role="status">
        Loading ticket details...
      </div>
    );
  }

  if (error || !ticket) {
    return (
      <div className="ticket-page">
        <Link to={backPath} className="text-link back-link">
          <ArrowLeft size={18} />
          {backLabel}
        </Link>

        <div className="page-error" role="alert">
          {error || "Ticket not found."}
        </div>
      </div>
    );
  }

  return (
    <div className="ticket-page">
      <Link to={backPath} className="text-link back-link">
        <ArrowLeft size={18} />
        {backLabel}
      </Link>

      <div className="page-heading">
        <div>
          <h1>Ticket #{ticket.id}</h1>
          <p>{ticket.subject}</p>
        </div>

                <span
          className={`status-badge ${ticket.status.toLowerCase()}`}
        >
          {ticket.status_display}
        </span>
      </div>

      {success && (
        <div className="page-success" role="status">
          {success}
        </div>
      )}

      {actionError && (
        <div className="page-error" role="alert">
          {actionError}
        </div>
      )}

      <div className="ticket-detail-grid">

        {/* Main ticket information */}

        <div className="ticket-detail-main">
          <section className="content-card">
            <div className="card-heading">
              <h2>Ticket Description</h2>
            </div>

            <div className="detail-card-body">
              <h3>{ticket.subject}</h3>

              <p className="ticket-description">
                {ticket.description}
              </p>

              <p className="detail-muted">
                Created: {formatDate(ticket.created_at)}
              </p>
            </div>
          </section>

          {/* Conversation */}

          <section className="content-card">
            <div className="card-heading">
              <h2>
                <MessageSquare size={19} />
                Conversation
              </h2>
            </div>

            <div className="detail-card-body">
              {comments.length === 0 ? (
                <div className="empty-state">
                  <MessageSquare size={32} />
                  <p>No replies yet.</p>
                </div>
              ) : (
                <div className="conversation-list">
                  {comments.map((comment) => (
                    <article
                      key={comment.id}
                      className={`comment-item ${
                        comment.is_internal
                          ? "internal-comment"
                          : ""
                      }`}
                    >
                      <div className="comment-header">
                        <strong>
                          <User size={16} />
                          {comment.author_name}
                        </strong>

                        <span>
                          {formatDate(comment.created_at)}
                        </span>
                      </div>

                      {comment.is_internal && (
                        <span className="internal-label">
                          Internal note
                        </span>
                      )}

                      <p>{comment.body}</p>
                    </article>
                  ))}
                </div>
              )}

              <form
                className="reply-form"
                onSubmit={handleReply}
              >
                {isCustomer &&
                  ticket.status === "CLOSED" && (
                    <div className="form-notice">
                      Sending a new reply will reopen
                      this ticket.
                    </div>
                  )}

                {actionError && (
                  <div className="page-error" role="alert">
                    {actionError}
                  </div>
                )}

               {!isCustomer && (
  <label className="internal-note-option">
    <input
      type="checkbox"
      checked={isInternal}
      disabled={sending}
      onChange={(e) => setIsInternal(e.target.checked)}
    />
    Internal note — hidden from customers
  </label>
)}

<label htmlFor="ticket-reply">
  {isInternal ? "Write an internal note" : "Write a reply"}
</label>

                <textarea
                  id="ticket-reply"
                  className="form-control"
                  placeholder="Enter your message..."
                  value={reply}
                  onChange={(event) =>
                    setReply(event.target.value)
                  }
                  rows={4}
                  required
                  disabled={sending}
                />

                <div className="form-actions">
                  <button
                    type="submit"
                    className="primary-button"
                    disabled={sending}
                  >
                                     <Send size={17} />
                  {sending
                    ? "Saving..."
                    : isInternal
                       ? "Save Internal Note"
                       : "Send Reply"}
                </button>
              </div>
            </form>
          </div>
        </section>

        <TicketAttachments
          key={ticket.id}
          ticketId={ticket.id}
        />
        <TicketSurvey
           key={`survey-${ticket.id}`}
           ticketId={ticket.id}
           status={ticket.status}
           isCustomer={isCustomer}
        />
      </div>

      {/* Ticket information sidebar */}

        <aside className="ticket-detail-sidebar">
            {["TEAM_LEAD", "ADMIN"].includes(user.role) && (
  <TeamLeadTicketActions
    key={ticket.id}
    ticket={ticket}
    onUpdate={async (updatedTicket) => {
      setTicket(updatedTicket);
      setComments(await ticketApi.comments(id));
    }}
  />
)}
            {user.role === "AGENT" && (
  <AgentTicketActions
    key={ticket.id}
    ticket={ticket}
    onUpdate={async (updatedTicket) => {
      setTicket(updatedTicket);
      setComments(await ticketApi.comments(id));
    }}
  />
)}
            {isCustomer && ticket.status === "RESOLVED" && (
  <section className="content-card">
    <div className="card-heading">
      <h2>Confirm Resolution</h2>
    </div>

    <div className="detail-card-body">
      <p className="resolution-message">
        Your support agent has resolved this ticket.
        If your issue has been fixed, please confirm
        the resolution by closing the ticket.
      </p>

      <button
        type="button"
        className="primary-button close-ticket-button"
        onClick={handleCloseTicket}
        disabled={closing || sending}
      >
        {closing ? "Closing..." : "Close Ticket"}
      </button>
    </div>
  </section>
)}
          <section className="content-card">
            <div className="card-heading">
              <h2>Ticket Information</h2>
            </div>

            <div className="detail-card-body">
              <dl className="detail-list">
                <dt>Status</dt>
                <dd>{ticket.status_display}</dd>

                <dt>Customer</dt>
                <dd>{ticket.customer_name}</dd>

                <dt>Category</dt>
                <dd>
                  {ticket.category_name || "Pending classification"}
                </dd>

                <dt>Priority</dt>
                <dd>{ticket.priority_name || "Pending"}</dd>

                <dt>Assigned Agent</dt>
                <dd>{ticket.agent_name || "Not assigned"}</dd>

                <dt>Last Updated</dt>
                <dd>{formatDate(ticket.updated_at)}</dd>
              </dl>
            </div>
          </section>

          {/* SLA tracking */}

          <section className="content-card">
            <div className="card-heading">
              <h2>
                <Clock size={19} />
                SLA Tracking
              </h2>
            </div>

            <div className="detail-card-body">
              {!ticket.response_due_at ? (
                <p className="detail-muted">
                  SLA deadlines will be available
                  after ticket classification.
                </p>
              ) : (
                <>
                  <dl className="detail-list">
                    <dt>Response Deadline</dt>
                    <dd>
                      {formatDate(ticket.response_due_at)}
                    </dd>

                    <dt>Resolution Deadline</dt>
                    <dd>
                      {formatDate(ticket.resolution_due_at)}
                    </dd>

                    <dt>Acknowledged At</dt>
                    <dd>
                      {formatDate(ticket.acknowledged_at)}
                    </dd>

                    <dt>Resolved At</dt>
                    <dd>
                      {formatDate(ticket.resolved_at)}
                    </dd>
                  </dl>

                  {ticket.sla_breached ? (
                    <div className="sla-alert breached">
                      <AlertCircle size={18} />
                      SLA breached
                    </div>
                  ) : (
                    <div className="sla-alert on-track">
                      No SLA breach
                    </div>
                  )}
                </>
              )}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}