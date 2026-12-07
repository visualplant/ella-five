"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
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
import CatIcon from "@/components/CatIcon";
import { isNameLike, isSearchReady, shouldOpenSuggestions } from "@/lib/search-query";

// `dir`: a published directory person who is on no list. Shown with the dashed row, like the Wikipedia match.
type Hit = { id: string; name: string; href: string; secondary: string; cat?: string | null; dir?: boolean };
type Found = { results: Hit[]; mentioned: Hit[] };
const NONE: Found = { results: [], mentioned: [] };

// Wikipedia lookup for names that are not on the lists: waits for typing to settle, gives up after a few seconds.
type WikiPerson = { name: string; title: string | null; href: string };
type Wiki = { q: string; status: "done" | "failed"; person: WikiPerson | null };
const WIKI_DEBOUNCE_MS = 300;
const WIKI_TIMEOUT_MS = 3500;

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
  const q = query.trim().toLowerCase();
  const [wiki, setWiki] = useState<Wiki | null>(null);
  const wikiCache = useRef(new Map<string, WikiPerson | null>());
  // No list match for a name-like query: look the person up before saying they are not on the lists.
  const wikiEligible = !loading && hits.length === 0 && isSearchReady(q) && isNameLike(q);
  const wikiDone = wikiEligible ? (wikiCache.current.has(q) ? { q, status: "done" as const, person: wikiCache.current.get(q) ?? null } : wiki?.q === q ? wiki : null) : null;
  const wikiPending = wikiEligible && !wikiDone;
  const wikiPerson = wikiDone?.person ?? null;
  const pending = loading || wikiPending;
  // While the lookup runs only the spinner shows, so the first row that appears is the default option for Enter.
  // Prose-only matches: the lookup block comes first and is the default option, so Enter goes to /people.
  const lookupFirst = !pending && !wikiPerson && hits.length === 0 && mentioned.length > 0;
  const suggestOpen = shouldOpenSuggestions(expanded, query);
  const router = useRouter();
  const pathname = usePathname();
  const moreHref = `/people?q=${encodeURIComponent(query.trim())}`;
  const expandedRef = useRef(expanded);
  expandedRef.current = expanded;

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
        .catch((err) => { if (!ctrl.signal.aborted) { setRes(NONE); setLoading(false); } void err; });
    }, 150);
    return () => { window.clearTimeout(t); ctrl.abort(); };
  }, [query]);

  const wikiAsk = wikiEligible && !wikiCache.current.has(q);
  useEffect(() => {
    if (!wikiAsk) return;
    const ctrl = new AbortController();
    let timedOut = false;
    const t = window.setTimeout(() => {
      const limit = window.setTimeout(() => { timedOut = true; ctrl.abort(); }, WIKI_TIMEOUT_MS);
      fetch(`/api/search/wiki?q=${encodeURIComponent(q)}`, { signal: ctrl.signal })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error("lookup failed"))))
        .then((d: { person?: WikiPerson | null; final?: boolean }) => {
          const person = d.person ?? null;
          if (person || d.final !== false) wikiCache.current.set(q, person);
          setWiki({ q, status: "done", person });
        })
        // A timeout or error falls back to the Not-on-lists row. A stale (aborted) request is simply dropped.
        .catch(() => { if (timedOut || !ctrl.signal.aborted) setWiki({ q, status: "failed", person: null }); })
        .finally(() => window.clearTimeout(limit));
    }, WIKI_DEBOUNCE_MS);
    return () => { window.clearTimeout(t); ctrl.abort(); };
  }, [q, wikiAsk]);

  function collapse() {
    // Mark closed first so a late Autocomplete onValueChange (e.g. after picking a result) cannot restore the query.
    expandedRef.current = false;
    setExpanded(false);
    setQuery("");
    setRes(NONE);
    setLoading(false);
    setWiki(null);
  }

  // Whenever the field is hidden, drop the query and any in-flight lookup so the next open starts blank.
  useLayoutEffect(() => {
    if (expanded) return;
    setQuery("");
    setRes(NONE);
    setLoading(false);
    setWiki(null);
  }, [expanded]);

  // Navigating away (a result link, another page, or Back) also closes and clears.
  useEffect(() => {
    expandedRef.current = false;
    setExpanded(false);
    setQuery("");
    setRes(NONE);
    setLoading(false);
    setWiki(null);
  }, [pathname]);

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
          onValueChange={(value) => { if (expandedRef.current) setQuery(value); }}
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
              if (e.key === "Enter" && !loading && !wikiPerson && hits.length === 0 && mentioned.length === 0 && isSearchReady(query.trim())) {
                e.preventDefault();
                router.push(moreHref);
                collapse();
              }
            }}
          />
          <AutocompleteContent side="bottom" align="end" sideOffset={6}>
            <AutocompleteEmpty>{pending ? <span className="hs-loading" role="status"><span className="hs-spinner" aria-hidden="true" />Searching…</span> : <span>Not on Ella's lists.<Link className="hs-more" href={moreHref} onClick={collapse}>Look up “{query.trim()}”</Link></span>}</AutocompleteEmpty>
            <AutocompleteList>
              {wikiPerson && (
                <AutocompleteItem
                  key="wiki"
                  value="wiki"
                  label={wikiPerson.name}
                  className="hs-wiki"
                  render={<Link href={wikiPerson.href} onClick={collapse} />}
                >
                  <span className="hs-name">{wikiPerson.name}</span>
                  {wikiPerson.title && <span className="hs-secondary">{wikiPerson.title}</span>}
                </AutocompleteItem>
              )}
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
                  className={hit.dir ? "hs-wiki hs-dir" : undefined}
                  render={<Link href={hit.href} onClick={collapse} />}
                >
                  <span className="hs-name">{hit.name}</span>
                  <span className="hs-secondary">{hit.secondary}</span>
                  {hit.cat && <CatIcon slug={hit.cat} className="hs-ico" />}
                </AutocompleteItem>
              ))}
              {mentioned.length > 0 && !wikiPending && (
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
                      {hit.cat && <CatIcon slug={hit.cat} className="hs-ico" />}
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
