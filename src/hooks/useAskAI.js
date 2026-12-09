import { useCallback, useEffect, useRef, useState } from "react";
import { fetchRecommendations } from "../services/recommendService.js";
import { normalizeQuery } from "../utils/recommendLimits.js";

/**
 * Ask AI request state, kept outside the panel so the single discovery input
 * can start a request and the panel can stay mounted while it is hidden.
 *
 * A request starts only from an explicit submit. Old responses cannot replace
 * newer ones: every request has a sequence number, and a cancelled request
 * cannot write state.
 */
export function useAskAI() {
  const [status, setStatus] = useState("idle"); // idle | loading | done | error
  const [error, setError] = useState("");
  const [picks, setPicks] = useState([]);
  const [submittedQuery, setSubmittedQuery] = useState("");
  const [pendingQuery, setPendingQuery] = useState("");
  const controllerRef = useRef(null);
  const seqRef = useRef(0);
  const submittedRef = useRef("");

  useEffect(() => () => controllerRef.current?.abort(), []);

  const cancel = useCallback(() => {
    seqRef.current += 1;
    controllerRef.current?.abort();
    controllerRef.current = null;
    setPendingQuery("");
    setStatus(submittedRef.current ? "done" : "idle");
  }, []);

  const submit = useCallback(async (text) => {
    const prepared = normalizeQuery(text);
    if (!prepared.ok) {
      setError(prepared.error);
      setPendingQuery("");
      setStatus("error");
      return;
    }
    seqRef.current += 1;
    const seq = seqRef.current;
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setPendingQuery(prepared.query);
    setStatus("loading");
    setError("");
    try {
      const { picks: next } = await fetchRecommendations(prepared.query, controller.signal);
      if (seqRef.current !== seq) return;
      setPicks(next);
      submittedRef.current = prepared.query;
      setSubmittedQuery(prepared.query);
      setPendingQuery("");
      setStatus("done");
    } catch (err) {
      if (seqRef.current !== seq) return;
      if (err?.name === "AbortError") return;
      setPicks([]);
      submittedRef.current = prepared.query;
      setSubmittedQuery(prepared.query);
      setPendingQuery("");
      setError(err?.message || "Something went wrong. Please try again.");
      setStatus("error");
    }
  }, []);

  const retry = useCallback(() => {
    if (submittedQuery) submit(submittedQuery);
  }, [submit, submittedQuery]);

  const clear = useCallback(() => {
    seqRef.current += 1;
    controllerRef.current?.abort();
    controllerRef.current = null;
    setPicks([]);
    setError("");
    setPendingQuery("");
    submittedRef.current = "";
    setSubmittedQuery("");
    setStatus("idle");
  }, []);

  return { status, error, picks, submittedQuery, pendingQuery, submit, retry, cancel, clear };
}
