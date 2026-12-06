// A short "current title" for a Wikipedia person, for the header search suggestion.
// Prefers the present-tense role in the Wikipedia summary ("CEO of Tesla and SpaceX") over the generic
// Wikipedia description ("American businessman (born 1971)"). Pure heuristics, no names, no LLM text.

const ROLE_TERM = String.raw`(?:chief\s+(?:[a-z]+\s+){0,2}?officer|chief\s+executive|chief\s+scientist|chair(?:man|woman|person)?|vice[\s-]+president|president|co-?founder|founder|managing\s+director|executive\s+director|director|head|partner|professor|lecturer|principal\s+scientist|principal|CEO|CTO|COO|CFO|CSO)`;
const ROLE_ITEM = String.raw`${ROLE_TERM}(?:\s*\([A-Za-z]{2,5}\))?`;
const ROLE_LIST = String.raw`${ROLE_ITEM}(?:(?:,\s*(?:and\s+)?|\s+and\s+)${ROLE_ITEM})*`;
// Present tense only: "was", "served as", "formerly" and "co-founded" never start a match.
const START = new RegExp(String.raw`\b(?:is|are|has\s+been|have\s+been|serves\s+as|currently\s+serves\s+as)\s+(?:the|a|an)\s+(${ROLE_LIST})`, "gi");

// A period is only allowed inside initials ("U.S.", "A.I."), not as a sentence end ("AI. He").
const TOKEN = String.raw`[A-Z][\p{L}\p{N}&'’-]*(?:\.[A-Z][\p{L}\p{N}&'’-]*)*`;
const ORG = String.raw`${TOKEN}(?:(?:\s+(?:of|for|the|and|&)\s+|\s+)${TOKEN})*`;
// "of the artificial intelligence company OpenAI", "of Tesla and SpaceX", "at Stanford University".
const NOUN = String.raw`(?:(?:[A-Za-z-]+\s+){0,5}?(?:company|corporation|firm|startup|organization|laboratory)\s+)?`;
const DIRECT = new RegExp(String.raw`^(?:\s+and\s+(?:[a-z-]+\s+){0,2}[a-z-]+)?\s+(of|at|for)\s+(?:the\s+)?${NOUN}(${ORG})`, "u");
const FIELD = new RegExp(String.raw`^\s+of\s+[a-z][a-z ,&-]{2,60}?\s+(at)\s+(?:the\s+)?(${ORG})`, "u");

const ABBR: [RegExp, string][] = [
  [/\bchief\s+executive(?:\s+officer)?\b/gi, "CEO"],
  [/\bchief\s+technology\s+officer\b/gi, "CTO"],
  [/\bchief\s+operating\s+officer\b/gi, "COO"],
  [/\bchief\s+financial\s+officer\b/gi, "CFO"],
];

function tidyRoles(roles: string): string {
  let r = roles.replace(/\s+/g, " ").trim();
  // "chief executive officer (CEO)" → "CEO"; any other parenthetical abbreviation is dropped.
  r = r.replace(/\b(?:chief\s+[a-z]+(?:\s+[a-z]+)?\s+officer|chief\s+executive)\s*\(([A-Za-z]{2,5})\)/gi, (_m, a: string) => a.toUpperCase());
  r = r.replace(/\s*\([A-Za-z]{2,5}\)/g, "");
  for (const [re, to] of ABBR) r = r.replace(re, to);
  return /^[A-Z]{2,}/.test(r) ? r : r.charAt(0).toUpperCase() + r.slice(1);
}

function tidyOrg(org: string): string {
  // If the org matcher ran into the next sentence, cut at that boundary.
  const o = org.trim().replace(/[.!?]["'”’]?\s+[A-Z0-9].*$/, "");
  return /\b(?:Inc|Ltd|Corp|Co|Jr|Sr)\.$/.test(o) ? o : o.replace(/\.+$/, "");
}

/** The current role from a Wikipedia summary extract, or null when no present-tense role with an organization is found. */
export function currentRoleFromSummary(extract: string | null | undefined): string | null {
  if (!extract) return null;
  const text = extract.replace(/\s+/g, " ").trim();
  START.lastIndex = 0;
  for (let m = START.exec(text); m; m = START.exec(text)) {
    const rest = text.slice(m.index + m[0].length);
    const hit = DIRECT.exec(rest) ?? (/professor|lecturer|scientist/i.test(m[1]) ? FIELD.exec(rest) : null);
    if (!hit) continue;
    const title = `${tidyRoles(m[1])} ${hit[1]} ${tidyOrg(hit[2])}`;
    if (title.length <= 90) return title;
  }
  return null;
}

/** Wikipedia's short description without the "(born 1971)" tail. */
export function cleanDescription(desc: string | null | undefined): string | null {
  const d = (desc ?? "").replace(/\s*\((?:born|b\.)[^)]*\)\s*$/i, "").trim();
  return d || null;
}

/** Capitalize the first letter so a Wikidata description like "entrepreneur and computer scientist" matches the dropdown. */
export function sentenceCase(s: string): string {
  const t = s.replace(/\s+/g, " ").trim();
  if (!t) return t;
  const i = t.search(/\p{L}/u);
  if (i < 0) return t;
  const ch = t[i];
  const up = ch.toLocaleUpperCase("en");
  return ch === up ? t : t.slice(0, i) + up + t.slice(i + 1);
}

/** Title for the suggestion and the people page: the current role from the summary, else the cleaned description, sentence-cased. */
export function personHeadline(extract: string | null | undefined, description: string | null | undefined): string | null {
  const title = currentRoleFromSummary(extract) ?? cleanDescription(description);
  return title ? sentenceCase(title) : null;
}
