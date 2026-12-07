// Search and social snippets (the <title> and meta description) for person pages, list pages and blog posts.
// Pure functions with no site imports, so a node test can run them. Built only from fields the pages already
// show and cite (role, org, why, short). Never a rank or score, never wording about availability, no personal names.

export const TITLE_MAX = 60;
export const DESC_MAX = 155;

const clean = (s: string) => s.replace(/\*\*/g, "").replace(/\s+/g, " ").trim();

/** Cut at a sentence, then a clause, then a word boundary; add an ellipsis only when something was cut. */
export function trimTo(text: string, max: number): string {
  const t = clean(text);
  if (t.length <= max) return t;
  const room = t.slice(0, max - 1);
  const floor = Math.floor(max * 0.55);
  const end = Math.max(room.lastIndexOf(". "), room.lastIndexOf("! "), room.lastIndexOf("? "));
  if (end >= floor) return room.slice(0, end + 1);
  const clause = Math.max(room.lastIndexOf(", "), room.lastIndexOf("; "), room.lastIndexOf(": "), room.lastIndexOf(" – "), room.lastIndexOf(" — "));
  const cut = clause >= floor ? clause : room.lastIndexOf(" ");
  const words = room.slice(0, cut > 0 ? cut : room.length).replace(/[\s,;:–—-]+$/, "");
  // Do not end on a dangling function word ("... rolled out with GPT-6 in…").
  return words.replace(/(\s+(a|an|the|in|on|of|at|to|for|with|and|or|but|as|by|from|that|which|is|was))+$/i, "") + "…";
}

