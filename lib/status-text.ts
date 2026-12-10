// "Status unconfirmed." is no longer shown anywhere (Jason, Dec 9, 2026). Filtered in code at load time,
// so the data files stay as Ella wrote them and every page, feed, API and image gets the cleaned text.
// - A field that is only "Status unconfirmed." becomes "".
// - A longer field that ends with the clause "current role status unconfirmed" loses that clause
//   (and its leading "; ", ". " or " → "), keeping the sentence before it intact.
const ONLY = /^\s*status unconfirmed\.?\s*$/i;
const TRAILING = /\s*(?:[;.]\s*|→\s*)current role status unconfirmed\.?\s*$/i;

export function stripStatusUnconfirmed<T extends string | null | undefined>(s: T): T | string {
  if (typeof s !== "string" || !/status unconfirmed/i.test(s)) return s;
  if (ONLY.test(s)) return "";
  const m = s.match(TRAILING);
  if (!m) return s;
  let out = s.slice(0, m.index).trimEnd();
  // A clause cut after "; " or ". " leaves the previous sentence without its full stop.
  if (/^\s*[;.]/.test(m[0]) && !/[.!?]$/.test(out)) out += ".";
  return out;
}
