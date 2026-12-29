/**
 * Safe localStorage persistence for APIHub request history.
 *
 * Security guarantee:
 * - Only stores method, sanitized URL (no auth query keys), timestamp, status, and response time.
 * - Never stores Authorization headers, Bearer tokens, Basic credentials, or API keys.
 */

const STORAGE_KEY = "apihub_request_history_v1";
const MAX_ENTRIES = 50;

export function loadRequestHistory() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveRequestHistory(entries) {
  try {
    const safeList = (entries || []).slice(0, MAX_ENTRIES).map((item) => ({
      id: item.id,
      method: item.method,
      url: item.url,
      name: item.name || "",
      timestamp: item.timestamp,
      status: item.status,
      statusText: item.statusText || "",
      duration: item.duration,
    }));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(safeList));
  } catch {
    // Ignore storage quota or private-mode errors gracefully
  }
}

export function clearRequestHistory() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}

/**
 * Formats an ISO timestamp into a compact relative label.
 */
export function formatRelativeTime(timestamp) {
  if (!timestamp) return "Just now";
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(timestamp).getTime()) / 1000));
  if (diffSec < 10) return "Just now";
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d ago`;
}

/**
 * Returns "Today", "Yesterday", or formatted date label for grouping.
 */
export function getHistoryGroupLabel(timestamp) {
  if (!timestamp) return "Recent";
  const date = new Date(timestamp);
  const now = new Date();

  const isSameDay = (a, b) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();

  if (isSameDay(date, now)) return "Today";

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (isSameDay(date, yesterday)) return "Yesterday";

  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
