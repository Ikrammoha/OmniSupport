import { useEffect, useState } from "react";
import { Star, Send } from "lucide-react";
import { ticketApi } from "../api/tickets";

export default function TicketSurvey({
  ticketId,
  status,
  isCustomer,
}) {
  const [survey, setSurvey] = useState(null);
  const [rating, setRating] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const ratingLabels = {
    1: "Very Poor",
    2: "Poor",
    3: "Average",
    4: "Good",
    5: "Excellent",
  };

  useEffect(() => {
    let cancelled = false;

    async function loadSurvey() {
      setLoading(true);
      setError("");

      try {
        const data = await ticketApi.getSurvey(ticketId);

        if (!cancelled) {
          setSurvey(data);
        }
      } catch {
        if (!cancelled) {
          setError("Unable to load satisfaction survey.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadSurvey();

    return () => {
      cancelled = true;
    };
  }, [ticketId]);

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (rating < 1 || rating > 5) {
      setError("Please select a satisfaction rating.");
      return;
    }

    setSubmitting(true);

    try {
      const data = await ticketApi.submitSurvey(ticketId, {
        rating,
        feedback: feedback.trim(),
      });

      setSurvey(data);
      setSuccess("Thank you for your feedback!");
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to submit feedback. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (!survey && status !== "CLOSED" && !error) {
    return null;
  }

  return (
    <section className="content-card">
      <div className="card-heading">
        <h2>
          <Star size={19} />
          Customer Satisfaction
        </h2>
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
          <p role="status">Loading survey...</p>
        ) : survey ? (
          <div className="survey-result">
            <div
              className="rating-stars"
              aria-label={`${survey.rating} out of 5 stars`}
            >
              {[1, 2, 3, 4, 5].map((value) => (
                <Star
                  key={value}
                  size={26}
                  className={
                    value <= survey.rating
                      ? "star-selected"
                      : "star-unselected"
                  }
                  fill={
                    value <= survey.rating
                      ? "currentColor"
                      : "none"
                  }
                />
              ))}
            </div>

            <h3>
              {survey.rating}/5 — {survey.rating_display}
            </h3>

            <p className="survey-feedback">
              {survey.feedback || "No written feedback."}
            </p>

            <p className="detail-muted">
              Submitted:{" "}
              {new Date(survey.created_at).toLocaleString()}
            </p>
          </div>
        ) : isCustomer && status === "CLOSED" && !error ? (
          <form
            className="survey-form"
            onSubmit={handleSubmit}
          >
            <h3>How was your support experience?</h3>

            <p className="detail-muted">
              Your feedback helps us improve our service.
            </p>

            <div
              className="rating-stars"
              role="group"
              aria-label="Satisfaction rating"
            >
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  className={`rating-button ${
                    value <= rating
                      ? "star-selected"
                      : "star-unselected"
                  }`}
                  onClick={() => setRating(value)}
                  aria-label={`${value} stars: ${ratingLabels[value]}`}
                  aria-pressed={rating === value}
                  disabled={submitting}
                >
                  <Star
                    size={32}
                    fill={
                      value <= rating
                        ? "currentColor"
                        : "none"
                    }
                  />
                </button>
              ))}
            </div>

            <p className="rating-label">
              {rating
                ? ratingLabels[rating]
                : "Select your rating"}
            </p>

            <label htmlFor="survey-feedback">
              Additional feedback (optional)
            </label>

            <textarea
              id="survey-feedback"
              className="form-control"
              value={feedback}
              onChange={(event) =>
                setFeedback(event.target.value)
              }
              placeholder="Tell us about your experience..."
              maxLength={2000}
              rows={4}
              disabled={submitting}
            />

            <p className="detail-muted">
              {feedback.length}/2000 characters
            </p>

            <div className="form-actions">
              <button
                type="submit"
                className="primary-button"
                disabled={!rating || submitting}
              >
                <Send size={17} />

                {submitting
                  ? "Submitting..."
                  : "Submit Feedback"}
              </button>
            </div>
          </form>
        ) : !error ? (
          <p className="detail-muted">
            No customer feedback submitted yet.
          </p>
        ) : null}
      </div>
    </section>
  );
}