/** Sentences of a text, in order. The first is the lead line Ella wrote for the person. */
export function sentences(text: string): string[] {
  return clean(text).split(/(?<=[.!?])\s+(?=["'“‘(]?[A-Z0-9])/).map((x) => x.trim()).filter(Boolean);
}

/** Add whole sentences while they fit; if even the first does not, trim it. */
function fill(prefix: string, parts: string[], max: number): string {
  let out = prefix;
  for (const part of parts.filter(Boolean)) {
    const next = out ? `${out} ${part}` : part;
    if (next.length <= max) out = next;
    else if (out === prefix) return trimTo(next, max);
    else break;
  }
  return out;
}

const firstClause = (role: string) => role.split(/;| – | — /)[0].trim();
const shortOrg = (org: string, orgShort?: string) => (orgShort && orgShort.length < org.length ? orgShort : org.replace(/\s*\([^)]*\)\s*/g, " ").replace(/\s+/g, " ").trim());
const fitting = (cands: string[], max: number) => cands.find((c) => c.length <= max);

export type SnippetPerson = { name: string; role: string; org: string; orgShort?: string; short?: string; why?: string; status?: string };

/** "Name: Role at Org, Ella's pick for AI engineers", shortened step by step to fit about 60 characters. */
export function personSnippet(p: SnippetPerson, noun: string, current: boolean) {
  const org = p.org.trim(), role = p.role.trim();
  const so = shortOrg(org, p.orgShort);
  const tails = current
    ? [`, Ella's pick for AI ${noun}`, ", Ella's AI pick", ", Ella's pick", " | Ella", ""]
    : [`, featured by Ella for AI ${noun}`, ", featured by Ella", " | Ella", ""];
  // Keep as much of the role as fits, then as much of the tail; the organization is shortened last.
  const roles = [...new Set([role, firstClause(role), role.split(",")[0].trim()])];
  const cands: string[] = [];
  for (const r of roles) for (const t of tails) {
    cands.push(`${p.name}: ${r} at ${org}${t}`);
    if (so !== org) cands.push(`${p.name}: ${r} at ${so}${t}`);
  }
  for (const t of tails) cands.push(`${p.name}: ${so}${t}`);
  cands.push(`${p.name}: ${roles[roles.length - 1]} at ${so}`, `${p.name}: ${so}`, p.name);
  const title = fitting(cands, TITLE_MAX) ?? trimTo(p.name, TITLE_MAX);
  const lead = p.why ? sentences(p.why) : [];
  const body = lead.length ? lead : p.short ? [p.short] : p.status ? [p.status] : [];
  const why = current ? `Ella's pick for AI ${noun}.` : `Featured by Ella for AI ${noun}.`;
  const description = fill(`${role.replace(/;\s*/g, ", ")} at ${org}.`, [...body.slice(0, 1), why], DESC_MAX);
  return { title, description };
}

export type SnippetDirPerson = { name: string; roleLine: string | null; org: string | null; overview: string | null };

/** Directory-only people were never picked for a list, so the wording says "in Ella's AI directory". */
export function directorySnippet(p: SnippetDirPerson) {
  const role = (p.roleLine ?? "").trim(), org = (p.org ?? "").trim();
  const so = org ? shortOrg(org) : "";
  const tails = [", in Ella's AI directory", ", Ella's AI directory", " | Ella's directory", ""];
  const roles = role ? [...new Set([role, firstClause(role), role.split(",")[0].trim()])] : [""];
  const cands: string[] = [];
  // Saying "directory" matters more than the longest role, so the tail is dropped last.
  for (const t of tails) for (const r of roles) {
    const who = r && org ? `${r} at ${org}` : r || org;
    if (who) cands.push(`${p.name}: ${who}${t}`);
    const short = r && so ? `${r} at ${so}` : "";
    if (short && so !== org) cands.push(`${p.name}: ${short}${t}`);
  }
  for (const t of tails.slice(0, 3)) cands.push(`${p.name}${t.replace(/^ \|/, ",")}`);
  cands.push(p.name);
  const title = fitting(cands, TITLE_MAX) ?? trimTo(p.name, TITLE_MAX);
  const who = role && org ? `${role} at ${org}` : role || org;
  const overview = p.overview ? sentences(p.overview) : [];
  const description = overview.length
    ? fill("", overview, DESC_MAX)
    : trimTo(`${p.name}${who ? `: ${who}` : ""}. Listed in Ella's AI directory, with public sources.`, DESC_MAX);
  return { title, description };
}

/**
 * A list page description: a short lead, then all five names when they fit. Leads are tried in order
 * (the intro's first sentence, the list's blurb, a plain line); if no lead fits all names, the first
 * lead gets as many whole names as fit.
 */
export function categoryDescription(leads: string[], names: string[], max = DESC_MAX): string {
  const heads = leads.map((l) => sentences(l)[0] ?? "").filter(Boolean);
  const line = (head: string, list: string[]) => `${head} Now: ${list.join(", ")}.`;
  for (const h of heads) if (line(h, names).length <= max) return line(h, names);
  const h = heads[0] ?? "";
  let used: string[] = [];
  for (const n of names) { if (line(h, [...used, n]).length > max) break; used = [...used, n]; }
  return used.length ? line(h, used) : trimTo(h, max);
}

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** Walk-through posts are named a-walk-through-the-<list>-list-YYYY-MM-DD. Anything else returns null. */
export function walkThrough(slug: string): { list: string; date: string; label: string } | null {
  const m = slug.match(/^a-walk-through-the-([a-z0-9]+)-list-(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  return { list: m[1], date: `${m[2]}-${m[3]}-${m[4]}`, label: `${MON[Number(m[3]) - 1]} ${Number(m[4])}` };
}

/** Title and description for a blog post; walk-throughs get a search-friendly title, others keep their own. */
export function postSnippet(p: { slug: string; title: string; excerpt: string; metaTitle?: string }, listName?: string, noun?: string) {
  const description = trimTo(p.excerpt, DESC_MAX);
  if (p.metaTitle) return { title: p.metaTitle, description, custom: true };
  const w = walkThrough(p.slug);
  if (w && listName && noun) {
    const cands = [
      `AI ${noun} to follow: Ella's ${listName} list, ${w.label}`,
      `AI ${noun} to follow: Ella's ${listName} list`,
      `Ella's ${listName} list, ${w.label}: AI ${noun}`,
    ];
    return { title: fitting(cands, TITLE_MAX) ?? trimTo(cands[0], TITLE_MAX), description, custom: true };
  }
  return { title: p.title, description, custom: false };
}
