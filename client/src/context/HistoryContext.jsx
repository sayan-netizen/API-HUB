import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import {
  clearRequestHistory,
  loadRequestHistory,
  saveRequestHistory,
} from "../utils/historyStorage";
import { historyService } from "../services/historyService";
import { useAuth } from "./AuthContext";

const HistoryContext = createContext(null);

/**
 * Manages request history across Dashboard, History, and Request Desk.
 * Syncs metadata only with the Express/MongoDB backend when authenticated via HttpOnly cookie.
 * Never stores credentials or sensitive headers.
 */
export function HistoryProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [history, setHistory] = useState(() => loadRequestHistory());
  const [syncError, setSyncError] = useState(null);

  const loadFromBackend = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const serverEntries = await historyService.list();
      const normalized = serverEntries.map((item) => ({
        id: item._id,
        method: item.method,
        url: item.url,
        name: `${item.method} Request`,
        timestamp: item.timestamp,
        status: item.statusCode,
        statusText: "",
        duration: item.responseTime,
      }));
      setHistory(normalized);
      saveRequestHistory(normalized);
      setSyncError(null);
    } catch (err) {
      setSyncError(err?.response?.data?.error || "Unable to sync history from server.");
    }
  }, [isAuthenticated]);

  const prevAuthRef = useRef(isAuthenticated);

  useEffect(() => {
    if (isAuthenticated) {
      loadFromBackend();
    } else if (prevAuthRef.current) {
      // Clear previous user's history from memory and localStorage on logout
      setHistory([]);
      clearRequestHistory();
      setSyncError(null);
    }
    prevAuthRef.current = isAuthenticated;
  }, [isAuthenticated, loadFromBackend]);

  const addHistoryEntry = useCallback(
    (entry) => {
      setHistory((prev) => {
        const next = [entry, ...prev].slice(0, 50);
        saveRequestHistory(next);
        return next;
      });

      if (isAuthenticated) {
        historyService
          .record({
            method: entry.method,
            url: entry.url,
            statusCode: entry.status,
            responseTime: entry.duration,
            timestamp: entry.timestamp,
          })
          .then((saved) => {
            if (!saved?._id) return;
            setHistory((prev) => {
              const next = prev.map((item) =>
                item.id === entry.id ? { ...item, id: saved._id } : item
              );
              saveRequestHistory(next);
              return next;
            });
          })
          .catch(() => {
            setSyncError("History saved locally, but failed to sync to MongoDB.");
          });
      }
    },
    [isAuthenticated]
  );

  const clearHistory = useCallback(() => {
    setHistory([]);
    clearRequestHistory();

    if (isAuthenticated) {
      historyService.clear().catch(() => {
        setSyncError("Cleared locally, but failed to clear server history.");
      });
    }
  }, [isAuthenticated]);

  const deleteHistoryEntry = useCallback(
    (id) => {
      setHistory((prev) => {
        const next = prev.filter((item) => item.id !== id);
        saveRequestHistory(next);
        return next;
      });

      if (isAuthenticated && id && /^[a-f\d]{24}$/i.test(id)) {
        historyService.remove(id).catch(() => {
          setSyncError("Removed locally, but failed to delete entry from server.");
        });
      }
    },
    [isAuthenticated]
  );

  return (
    <HistoryContext.Provider
      value={{
        history,
        syncError,
        addHistoryEntry,
        clearHistory,
        deleteHistoryEntry,
        loadFromBackend,
      }}
    >
      {children}
    </HistoryContext.Provider>
  );
}

export function useHistory() {
  const ctx = useContext(HistoryContext);
  if (!ctx) {
    throw new Error("useHistory must be used within a HistoryProvider");
  }
  return ctx;
}
