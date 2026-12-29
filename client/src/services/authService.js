import api from "./api";

export const authService = {
  async register({ fullName, username, email, password, confirmPassword }) {
    const { data } = await api.post("/api/auth/register", {
      fullName,
      username,
      email,
      password,
      confirmPassword,
    });
    return data.data.user;
  },

  async login({ email, password, rememberMe }) {
    const { data } = await api.post("/api/auth/login", {
      email,
      password,
      rememberMe,
    });
    return data.data.user;
  },

  async logout() {
    await api.post("/api/auth/logout");
  },

  async getSession() {
    const { data } = await api.get("/api/auth/session");
    return data.data?.user || null;
  },

  async me() {
    const { data } = await api.get("/api/auth/me");
    return data.data.user;
  },
};
