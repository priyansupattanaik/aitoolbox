import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { compareNames } from "../utils/formatters.js";
import { hostFromUrl, safeHttpUrl } from "../utils/url.js";
import { EDITORS_PICK_ID } from "../utils/summary.js";
import { DEFAULT_SORT, isSortId, sortTools } from "../utils/sort.js";
import { PAGE_SIZE, paginate } from "../utils/pagination.js";
import { matchTool, prepareSearch } from "../utils/search.js";

function readSortFromUrl() {
  if (typeof window === "undefined") return DEFAULT_SORT;
  const value = new URLSearchParams(window.location.search).get("sort");
  return isSortId(value) ? value : DEFAULT_SORT;
}

function clampedHash(hash, groups) {
  let decoded = "";
  try {
    decoded = decodeURIComponent(hash.replace(/^#/, ""));
  } catch {
    decoded = "";
  }
  const isKnown = decoded === EDITORS_PICK_ID || groups.some((group) => group.category.id === decoded);
  return isKnown ? decoded : "all";
}

/**
 * Filtering (category + search) and sorting for the directory.
 * Category is kept in the URL hash and the sort in ?sort= so views are shareable.
 *
 * There is one search implementation for the whole app (see utils/search.js):
 * the task shortcuts, the search box and the empty-state recovery all use it.
 *
 * @param {object|null} catalog
 */
export function useCatalogDirectory(catalog) {
  const [query, setQueryState] = useState("");
  const [activeCategory, setActiveCategory] = useState("all");
  const [sortId, setSortIdState] = useState(readSortFromUrl);
  const [page, setPage] = useState(1);
  const [showAll, setShowAll] = useState(false);
  const focusResults = useRef(false);

  const setQuery = useCallback((value) => {
    const next = String(value ?? "");
    setQueryState(next);
    setPage(1);
    // A typed query switches the default name order to best match. An explicit
    // sort choice is never overwritten, and clearing the query returns to A–Z.
    setSortIdState((current) => {
      if (next.trim() && current === DEFAULT_SORT) return "relevance";
      if (!next.trim() && current === "relevance") return DEFAULT_SORT;
      return current;
    });
  }, []);

  useEffect(() => {
    if (!catalog?.groups) return undefined;
    const handleHash = () => {
      const next = clampedHash(window.location.hash, catalog.groups);
      setActiveCategory((prev) => {
        if (prev !== next) setPage(1);
        return next;
      });
    };
    handleHash();
    window.addEventListener("hashchange", handleHash);
    return () => window.removeEventListener("hashchange", handleHash);
  }, [catalog]);

  const selectCategory = useCallback((catId) => {
    const next = catId || "all";
    setActiveCategory(next);
    setPage(1);
    const base = window.location.pathname + window.location.search;
    window.history.replaceState(null, "", next === "all" ? base : `${base}#${encodeURIComponent(next)}`);
  }, []);

  const setSortId = useCallback((id) => {
    const next = isSortId(id) ? id : DEFAULT_SORT;
    setSortIdState(next);
    setPage(1);
    const params = new URLSearchParams(window.location.search);
    if (next === DEFAULT_SORT) params.delete("sort");
    else params.set("sort", next);
    const qs = params.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${qs ? `?${qs}` : ""}${window.location.hash}`);
  }, []);

  const resetDiscovery = useCallback(() => {
    setQueryState("");
    setPage(1);
    setShowAll(false);
    setActiveCategory("all");
    setSortIdState(DEFAULT_SORT);
    const params = new URLSearchParams(window.location.search);
    params.delete("sort");
    const qs = params.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${qs ? `?${qs}` : ""}`);
  }, []);

  const setListMode = useCallback((all) => {
    setShowAll(Boolean(all));
    if (!all) setPage(1);
  }, []);

  const categories = useMemo(() => {
    if (!catalog?.groups) return [];
    const list = catalog.groups
      .map((group) => ({
        id: group.category.id,
        name: group.category.name,
        description: group.category.description || "",
        count: group.tools.length,
      }))
      .sort((a, b) => compareNames(a.name, b.name));
    const picks = catalog.groups.reduce((n, g) => n + g.tools.filter((t) => t.editorsPick).length, 0);
    if (picks) {
      list.unshift({
        id: EDITORS_PICK_ID,
        name: "Editor's Picks",
        description: "Hand-picked tools from the directory, grouped by use",
        count: picks,
        curated: true,
      });
    }
    return list;
  }, [catalog]);

  const allTools = useMemo(() => {
    if (!catalog?.groups) return [];
    const list = [];
    for (const group of catalog.groups) {
      for (const tool of group.tools) {
        const href = safeHttpUrl(tool.url);
        const entry = {
          ...tool,
          categoryName: group.category.name,
          href,
          host: tool.host || (href ? hostFromUrl(href) : ""),
          added: tool.added || "",
          editorsPick: tool.editorsPick || "",
          github: tool.github || "",
        };
        entry.searchText = `${entry.name} ${entry.shortDescription || ""} ${entry.description} ${entry.host} ${entry.categoryName} ${entry.source}`.toLowerCase();
        list.push(entry);
      }
    }
    return list;
  }, [catalog]);

  const prepared = useMemo(() => prepareSearch(query), [query]);

  const filteredTools = useMemo(() => {
    const matches = [];
    for (const tool of allTools) {
      if (activeCategory === EDITORS_PICK_ID) {
        if (!tool.editorsPick) continue;
      } else if (activeCategory !== "all" && tool.category !== activeCategory) continue;
      const verdict = matchTool(tool, prepared);
      if (!verdict.match) continue;
      matches.push({ tool, score: verdict.score });
    }
    if ((prepared.tokens.length || prepared.task) && sortId === "relevance") {
      return matches
        .sort((a, b) => b.score - a.score || compareNames(a.tool.name, b.tool.name) || (a.tool.index ?? 0) - (b.tool.index ?? 0))
        .map((row) => row.tool);
    }
    return sortTools(matches.map((row) => row.tool), sortId);
  }, [allTools, activeCategory, prepared, sortId]);

  const pageSlice = useMemo(() => paginate(filteredTools, page, PAGE_SIZE), [filteredTools, page]);

  const goToPage = useCallback((next) => {
    setPage((current) => {
      const value = Math.max(1, Number(next) || 1);
      if (current === value) return current;
      focusResults.current = true;
      return value;
    });
  }, []);

  useEffect(() => {
    if (!focusResults.current) return undefined;
    focusResults.current = false;
    const heading = document.getElementById("directory-title");
    if (!heading) return undefined;
    const header = document.querySelector(".site-header");
    const offset = (header?.getBoundingClientRect().height || 0) + 8;
    const top = heading.getBoundingClientRect().top + window.scrollY - offset;
    window.scrollTo({ top: Math.max(0, top), behavior: "auto" });
    heading.focus({ preventScroll: true });
    return undefined;
  }, [pageSlice.safePage, page]);

  const activeCategoryMeta = categories.find((c) => c.id === activeCategory);
  const visibleTools = showAll ? filteredTools : pageSlice.visible;

  return {
    query,
    setQuery,
    activeCategory,
    selectCategory,
    sortId,
    setSortId,
    categories,
    activeCategoryMeta,
    allTools,
    filteredTools,
    visibleTools,
    page: pageSlice.safePage,
    totalPages: pageSlice.totalPages,
    startIndex: pageSlice.startIndex,
    endIndex: pageSlice.endIndex,
    showAll,
    goToPage,
    resetDiscovery,
    setListMode,
    pageSize: PAGE_SIZE,
  };
}
