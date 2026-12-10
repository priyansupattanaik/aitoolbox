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
  const [outcome, setOutcome] = useState("");
  const [refine, setRefine] = useState(null);
  const [errorOutcome, setErrorOutcome] = useState("");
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
    setErrorOutcome("");
    try {
      const next = await fetchRecommendations(prepared.query, controller.signal);
      if (seqRef.current !== seq) return;
      setPicks(next.picks);
      setOutcome(next.outcome || (next.picks.length ? "recommended" : "no-match"));
      setRefine(next.refine || null);
      setErrorOutcome("");
      submittedRef.current = prepared.query;
      setSubmittedQuery(prepared.query);
      setPendingQuery("");
      setStatus("done");
    } catch (err) {
      if (seqRef.current !== seq) return;
      if (err?.name === "AbortError") return;
      setPicks([]);
      setOutcome("");
      setRefine(null);
      setErrorOutcome(err?.outcome || "provider-unavailable");
      submittedRef.current = prepared.query;
      setSubmittedQuery(prepared.query);
      setPendingQuery("");
      setError(err?.message || "Something went wrong. Please try again.");
      setStatus("error");
    }
  }, []);

  /** A broad request asks one question instead of spending an AI call. */
  const refineWith = useCallback((text, nextRefine) => {
    seqRef.current += 1;
    controllerRef.current?.abort();
    controllerRef.current = null;
    setPicks([]);
    setError("");
    setSubmittedQuery(String(text || "").trim());
    setRefine(nextRefine || null);
    setOutcome("refine");
    setStatus("done");
  }, []);

  const retry = useCallback(() => {
    if (submittedQuery) submit(submittedQuery);
  }, [submit, submittedQuery]);

  const clear = useCallback(() => {
    seqRef.current += 1;
    controllerRef.current?.abort();
    controllerRef.current = null;
    setPicks([]);
    setOutcome("");
    setRefine(null);
    setErrorOutcome("");
    setError("");
    setPendingQuery("");
    submittedRef.current = "";
    setSubmittedQuery("");
    setStatus("idle");
  }, []);

  return { status, error, errorOutcome, picks, outcome, refine, submittedQuery, pendingQuery, submit, retry, cancel, clear };
}
