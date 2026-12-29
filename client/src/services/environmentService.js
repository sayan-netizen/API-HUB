import api from "./api";

/**
 * Strips plaintext secret variable values defensively before sending to the backend.
 * Secret values stay strictly in memory inside EnvironmentContext.
 */
function sanitizeVariablesPayload(variables = []) {
  return variables.map((v) => ({
    key: String(v.key || "").trim(),
    value: v.isSecret ? "" : String(v.value ?? ""),
    enabled: Boolean(v.enabled ?? true),
    isSecret: Boolean(v.isSecret),
  }));
}

export const environmentService = {
  async list() {
    const { data } = await api.get("/api/environments");
    return data.data;
  },

  async getById(id) {
    const { data } = await api.get(`/api/environments/${id}`);
    return data.data;
  },

  async create({ name, variables = [] }) {
    const { data } = await api.post("/api/environments", {
      name,
      variables: sanitizeVariablesPayload(variables),
    });
    return data.data;
  },

  async update(id, { name, variables }) {
    const payload = {};
    if (name !== undefined) payload.name = name;
    if (variables !== undefined) {
      payload.variables = sanitizeVariablesPayload(variables);
    }
    const { data } = await api.put(`/api/environments/${id}`, payload);
    return data.data;
  },

  async duplicate(id) {
    const { data } = await api.post(`/api/environments/${id}/duplicate`);
    return data.data;
  },

  async remove(id) {
    const { data } = await api.delete(`/api/environments/${id}`);
    return data.data;
  },
};
