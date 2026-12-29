import api from "./api";

/**
 * Service for persisting and managing SavedRequest documents on the backend.
 * Plaintext auth secrets are stripped defensively on both client and server.
 */
function stripSensitiveAuth(auth) {
  if (!auth) return { type: "none", apiKeyName: "", apiKeyIn: "header" };
  return {
    type: auth.type || "none",
    apiKeyName: auth.type === "apikey" ? auth.apiKeyName || "" : "",
    apiKeyIn: auth.type === "apikey" ? auth.apiKeyIn || "header" : "header",
  };
}

export const savedRequestService = {
  async list({ collectionId, method, search, sort } = {}) {
    const params = {};
    if (collectionId !== undefined) params.collectionId = collectionId === null ? "null" : collectionId;
    if (method && method !== "ALL") params.method = method;
    if (search) params.search = search;
    if (sort) params.sort = sort;
    const { data } = await api.get("/api/requests", { params });
    return data.data;
  },

  async getById(id) {
    const { data } = await api.get(`/api/requests/${id}`);
    return data.data;
  },

  async create(payload) {
    const { data } = await api.post("/api/requests", {
      name: payload.name,
      method: payload.method,
      url: payload.url,
      params: payload.params || [],
      headers: payload.headers || [],
      body: payload.body || "",
      tests: payload.tests || "",
      auth: stripSensitiveAuth(payload.auth),
      collectionId: payload.collectionId || null,
    });
    return data.data;
  },

  async update(id, payload) {
    const body = { ...payload };
    if (body.auth) {
      body.auth = stripSensitiveAuth(body.auth);
    }
    const { data } = await api.put(`/api/requests/${id}`, body);
    return data.data;
  },

  async duplicate(id) {
    const { data } = await api.post(`/api/requests/${id}/duplicate`);
    return data.data;
  },

  async move(id, collectionId) {
    const { data } = await api.patch(`/api/requests/${id}/move`, {
      collectionId: collectionId || null,
    });
    return data.data;
  },

  async remove(id) {
    const { data } = await api.delete(`/api/requests/${id}`);
    return data.data;
  },
};
