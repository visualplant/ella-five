// Public changelog: content/changelog.json, one release per day (America/Los_Angeles), newest first.
// scripts/changelog-add.mjs appends entries; the release pipeline runs it before each production deploy.
import fs from "fs";
import path from "path";

export const CHANGE_TYPES = ["new", "improved", "fixed"] as const;
export type ChangeType = (typeof CHANGE_TYPES)[number];
export const TYPE_LABEL: Record<ChangeType, string> = { new: "New", improved: "Improved", fixed: "Fixed" };

// highlights: notable features, a short title plus 1-3 plain sentences on what changed for visitors and why it matters.
// changes: brief one-line entries for minor fixes and small touches.
export type ChangeEntry = { type: ChangeType; text: string };
export type Highlight = { type: ChangeType; title: string; text: string };
export type Release = { date: string; deploys?: number; highlights?: Highlight[]; changes?: ChangeEntry[] };

export const releaseItems = (r: Release): (ChangeEntry | Highlight)[] => [...(r.highlights ?? []), ...(r.changes ?? [])];
export type Changelog = { since: string; releases: Release[] };

// Paths that are lists, posts, portraits and other editorial content. A production
// deploy that only touches these does not need a changelog entry.
export const CONTENT_PATHS = [
  "content/about.md",
  "content/people/",
  "content/blog/",
  "content/rising-stars.json",
  "content/visibility.json",
  "content/privacy.md",
  "content/changelog.json",
  "data/weekly/",
  "data/verticals/",
  "public/media/",
  "public/blog/",
  "public/ella-portrait.mp4",
  "public/ella-portrait.webp",
  "public/ella.webp",
] as const;

export function isContentPath(p: string) {
  const n = p.replace(/^\.\//, "").replace(/\\/g, "/");
  return CONTENT_PATHS.some((c) => c.endsWith("/") ? n === c.slice(0, -1) || n.startsWith(c) : n === c);
}

export function hasCodeChanges(paths: string[]) {
  return paths.some((p) => !isContentPath(p));
}

const FILE = path.join(process.cwd(), "content", "changelog.json");
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export function validateChangelog(c: Changelog): string[] {
  const errs: string[] = [];
  if (!c || !Array.isArray(c.releases)) return ["releases must be an array"];
  if (!DATE.test(c.since ?? "")) errs.push("since must be YYYY-MM-DD");
  let prev = "9999-99-99";
  const seen = new Set<string>();
  for (const r of c.releases) {
    if (!DATE.test(r.date)) errs.push(`bad date ${r.date}`);
    if (seen.has(r.date)) errs.push(`duplicate release ${r.date}`);
    seen.add(r.date);
    if (r.date >= prev) errs.push(`releases must be newest first (${r.date} after ${prev})`);
    prev = r.date;
    if (r.deploys !== undefined && (!Number.isInteger(r.deploys) || r.deploys < 0)) errs.push(`bad deploys on ${r.date}`);
    if (!releaseItems(r).length) errs.push(`no highlights or changes on ${r.date}`);
    for (const e of releaseItems(r)) {
      if (!CHANGE_TYPES.includes(e.type)) errs.push(`bad type ${e.type} on ${r.date}`);
      if (!e.text?.trim()) errs.push(`empty text on ${r.date}`);
    }
    for (const h of r.highlights ?? []) if (!h.title?.trim()) errs.push(`highlight without a title on ${r.date}`);
  }
  return errs;
}

export function loadChangelog(): Changelog {
  const c = JSON.parse(fs.readFileSync(FILE, "utf8")) as Changelog;
  const errs = validateChangelog(c);
  if (errs.length) throw new Error("content/changelog.json: " + errs.join("; "));
  return c;
}

const order = (t: ChangeType) => CHANGE_TYPES.indexOf(t);
// Brief changes in the order New, Improved, Fixed (stable within a type).
export function sortedChanges(r: Release): ChangeEntry[] {
  return [...(r.changes ?? [])].sort((a, b) => order(a.type) - order(b.type));
}

const ms = (d: string) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10));
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
const DAY = 86400000;

export type DayCell = { date: string; count: number; byType: Record<ChangeType, number>; highlights: Highlight[]; minor: number; changes: ChangeEntry[] };
export type WeekCol = { start: string; days: (DayCell | null)[]; total: number; byType: Record<ChangeType, number> };

function zero(): Record<ChangeType, number> { return { new: 0, improved: 0, fixed: 0 }; }

// Calendar weeks (Monday first) from the first release through `today` (YYYY-MM-DD).
export function calendar(c: Changelog, today: string): WeekCol[] {
  const by = new Map(c.releases.map((r) => [r.date, r]));
  const start = ms(c.since), end = Math.max(ms(today), ...c.releases.map((r) => ms(r.date)));
  const dow = (new Date(start).getUTCDay() + 6) % 7;
  const weeks: WeekCol[] = [];
  for (let w = start - dow * DAY; w <= end; w += 7 * DAY) {
    const col: WeekCol = { start: iso(w), days: [], total: 0, byType: zero() };
    for (let i = 0; i < 7; i++) {
      const t = w + i * DAY;
      if (t < start || t > end) { col.days.push(null); continue; }
      const r = by.get(iso(t));
      const items = r ? releaseItems(r) : [];
      const cell: DayCell = { date: iso(t), count: items.length, byType: zero(), highlights: r?.highlights ?? [], minor: r?.changes?.length ?? 0, changes: r ? sortedChanges(r) : [] };
      for (const e of items) { cell.byType[e.type]++; col.byType[e.type]++; }
      col.total += cell.count;
      col.days.push(cell);
    }
    weeks.push(col);
  }
  return weeks;
}

export function stats(c: Changelog) {
  const changes = c.releases.reduce((n, r) => n + releaseItems(r).length, 0);
  return { releases: c.releases.length, changes, since: c.since, latest: c.releases[0]?.date };
}

export function formatDay(d: string, opts: Intl.DateTimeFormatOptions = { month: "long", day: "numeric", year: "numeric" }) {
  return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...opts }).format(new Date(ms(d)));
}
