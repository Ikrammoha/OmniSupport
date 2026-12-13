import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Send, LoaderCircle } from "lucide-react";

import { ticketApi } from "../../api/tickets";
import "../../styles/tickets.css";

export default function CreateTicket() {
  const navigate = useNavigate();

  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});

  async function handleSubmit(event) {
    event.preventDefault();
    setErrors({});

    const validationErrors = {};

    if (subject.trim().length < 5) {
      validationErrors.subject =
        "Subject must contain at least 5 characters.";
    }

    if (description.trim().length < 10) {
      validationErrors.description =
        "Description must contain at least 10 characters.";
    }

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);

    try {
      const ticket = await ticketApi.create({
        subject: subject.trim(),
        description: description.trim(),
      });

      navigate("/customer/dashboard", {
        state: {
          message: `Ticket #${ticket.id} created successfully.`,
        },
      });
    } catch (error) {
      const data = error.response?.data;

      setErrors({
        subject: data?.subject?.[0],
        description: data?.description?.[0],
        general: "Unable to create ticket. Please check your details and try again.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="ticket-page">
      <div className="page-heading">
        <div>
          <Link
            to="/customer/dashboard"
            className="text-link back-link"
          >
            <ArrowLeft size={16} />
            Back to Dashboard
          </Link>

          <h1>Create Support Ticket</h1>

          <p>
            Describe your issue so our support team can assist you.
          </p>
        </div>
      </div>

      <section className="content-card ticket-form-card">
        <div className="card-heading">
          <h2>Ticket Information</h2>
        </div>

        <form
          className="ticket-form"
          onSubmit={handleSubmit}
        >
          {errors.general && (
            <div className="page-error" role="alert">
              {errors.general}
            </div>
          )}

          <div className="form-group">
            <label htmlFor="subject">
              Subject *
            </label>

            <input
              id="subject"
              className="form-control"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Briefly describe your issue"
              maxLength={200}
              required
              disabled={submitting}
              aria-invalid={Boolean(errors.subject)}
            />

            {errors.subject && (
              <p className="field-error" role="alert">
                {errors.subject}
              </p>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="description">
              Description *
            </label>

            <textarea
              id="description"
              className="form-control"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Provide details about the problem..."
              rows={7}
              required
              disabled={submitting}
              aria-invalid={Boolean(errors.description)}
            />

            {errors.description && (
              <p className="field-error" role="alert">
                {errors.description}
              </p>
            )}
          </div>

          <div className="form-notice">
            Our support team will review your request,
            determine its category and priority, and assign
            an appropriate support agent.
          </div>

          <div className="form-actions">
            <Link
              to="/customer/dashboard"
              className="secondary-button"
            >
              Cancel
            </Link>

            <button
              type="submit"
              className="primary-button"
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <LoaderCircle
                    size={18}
                    className="spinner"
                  />
                  Submitting...
                </>
              ) : (
                <>
                  <Send size={18} />
                  Submit Ticket
                </>
              )}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}