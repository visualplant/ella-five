// Dated list appearances for a person profile, derived only from published sources:
// the current 5×5, every archived week in data/weekly/, and the current Rising Stars file.
// One entry per distinct (list, date). Nothing is invented.
import fs from "node:fs";
import path from "node:path";
import { walkthroughPath } from "@/lib/blog";
import { defaultVertical, pslug } from "@/lib/verticals";
import { weeks, getWeek, weekLabel } from "@/lib/weekly";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const LIST_ORDER = ["technical", "design", "research", "product", "growth", "rising-stars"];
const RISING_FILE = path.join(process.cwd(), "content", "rising-stars.json");
const RISING_SLUG = "rising-stars";
const RISING_NAME = "Rising Stars";

export type ListAppearance = {
  date: string;
  listSlug: string;
  listName: string;
  href: string;
  label: string;
};

function dateOf(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const d = raw.slice(0, 10);
  return DATE_RE.test(d) ? d : null;
}

function currentListDate(): string | null {
  const v = defaultVertical as { compiled?: string; updated?: string };
  return dateOf(v.compiled) ?? dateOf(v.updated);
}

function hrefFor(listSlug: string, date: string, personSlug: string): string {
  if (listSlug === RISING_SLUG) return `/rising-stars#${personSlug}`;
  const walkthrough = walkthroughPath(listSlug, date);
  if (walkthrough) return walkthrough;
  if (weeks().includes(date)) return `/archive/${date}#col-${listSlug}`;
  return `/${listSlug}`;
}

function labelFor(listSlug: string, listName: string, date: string): string {
  const when = weekLabel(date);
  return listSlug === RISING_SLUG ? `${listName}, ${when}` : `${listName} list, ${when}`;
}

type Hit = { date: string; listSlug: string; listName: string };

function addHit(out: Hit[], seen: Set<string>, hit: Hit) {
  const key = `${hit.listSlug}::${hit.date}`;
  if (seen.has(key)) return;
  seen.add(key);
  out.push(hit);
}

function risingHits(slug: string): Hit[] {
  try {
    const raw = JSON.parse(fs.readFileSync(RISING_FILE, "utf8")) as { people?: unknown };
    const people = Array.isArray(raw.people) ? raw.people : [];
    const hits: Hit[] = [];
    for (const p of people) {
      if (!p || typeof p !== "object") continue;
      const row = p as { slug?: unknown; added?: unknown };
      if (row.slug !== slug) continue;
      const date = dateOf(row.added);
      if (!date) continue;
      hits.push({ date, listSlug: RISING_SLUG, listName: RISING_NAME });
    }
    return hits;
  } catch {
    return [];
  }
}

/** A person's dated list appearances, newest first. Empty when they have none on record. */
export function listAppearancesFor(slug: string): ListAppearance[] {
  if (!slug) return [];
  const hits: Hit[] = [];
  const seen = new Set<string>();

  for (const week of weeks()) {
    const v = getWeek(week);
    if (!v) continue;
    for (const c of v.categories) {
      if (!c.people.some((p) => p.name && pslug(p.name) === slug)) continue;
      addHit(hits, seen, { date: week, listSlug: c.slug, listName: c.name });
    }
  }

  const currentDate = currentListDate();
  if (currentDate) {
    for (const c of defaultVertical.categories) {
      if (!c.people.some((p) => p.name && pslug(p.name) === slug)) continue;
      addHit(hits, seen, { date: currentDate, listSlug: c.slug, listName: c.name });
    }
  }

  for (const hit of risingHits(slug)) addHit(hits, seen, hit);

  hits.sort((a, b) => b.date.localeCompare(a.date) || LIST_ORDER.indexOf(a.listSlug) - LIST_ORDER.indexOf(b.listSlug) || a.listSlug.localeCompare(b.listSlug));
  return hits.map((h) => ({
    ...h,
    href: hrefFor(h.listSlug, h.date, slug),
    label: labelFor(h.listSlug, h.listName, h.date),
  }));
}

