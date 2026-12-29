import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { environmentService } from "../services/environmentService";
import { useAuth } from "./AuthContext";

const EnvironmentContext = createContext(null);

/**
 * Manages persisted user environments and active environment selection.
 *
 * Security rule:
 * - Non-secret variables persist to MongoDB via `/api/environments`.
 * - Secret variable values are stored STRICTLY in React memory (`secretValues`)
 *   and never written to MongoDB, localStorage, sessionStorage, or request history.
 */
export function EnvironmentProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [environments, setEnvironments] = useState([]);
  const [activeEnvironmentId, setActiveEnvironmentId] = useState(null);
  const [secretValues, setSecretValues] = useState({});
  const [isLoading, setIsLoading] = useState(false);

  const loadEnvironments = useCallback(async () => {
    if (!isAuthenticated) {
      setEnvironments([]);
      setActiveEnvironmentId(null);
      setSecretValues({});
      return;
    }

    setIsLoading(true);
    try {
      const list = await environmentService.list();
      setEnvironments(list);
      setActiveEnvironmentId((prev) =>
        prev && list.some((e) => e._id === prev) ? prev : list[0]?._id || null
      );
    } catch {
      // Quietly handle initial load failure
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    loadEnvironments();
  }, [loadEnvironments]);

  const setSecretValue = useCallback((envId, key, value) => {
    if (!envId || !key) return;
    setSecretValues((prev) => ({
      ...prev,
      [envId]: {
        ...(prev[envId] || {}),
        [key]: value,
      },
    }));
  }, []);

  const getSecretMap = useCallback(
    (envId) => (envId ? secretValues[envId] || {} : {}),
    [secretValues]
  );

  const createEnvironment = useCallback(async ({ name, variables = [] }) => {
    const created = await environmentService.create({ name, variables });
    setEnvironments((prev) => [created, ...prev]);
    setActiveEnvironmentId((prev) => prev || created._id);
    return created;
  }, []);

  const updateEnvironment = useCallback(async (id, payload) => {
    const updated = await environmentService.update(id, payload);
    setEnvironments((prev) => prev.map((e) => (e._id === id ? updated : e)));
    return updated;
  }, []);

  const duplicateEnvironment = useCallback(async (id) => {
    const copy = await environmentService.duplicate(id);
    setEnvironments((prev) => [copy, ...prev]);
    return copy;
  }, []);

  const deleteEnvironment = useCallback(async (id) => {
    await environmentService.remove(id);
    setEnvironments((prev) => {
      const next = prev.filter((e) => e._id !== id);
      setActiveEnvironmentId((current) =>
        current === id ? next[0]?._id || null : current
      );
      return next;
    });
    setSecretValues((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }, []);

  const activeEnvironment = useMemo(
    () => environments.find((e) => e._id === activeEnvironmentId) || null,
    [environments, activeEnvironmentId]
  );

  const activeSecrets = useMemo(
    () => (activeEnvironmentId ? secretValues[activeEnvironmentId] || {} : {}),
    [activeEnvironmentId, secretValues]
  );

  return (
    <EnvironmentContext.Provider
      value={{
        environments,
        activeEnvironmentId,
        activeEnvironment,
        activeSecrets,
        setActiveEnvironmentId,
        setSecretValue,
        getSecretMap,
        isLoading,
        loadEnvironments,
        createEnvironment,
        updateEnvironment,
        duplicateEnvironment,
        deleteEnvironment,
      }}
    >
      {children}
    </EnvironmentContext.Provider>
  );
}

export function useEnvironments() {
  const ctx = useContext(EnvironmentContext);
  if (!ctx) {
    throw new Error("useEnvironments must be used within an EnvironmentProvider");
  }
  return ctx;
}
