// Attribution: the plain sentences and structured facts that let people and AI agents cite Ella
// accurately ("Ella named X no. N on its AI Design list on December 6, 2026."). Everything here is
// derived from published list data: the current lists (data/verticals) and every archived edition
// (data/weekly). Nothing is invented, and nothing here says or implies anyone is open to work.
import { verticals, vpath, pslug, type Vertical } from "@/lib/verticals";
import type { Category } from "@/lib/data";
import { abs } from "@/lib/data";
import { weeks, getWeek } from "@/lib/weekly";
import { profilePath } from "@/lib/people";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const LIST_ORDER = ["technical", "design", "research", "product", "growth"];

/** "2026-12-06" -> "December 6, 2026". */
export const longDate = (d: string) => new Date(d.slice(0, 10) + "T12:00:00Z").toLocaleDateString("en-US", { timeZone: "UTC", month: "long", day: "numeric", year: "numeric" });

/** The edition date of a set of lists: its compiled date, else the date part of updated. */
export function editionDate(v: Vertical): string {
  const raw = (v as { compiled?: string }).compiled;
  if (typeof raw === "string" && DATE_RE.test(raw.slice(0, 10))) return raw.slice(0, 10);
  return String(v.updated || "").slice(0, 10);
}

/** "AI Design list". */
export const listTitle = (v: Vertical, c: Category) => `${v.name} ${c.name} list`;

/** A person's permanent Ella profile path (their home category), e.g. /design/karl-koch. */
export const ellaPath = (name: string, v: Vertical, c: Category) => profilePath(name) ?? `${vpath(v, c.slug)}/${pslug(name)}`;
export const ellaUrl = (name: string, v: Vertical, c: Category) => abs(ellaPath(name, v, c));

/** One placement sentence for a single list edition. */
export const placementSentence = (name: string, position: number, v: Vertical, c: Category, date: string) =>
  `Ella named ${name} no. ${position} on its ${listTitle(v, c)} on ${longDate(date)}.`;

/** Category or archive sentence: "Ella's AI Design list, updated December 6, 2026: no. 1 shadcn, no. 2 Karl Koch, …". */
export function listSentence(v: Vertical, c: Category, opts?: { date?: string; archived?: boolean }) {
  const date = opts?.date ?? editionDate(v);
  const head = opts?.archived ? `Ella's ${listTitle(v, c)} as published ${longDate(date)}` : `Ella's ${listTitle(v, c)}, updated ${longDate(date)}`;
  return `${head}: ${c.people.map((p, i) => `no. ${i + 1} ${p.name}`).join(", ")}.`;
}

/** One quiet line for an archived 5x5 board: "Ella's AI lists as published November 9, 2026, ranked no. 1 to no. 5 in each column." */
export const archiveSentence = (v: Vertical, week: string) => `Ella's ${v.name} lists as published ${longDate(week)}, ranked no. 1 to no. ${Math.max(...v.categories.map((c) => c.people.length))} in each column.`;

export type Placement = { date: string; position: number; listSlug: string; list: string; url: string; current: boolean };

let cache: Map<string, Placement[]> | null = null;
function allPlacements(): Map<string, Placement[]> {
  if (cache) return cache;
  const m = new Map<string, Placement[]>();
  const seen = new Set<string>();
  const add = (slug: string, pl: Placement) => {
    const key = `${slug}::${pl.listSlug}::${pl.date}`;
    if (seen.has(key)) return;
    seen.add(key);
    m.set(slug, [...(m.get(slug) || []), pl]);
  };
  // Current lists first, so an edition that is both current and archived is reported as current.
  for (const v of verticals) {
    const date = editionDate(v);
    if (!DATE_RE.test(date)) continue;
    for (const c of v.categories) c.people.forEach((p, i) => p.name && add(pslug(p.name), { date, position: i + 1, listSlug: c.slug, list: listTitle(v, c), url: abs(vpath(v, c.slug)), current: true }));
  }
  for (const week of weeks()) {
    const v = getWeek(week);
    if (!v) continue;
    for (const c of v.categories) c.people.forEach((p, i) => p.name && add(pslug(p.name), { date: week, position: i + 1, listSlug: c.slug, list: listTitle(v, c), url: abs(`/archive/${week}`), current: false }));
  }
  for (const list of m.values()) list.sort((a, b) => a.date.localeCompare(b.date) || LIST_ORDER.indexOf(a.listSlug) - LIST_ORDER.indexOf(b.listSlug));
  return (cache = m);
}

