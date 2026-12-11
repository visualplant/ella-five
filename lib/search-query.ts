import { isStopword } from "@/lib/search/stopwords";

export const MIN_QUERY = 3;

export function isSearchReady(value: string, min = MIN_QUERY): boolean {
  return value.trim().length >= min;
}

/** A name-like query for the Wikipedia lookup: two or more words, or four or more characters. */
export function isNameLike(value: string): boolean {
  const t = value.trim();
  if (!/\p{L}/u.test(t) || /https?:|www\.|@|<|>/i.test(t)) return false;
  return t.split(/\s+/).filter((w) => /\p{L}/u.test(w)).length >= 2 || t.length >= 4;
}

export function shouldOpenSuggestions(expanded: boolean, value: string): boolean {
  return expanded && isSearchReady(value);
}

// ---------------------------------------------------------------------------------------------
// Matching. Everything works on whole words or word prefixes at word boundaries, so "Igor" finds
// Igor Babuschkin and "Ig" finds him while typing, but "Igor" never matches "rigor".
// Case, accents and punctuation are ignored (Unicode-aware). No dependencies, so node can run it.
// ---------------------------------------------------------------------------------------------

const SPECIAL: Record<string, string> = { "ø": "o", "ł": "l", "đ": "d", "ß": "ss", "æ": "ae", "œ": "oe", "ı": "i", "ð": "d", "þ": "th" };

/** Lowercase, accents removed, anything that is not a letter or digit becomes a single space. */
export function foldText(s: string): string {
  return s
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[øłđßæœıðþ]/g, (c) => SPECIAL[c] ?? c)
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/** The words of a text after folding. */
export function wordsOf(s: string): string[] {
  const f = foldText(s);
  return f ? f.split(" ") : [];
}

// Function words that never count as a match. The one list lives in lib/search/stopwords.ts.
const MIN_PROSE_TOKEN = 3;

/** A query token that can count as a whole-word match inside description text. */
export function isOperativeToken(t: string): boolean {
  return t.length >= MIN_PROSE_TOKEN && !isStopword(t);
}

const startsWord = (words: string[], tok: string) => words.some((w) => w.startsWith(tok));

/** A field matches when every query token starts some word of it (the last token is the one being typed). */
function prefixMatches(fieldWords: string[], qt: string[]): boolean {
  return qt.length > 0 && qt.every((t) => startsWord(fieldWords, t));
}

export type RankFields = { name: string; org?: string | null; role?: string | null; categories?: string[] };

/**
 * Rank of a person for a query, or null when they do not match. Lower is better:
 *   0 the full name        1 the name starts with the query     2 every query word starts a name word
 *   3 the organization is the query   4 every query word starts an organization word
 *   5 role / headline / category words (each query word may match a different field)
 * Prose never matches here; see mentionMatch.
 */
export function rankMatch(item: RankFields, query: string, opts: { categories?: boolean } = {}): number | null {
  if (!isSearchReady(query)) return null;
  const q = foldText(query);
  const all = q ? q.split(" ") : [];
  if (!all.length) return null;
  const name = foldText(item.name);
  const nameWords = name ? name.split(" ") : [];
  // A stopword ("and", "the", ...) only counts when it starts a longer word of the person's NAME,
  // so "and" finds Andrew but never "Co-founder and CEO" or a name word that is exactly "and".
  const stopInName = (t: string) => nameWords.some((w) => w.length > t.length && w.startsWith(t));
  // A one-character token ("x", "e") gets the same treatment: it only counts as the start of a longer
  // name word, never against organisation, role or category text, so "de x" no longer finds a role
  // that says "X". Two-character tokens such as "ai" and "ml" are untouched.
  const lowMeaning = (t: string) => isStopword(t) || t.length === 1;
  // Query made only of stopwords: just those name-prefix matches, with normal prefix scoring.
  if (all.every(lowMeaning)) {
    if (!all.every(stopInName)) return null;
    return name.startsWith(all.join(" ")) ? 1 : 2;
  }
  // In a longer query, stopwords are ignored unless they prefix a longer name word; either way they
  // never match organisation, role or category text. So "Igor and" still matches on "Igor".
  const qt = all.filter((t) => !lowMeaning(t) || stopInName(t));
  if (name === q) return 0;
  if (name.startsWith(q)) return 1;
  // Leading-prefix match on the meaningful words, so "Igor and" still finds Igor while typing.
  if (qt.length < all.length && name.startsWith(qt.join(" "))) return 1;
  if (prefixMatches(nameWords, qt)) return 2;
  const org = foldText(item.org ?? "");
  const orgWords = org ? org.split(" ") : [];
  if (org && org === q) return 3;
  if (org && prefixMatches(orgWords, qt)) return 4;
  const roleWords = wordsOf(item.role ?? "");
  const catWords = opts.categories ? (item.categories ?? []).flatMap(wordsOf) : [];
  // Mixed queries ("igor openai"): each word may land in a different field.
  const nameOrg = [...nameWords, ...orgWords];
  if (prefixMatches(nameOrg, qt)) return 4;
  if (prefixMatches([...nameOrg, ...roleWords, ...catWords], qt)) return 5;
  return null;
}

