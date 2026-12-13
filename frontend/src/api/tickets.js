import api from "./client";

async function fetchAllPages(endpoint) {
  let page = 1;
  let results = [];

  while (true) {
    const response = await api.get(endpoint, {
      params: { page },
    });

    results = [...results, ...response.data.results];

    if (!response.data.next) {
      return results;
    }

    page += 1;
  }
}

export const ticketApi = {
    async categories() {
    return fetchAllPages("categories/");
  },

  async priorities() {
    return fetchAllPages("priorities/");
  },

  async agents() {
    return fetchAllPages("auth/agents/");
  },

  async classify(id, category, priority) {
    const response = await api.post(
      `tickets/${id}/classify/`,
      { category, priority }
    );
    return response.data;
  },

  async assign(id, agent) {
    const response = await api.post(
      `tickets/${id}/assign/`,
      { agent }
    );
    return response.data;
  },

  async escalate(id) {
    const response = await api.post(
      `tickets/${id}/escalate/`
    );
    return response.data;
  },
    // Acknowledge a ticket
  async acknowledge(id) {
    const response = await api.post(
      `tickets/${id}/acknowledge/`
    );
    return response.data;
  },

  // Start troubleshooting
  async startWork(id) {
    const response = await api.post(
      `tickets/${id}/start-work/`
    );
    return response.data;
  },

  // Resolve a ticket
  async resolve(id, resolution) {
    const response = await api.post(
      `tickets/${id}/resolve/`,
      { resolution }
    );
    return response.data;
  },
  // List tickets
  async list(params = {}) {
    const response = await api.get("tickets/", { params });
    return response.data;
  },

  // Retrieve one ticket
  async retrieve(id) {
    const response = await api.get(`tickets/${id}/`);
    return response.data;
  },

  // Create a ticket
  async create(data) {
    const response = await api.post("tickets/", data);
    return response.data;
  },

  // Retrieve ticket comments
  async comments(id) {
    return fetchAllPages(`tickets/${id}/comments/`);
  },

  // Send a reply or internal note
  async reply(id, body, isInternal = false) {
    const response = await api.post(
      `tickets/${id}/comments/`,
      {
        body,
        is_internal: isInternal,
      }
    );

    return response.data;
  },

  // Retrieve attachments
  async attachments(id) {
    return fetchAllPages(`tickets/${id}/attachments/`);
  },

  // Upload an attachment
  async uploadAttachment(id, file) {
    const formData = new FormData();
    formData.append("file", file);

    const response = await api.post(
      `tickets/${id}/attachments/`,
      formData
    );

    return response.data;
  },

  // Download an attachment
  async downloadAttachment(id, attachmentId) {
    const response = await api.get(
      `tickets/${id}/attachments/${attachmentId}/download/`,
      {
        responseType: "blob",
      }
    );

    return response.data;
  },

  // Close a resolved ticket
  async close(id) {
    const response = await api.post(
      `tickets/${id}/close/`
    );

    return response.data;
  },

  // Retrieve a satisfaction survey
  async getSurvey(id) {
    try {
      const response = await api.get(
        `tickets/${id}/survey/`
      );

      return response.data;
    } catch (error) {
      if (error.response?.status === 404) {
        return null;
      }

      throw error;
    }
  },

  // Submit a satisfaction survey
  async submitSurvey(id, data) {
    const response = await api.post(
      `tickets/${id}/survey/`,
      data
    );

    return response.data;
  },
};