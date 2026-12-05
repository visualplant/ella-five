export const MIN_QUERY = 3;

export function isSearchReady(value: string, min = MIN_QUERY): boolean {
  return value.trim().length >= min;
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
