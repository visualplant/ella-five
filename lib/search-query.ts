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

export function searchFilter(
  item: { label?: string; value: string; keywords?: string[] },
  query: string,
): boolean {
  if (!isSearchReady(query)) return false;
  const q = query.trim().toLowerCase();
  const hay = [item.label, item.value, ...(item.keywords ?? [])].join(" ").toLowerCase();
  return hay.includes(q);
}

const norm = (v: string) => v.trim().toLowerCase();

/** Strict match for the /people lookup: the name, the role, or the org on its own. Never prose. */
export function nameRoleOrgFilter(item: { name: string; core?: string[] }, query: string): boolean {
  if (!isSearchReady(query)) return false;
  const q = norm(query);
  return [item.name, ...(item.core ?? [])].some((f) => norm(f).includes(q));
}

/** Prose match for the header's "Mentioned in" group. */
export function mentionFilter(item: { mentions?: string[] }, query: string): boolean {
  if (!isSearchReady(query)) return false;
  const q = norm(query);
  return (item.mentions ?? []).some((f) => norm(f).includes(q));
}
