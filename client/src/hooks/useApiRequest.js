import { useCallback, useEffect, useRef, useState } from "react";
import { executeRequest } from "../services/requestService";

/**
 * React hook managing the full lifecycle of a browser HTTP request:
 * idle | loading | success | http-error | network-error | invalid-url | invalid-json | aborted
 */
export function useApiRequest({ onHistoryAdd } = {}) {
  const [status, setStatus] = useState("idle");
  const [response, setResponse] = useState(null);
  const [error, setError] = useState(null);
  const [errorDetails, setErrorDetails] = useState(null);
  const abortControllerRef = useRef(null);

  // Cancel any in-flight request if the hook unmounts
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const cancel = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
  }, []);

  const reset = useCallback(() => {
    cancel();
    setStatus("idle");
    setResponse(null);
    setError(null);
    setErrorDetails(null);
  }, [cancel]);

  const send = useCallback(
    async ({ method, url, params, headers, body, auth, name }) => {
      // Prevent accidental duplicate submissions
      if (abortControllerRef.current) return;

      const controller = new AbortController();
      abortControllerRef.current = controller;

      setStatus("loading");
      setError(null);
      setErrorDetails(null);
      setResponse(null);

      const result = await executeRequest({
        method,
        url,
        params,
        headers,
        body,
        auth,
        signal: controller.signal,
      });

      // Only clear ref if it still belongs to this request
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }

      if (result.outcome === "success" || result.outcome === "http-error") {
        setStatus(result.outcome);
        setResponse(result.response);

        if (onHistoryAdd) {
          onHistoryAdd({
            id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            method: method.toUpperCase(),
            url: result.sanitizedUrl,
            name: name || "",
            timestamp: new Date().toISOString(),
            status: result.response.status,
            statusText: result.response.statusText,
            duration: result.response.duration,
          });
        }
        return result;
      }

      setStatus(result.outcome);
      setError(result.error || "Request failed.");
      setErrorDetails(result.details || null);
      return result;
    },
    [onHistoryAdd]
  );

  return {
    status,
    isLoading: status === "loading",
    response,
    error,
    errorDetails,
    send,
    cancel,
    reset,
  };
}
