import api from "./api";

/**
 * Service for persisting non-sensitive RequestHistory metadata on the backend.
 * Never sends headers, auth tokens, API keys, passwords, or bodies.
 */
export const historyService = {
  async list({ method, limit = 50 } = {}) {
    const params = { limit };
    if (method && method !== "ALL") params.method = method;
    const { data } = await api.get("/api/history", { params });
    return data.data;
  },

  async record({ method, url, statusCode, responseTime, timestamp }) {
    const { data } = await api.post("/api/history", {
      method,
      url,
      statusCode,
      responseTime,
      timestamp,
    });
    return data.data;
  },

  async clear() {
    const { data } = await api.delete("/api/history");
    return data.data;
  },

  async remove(id) {
    const { data } = await api.delete(`/api/history/${id}`);
    return data.data;
  },
};
