"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Autocomplete,
  AutocompleteContent,
  AutocompleteEmpty,
  AutocompleteGroup,
  AutocompleteGroupLabel,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteList,
} from "@ui-sdk/react/autocomplete";
import { isSearchReady, shouldOpenSuggestions } from "@/lib/search-query";

type Hit = { id: string; name: string; href: string; secondary: string };
type Found = { results: Hit[]; mentioned: Hit[] };
const NONE: Found = { results: [], mentioned: [] };

// Results come from the server once 3 characters are typed, so pages don't carry the index.
const serverFilter = (_item: unknown, query: string) => isSearchReady(query);

export default function HeaderSearch({ variant = "nav" }: { variant?: "nav" | "board" }) {
  const [expanded, setExpanded] = useState(false);
  const [query, setQuery] = useState("");
  const wrapRef = useRef<HTMLDivElement>(null);
  const [res, setRes] = useState<Found>({ results: [], mentioned: [] });
  const [loading, setLoading] = useState(false);
  const cache = useRef(new Map<string, Found>());
  const hits = res.results;
  const mentioned = res.mentioned;
  // Prose-only matches: the lookup block comes first and is the default option, so Enter goes to /people.
  const lookupFirst = !loading && hits.length === 0 && mentioned.length > 0;
  const suggestOpen = shouldOpenSuggestions(expanded, query);
  const router = useRouter();
  const moreHref = `/people?q=${encodeURIComponent(query.trim())}`;

  useEffect(() => {
    const q = query.trim().toLowerCase();
    if (!isSearchReady(q)) { setRes(NONE); setLoading(false); return; }
    const cached = cache.current.get(q);
    if (cached) { setRes(cached); setLoading(false); return; }
    setRes(NONE);
    setLoading(true);
    const ctrl = new AbortController();
    const t = window.setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: ctrl.signal })
        .then((r) => (r.ok ? r.json() : NONE))
        .then((d: Partial<Found>) => { const f: Found = { results: d.results ?? [], mentioned: d.mentioned ?? [] }; cache.current.set(q, f); setRes(f); setLoading(false); })
        .catch(() => {});
    }, 150);
    return () => { window.clearTimeout(t); ctrl.abort(); };
  }, [query]);

  function collapse() {
    setExpanded(false);
    setQuery("");
  }

  useEffect(() => {
    if (!expanded) return;
    const id = window.requestAnimationFrame(() => {
      wrapRef.current?.querySelector("input")?.focus();
    });
    return () => window.cancelAnimationFrame(id);
  }, [expanded]);

  useEffect(() => {
    if (!expanded) return;
    const onPointer = (e: MouseEvent | PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (wrapRef.current?.contains(target)) return;
      const slot = target instanceof Element ? target.closest("[data-slot]") : null;
      if (slot && slot.getAttribute("data-slot")?.startsWith("autocomplete-")) return;
      collapse();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        collapse();
      }
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [expanded]);

  return (
    <div
      ref={wrapRef}
      className="header-search"
      data-variant={variant}
      data-expanded={expanded ? "" : undefined}
    >
      <button
        type="button"
        className="header-search-btn"
        aria-label="Search"
        aria-expanded={expanded}
        aria-controls={`header-search-panel-${variant}`}
        tabIndex={expanded ? -1 : 0}
        aria-hidden={expanded || undefined}
        onClick={() => setExpanded(true)}
      >
        <svg
          viewBox="0 0 24 24"
          width="16"
          height="16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          focusable="false"
        >
          <circle cx="11" cy="11" r="6.25" />
          <path d="M16 16l4.5 4.5" />
        </svg>
      </button>

      <div
        id={`header-search-panel-${variant}`}
        className="header-search-panel"
        inert={!expanded || undefined}
      >
        <Autocomplete
          value={query}
          onValueChange={setQuery}
          open={suggestOpen}
          filter={serverFilter}
          autoHighlight
          presentation="popover"
        >
          <AutocompleteInput
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            aria-label="Search"
            placeholder="Search people…"
            onKeyDown={(e) => {
              if (e.key === "Enter" && !loading && hits.length === 0 && mentioned.length === 0 && isSearchReady(query.trim())) {
                e.preventDefault();
                router.push(moreHref);
                collapse();
              }
            }}
          />
          <AutocompleteContent side="bottom" align="end" sideOffset={6}>
            <AutocompleteEmpty>{loading ? <span className="hs-loading" role="status"><span className="hs-spinner" aria-hidden="true" />Searching…</span> : <span>Not on Ella's lists.<Link className="hs-more" href={moreHref} onClick={collapse}>Look up “{query.trim()}”</Link></span>}</AutocompleteEmpty>
            <AutocompleteList>
              {lookupFirst && (
                <AutocompleteItem
                  key="lookup"
                  value="lookup"
                  label={query.trim()}
                  className="hs-lookup"
                  render={<Link href={moreHref} onClick={collapse} />}
                >
                  <span>Not on Ella's lists.</span>
                  <span className="hs-more">Look up “{query.trim()}”</span>
                </AutocompleteItem>
              )}
              {hits.map((hit) => (
                <AutocompleteItem
                  key={hit.id}
                  value={hit.id}
                  label={hit.name}
                  render={<Link href={hit.href} onClick={collapse} />}
                >
                  <span className="hs-name">{hit.name}</span>
                  <span className="hs-secondary">{hit.secondary}</span>
                </AutocompleteItem>
              ))}
              {mentioned.length > 0 && (
                <AutocompleteGroup className="hs-group">
                  <AutocompleteGroupLabel className="hs-group-label">Mentioned in</AutocompleteGroupLabel>
                  {mentioned.map((hit) => (
                    <AutocompleteItem
                      key={hit.id}
                      value={hit.id}
                      label={hit.name}
                      render={<Link href={hit.href} onClick={collapse} />}
                    >
                      <span className="hs-name">{hit.name}</span>
                      <span className="hs-secondary">{hit.secondary}</span>
                    </AutocompleteItem>
                  ))}
                </AutocompleteGroup>
              )}
            </AutocompleteList>
          </AutocompleteContent>
        </Autocomplete>
        <button
          type="button"
          className="header-search-close"
          aria-label="Close search"
          tabIndex={expanded ? 0 : -1}
          onClick={collapse}
        >
          <svg
            viewBox="0 0 24 24"
            width="14"
            height="14"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            aria-hidden="true"
            focusable="false"
          >
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>
    </div>
  );
}
