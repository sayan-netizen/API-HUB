import api from "./api";

export const collectionService = {
  async list({ search, sort } = {}) {
    const params = {};
    if (search) params.search = search;
    if (sort) params.sort = sort;
    const { data } = await api.get("/api/collections", { params });
    return data.data;
  },

  async getById(id) {
    const { data } = await api.get(`/api/collections/${id}`);
    return data.data;
  },

  async create(payload) {
    const { data } = await api.post("/api/collections", {
      name: payload.name,
      description: payload.description || "",
    });
    return data.data;
  },

  async update(id, payload) {
    const { data } = await api.put(`/api/collections/${id}`, payload);
    return data.data;
  },

  async remove(id, { deleteRequests = false } = {}) {
    const params = deleteRequests ? { deleteRequests: "true" } : undefined;
    const { data } = await api.delete(`/api/collections/${id}`, { params });
    return data.data;
  },
};