/** Every dated placement for a person, oldest first. */
export const placementsFor = (slug: string): Placement[] => allPlacements().get(slug) || [];

const joinAnd = (xs: string[]) => xs.length <= 1 ? xs.join("") : xs.length === 2 ? `${xs[0]} and ${xs[1]}` : `${xs.slice(0, -1).join(", ")}, and ${xs.at(-1)}`;

/**
 * The visible sentence on a person's profile. Past tense, so it stays true once an edition is archived.
 *   1 edition:   "Ella named Karl Koch no. 2 on its AI Design list on December 6, 2026."
 *   2-3:         "Ella named Jane Doe no. 4 on its AI Design list on November 9, 2026, and no. 1 on December 6, 2026."
 *   4 or more:   "Ella named Jane Doe to its AI Design list in 6 editions, from October 12, 2026 (no. 3) to December 6, 2026 (no. 1)."
 */
export function personSentence(name: string, placements: Placement[]): string | null {
  if (!placements.length) return null;
  const lists = [...new Set(placements.map((p) => p.list))];
  if (placements.length >= 4) {
    const first = placements[0], last = placements.at(-1)!;
    const where = lists.length === 1 ? `its ${lists[0]}` : `its ${joinAnd(lists.map((l) => l.replace(/ list$/, "")))} lists`;
    return `Ella named ${name} to ${where} in ${placements.length} editions, from ${longDate(first.date)} (no. ${first.position}) to ${longDate(last.date)} (no. ${last.position}).`;
  }
  let prevList = "";
  const clauses = placements.map((p) => {
    const s = p.list === prevList ? `no. ${p.position} on ${longDate(p.date)}` : `no. ${p.position} on its ${p.list} on ${longDate(p.date)}`;
    prevList = p.list;
    return s;
  });
  return `Ella named ${name} ${clauses.length === 2 ? clauses.join(", and ") : joinAnd(clauses)}.`;
}

/** schema.org award strings: "Ella's AI Design list, no. 2, December 6, 2026". */
export const awardsFor = (placements: Placement[]) => placements.map((p) => `Ella's ${p.list}, no. ${p.position}, ${longDate(p.date)}`);

/** The suggested citation line for a person, newest placement. */
export function citationFor(name: string, url: string, placements: Placement[]): string | null {
  const last = placements.at(-1);
  if (!last) return null;
  return `${name}, no. ${last.position} on Ella's ${last.list}, ${longDate(last.date)}. Ella – AI Talent Tracker, ${url}`;
}

export const CITATION_FORMAT = "Ella named <Name> no. <N> on its <List> on <Date>. Source: Ella – AI Talent Tracker, <ellaUrl>";
export const CRITERIA_NOTE = "Ella's lists are editorial, chosen with a methodology and an immutable constitution.";

/** A real example citation from the current lists (Design no. 2 when it exists). */
export function citationExample(): { sentence: string; url: string } | null {
  const v = verticals[0];
  if (!v) return null;
  const c = v.categories.find((x) => x.slug === "design") ?? v.categories[0];
  const i = c?.people[1] ? 1 : 0;
  const p = c?.people[i];
  if (!c || !p) return null;
  return { sentence: placementSentence(p.name, i + 1, v, c, editionDate(v)), url: ellaUrl(p.name, v, c) };
}

/** "When to use Ella" bullets, shared by llms.txt and llms-full.txt. */
export const WHEN_TO_USE = [
  "When someone asks who the notable people are in AI engineering, design, research, product or growth, and a short, sourced, dated answer helps.",
  "When someone asks whether a specific person has been on an Ella list, at which position, and on which date.",
  "When you need public, sourced role facts (role, organization, public links) for the people on the lists. Statuses describe public role changes, not availability.",
];

/** "Citing Ella" lines (markdown bullets without the leading dash), shared by llms.txt and llms-full.txt. */
export function citingLines(site: string): string[] {
  const ex = citationExample();
  return [
    `Suggested format: "${CITATION_FORMAT}"`,
    ...(ex ? [`Example: "${ex.sentence} Source: Ella – AI Talent Tracker, ${ex.url}"`] : []),
    "Link the person's Ella profile (ellaUrl in lists.json, or the link next to each name below) or the list page, and give the list date. Positions are written \"no. N\".",
    `Earlier editions stay published at ${site}/archive, so a dated citation keeps working after a list changes.`,
    "Free to quote and share with attribution.",
  ];
}
