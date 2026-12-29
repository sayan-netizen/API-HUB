import axios from "axios";

/**
 * Centralized Axios client for the APIHub Express backend.
 * Uses HttpOnly cookies (`withCredentials: true`) for session persistence.
 * Never stores authentication tokens in localStorage or sessionStorage.
 */
const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:5000",
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 10000,
});

/**
 * Extracts a consistent, user-friendly error message from an Axios failure.
 */
export function extractApiError(err, fallback = "Unable to reach the APIHub server.") {
  if (err?.response?.data?.error) {
    return err.response.data.error;
  }
  if (err?.response?.status === 401) {
    return "Authentication required. Please sign in to continue.";
  }
  if (err?.code === "ERR_NETWORK") {
    return "Backend server is unreachable. Start the Express server on port 5000.";
  }
  return err?.message || fallback;
}

export function checkBackendHealth() {
  return api.get("/api/health").then((res) => res.data);
}

export default api;
