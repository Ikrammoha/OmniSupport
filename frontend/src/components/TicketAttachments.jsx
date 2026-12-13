import { useEffect, useRef, useState } from "react";
import {
  Paperclip,
  Upload,
  Download,
  FileText,
} from "lucide-react";

import { ticketApi } from "../api/tickets";

export default function TicketAttachments({ ticketId }) {
  const [attachments, setAttachments] = useState([]);
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [downloading, setDownloading] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fileInput = useRef(null);

  useEffect(() => {
    let cancelled = false;

    async function loadAttachments() {
      setLoading(true);
      setError("");

      try {
        const data = await ticketApi.attachments(ticketId);

        if (!cancelled) {
          setAttachments(data);
        }
      } catch {
        if (!cancelled) {
          setError("Unable to load attachments.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadAttachments();

    return () => {
      cancelled = true;
    };
  }, [ticketId]);

  function handleFileChange(event) {
    setError("");
    setSuccess("");

    const selectedFile = event.target.files[0];

    setFile(null);

    if (!selectedFile) return;

    const allowedExtensions = [
      "pdf",
      "png",
      "jpg",
      "jpeg",
    ];

    const extension = selectedFile.name
      .split(".")
      .pop()
      .toLowerCase();

    if (!allowedExtensions.includes(extension)) {
      setError("Only PDF, PNG and JPEG files are allowed.");
      event.target.value = "";
      return;
    }

    if (selectedFile.size > 5 * 1024 * 1024) {
      setError("The maximum file size is 5 MB.");
      event.target.value = "";
      return;
    }

    if (selectedFile.size === 0) {
      setError("Empty files are not allowed.");
      event.target.value = "";
      return;
    }

    setFile(selectedFile);
  }

  async function handleUpload(event) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!file) {
      setError("Please select a file.");
      return;
    }

    setUploading(true);

    try {
      const attachment = await ticketApi.uploadAttachment(
        ticketId,
        file
      );

      setAttachments((previous) => [
        attachment,
        ...previous,
      ]);

      setFile(null);

      if (fileInput.current) {
        fileInput.current.value = "";
      }

      setSuccess("Attachment uploaded successfully.");
    } catch (err) {
      const message = err.response?.data?.file;

      setError(
        Array.isArray(message)
          ? message.join(" ")
          : typeof message === "string"
            ? message
            : "Unable to upload attachment."
      );
    } finally {
      setUploading(false);
    }
  }

  async function handleDownload(attachment) {
    setError("");
    setSuccess("");
    setDownloading(attachment.id);

    try {
      const blob = await ticketApi.downloadAttachment(
        ticketId,
        attachment.id
      );

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = attachment.original_name;

      document.body.appendChild(link);
      link.click();
      link.remove();

      setTimeout(() => URL.revokeObjectURL(url), 1000);

      setSuccess("Attachment download started.");
    } catch {
      setError("Unable to download attachment.");
    } finally {
      setDownloading(null);
    }
  }

  return (
    <section className="content-card">
      <div className="card-heading">
        <h2>
          <Paperclip size={19} />
          Attachments ({attachments.length})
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
          <p role="status">Loading attachments...</p>
        ) : attachments.length === 0 ? (
          <div className="empty-state">
            <Paperclip size={30} />
            <p>No attachments uploaded yet.</p>
          </div>
        ) : (
          <div className="attachment-list">
            {attachments.map((attachment) => (
              <div
                className="attachment-item"
                key={attachment.id}
              >
                <div className="attachment-icon">
                  <FileText size={24} />
                </div>

                <div className="attachment-info">
                  <strong>
                    {attachment.original_name}
                  </strong>

                  <p className="detail-muted">
                    Uploaded by {attachment.uploaded_by_name}
                  </p>

                  <p className="detail-muted">
                    {new Date(
                      attachment.uploaded_at
                    ).toLocaleString()}
                  </p>
                </div>

                <button
                  type="button"
                  className="secondary-button"
                  onClick={() =>
                    handleDownload(attachment)
                  }
                  disabled={downloading !== null}
                >
                  <Download size={16} />

                  {downloading === attachment.id
                    ? "Downloading..."
                    : "Download"}
                </button>
              </div>
            ))}
          </div>
        )}

        <form
          className="attachment-form"
          onSubmit={handleUpload}
        >
          <label htmlFor="attachment-file">
            Upload a file
          </label>

          <input
            ref={fileInput}
            id="attachment-file"
            type="file"
            className="form-control"
            accept=".pdf,.png,.jpg,.jpeg"
            onChange={handleFileChange}
            disabled={uploading || loading}
          />

          <p className="detail-muted">
            Supported formats: PDF, PNG and JPEG.
            Maximum size: 5 MB.
          </p>

          <div className="form-actions">
            <button
              type="submit"
              className="primary-button"
              disabled={!file || uploading || loading}
            >
              <Upload size={17} />

              {uploading
                ? "Uploading..."
                : "Upload Attachment"}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}