/**
 * "Mentioned in": the query appears as whole words in description text. Case, accent and
 * punctuation insensitive. Stopwords and very short tokens are ignored; a query made only of those
 * matches nothing. Every remaining word must appear in the same text field.
 */
export function mentionMatch(texts: string[] | undefined, query: string): boolean {
  if (!isSearchReady(query) || !texts?.length) return false;
  const qt = wordsOf(query).filter(isOperativeToken);
  if (!qt.length) return false;
  return texts.some((t) => {
    const w = new Set(wordsOf(t));
    return qt.every((x) => w.has(x));
  });
}

/** Word-prefix filter over a label and keywords (no ids). Kept for the generic autocomplete filter. */
export function searchFilter(
  item: { label?: string; value: string; keywords?: string[] },
  query: string,
): boolean {
  return rankMatch({ name: item.label ?? "", role: (item.keywords ?? []).join(" ") }, query) !== null;
}

/** Strict match for the /people lookup: the name, the role, or the org. Never prose. */
export function nameRoleOrgFilter(item: { name: string; org?: string | null; role?: string | null }, query: string): boolean {
  return rankMatch(item, query) !== null;
}

/** Prose match for the header's "Mentioned in" group. */
export function mentionFilter(item: { mentions?: string[] }, query: string): boolean {
  return mentionMatch(item.mentions, query);
}

/** Matching items, best rank first; equal ranks keep their original order. */
export function rankItems<T>(items: T[], query: string, fields: (t: T) => RankFields, opts: { categories?: boolean } = {}): T[] {
  return items
    .map((t, i) => ({ t, i, r: rankMatch(fields(t), query, opts) }))
    .filter((x): x is { t: T; i: number; r: number } => x.r !== null)
    .sort((a, b) => a.r - b.r || a.i - b.i)
    .map((x) => x.t);
}

// ---------------------------------------------------------------------------------------------
// Directory people in the header search: published in the database, never on a list or Rising Stars.
// ---------------------------------------------------------------------------------------------

export type DirRow = { slug: string; full_name: string; role_line: string | null; org: string | null };
export type DirSearchHit = { id: string; name: string; href: string; secondary: string; role: string | null; org: string | null };

const DIR_SLUG = /^[a-z0-9-]{1,120}$/;

/**
 * Search hits for published directory people. Anyone already on a list or Rising Stars (same slug or same
 * name) is left out, so listers keep their own solid row and nobody shows twice.
 */
export function toDirHits(rows: DirRow[] | null | undefined, listed: { slugs: Set<string>; names: Set<string> }): DirSearchHit[] {
  const out: DirSearchHit[] = [];
  for (const r of rows ?? []) {
    const name = (r.full_name ?? "").trim();
    if (!name || !DIR_SLUG.test(r.slug ?? "")) continue;
    if (listed.slugs.has(r.slug) || listed.names.has(foldText(name))) continue;
    const role = r.role_line?.trim() || null;
    const org = r.org?.trim() || null;
    out.push({ id: `dir:${r.slug}`, name, href: `/people/${r.slug}`, secondary: [role, org].filter(Boolean).join(" · "), role, org });
  }
  return out;
}


export function directoryPersonCtas(name: string): { suggestHref: string; claimHref: string } {
  return {
    suggestHref: `/people?${new URLSearchParams({ q: name, suggest: "1" }).toString()}`,
    claimHref: `/claim?name=${encodeURIComponent(name)}`,
  };
}

/** True when the person has appeared on a 5x5 (current or archived) or on Rising Stars. */
export function isListedOrRising(
  slug: string,
  name: string,
  listed: Map<string, { slug: string; p?: { name: string } }>,
  rising: { slug: string; name: string }[],
): boolean {
  if (listed.has(slug)) return true;
  const folded = foldText(name);
  for (const e of listed.values()) {
    if (e.slug === slug) return true;
    if (e.p?.name && foldText(e.p.name) === folded) return true;
  }
  return rising.some((p) => p.slug === slug || foldText(p.name) === folded);
}
