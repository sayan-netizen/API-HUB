import api from "./api";

export const docService = {
  async list() {
    const { data } = await api.get("/api/docs");
    return data.data;
  },

  async getById(id) {
    const { data } = await api.get(`/api/docs/${id}`);
    return data.data;
  },

  async create(payload) {
    const { data } = await api.post("/api/docs", payload);
    return data.data;
  },

  async update(id, payload) {
    const { data } = await api.put(`/api/docs/${id}`, payload);
    return data.data;
  },

  async remove(id) {
    const { data } = await api.delete(`/api/docs/${id}`);
    return data.data;
  },

  async enableShare(id) {
    const { data } = await api.post(`/api/docs/${id}/share`);
    return data.data;
  },

  async revokeShare(id) {
    const { data } = await api.delete(`/api/docs/${id}/share`);
    return data.data;
  },

  async getPublicByToken(token) {
    const { data } = await api.get(`/api/docs/public/${encodeURIComponent(token)}`);
    return data.data;
  },
};
