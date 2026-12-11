// Paging for the release-notes calendar and weekly bars: one page per calendar quarter ("Oct – Dec 2026").
// Pure functions, no fs, so client components can use them.
import type { WeekCol } from "./changelog";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export type Page<W> = { key: number; label: string; weeks: W[] };

/** Calendar quarter of a YYYY-MM-DD date as one sortable number. */
export const quarterKey = (d: string) => +d.slice(0, 4) * 4 + Math.floor((+d.slice(5, 7) - 1) / 3);

export function quarterLabel(key: number) {
  const y = Math.floor(key / 4), q = key % 4;
  return `${MONTHS[q * 3]} – ${MONTHS[q * 3 + 2]} ${y}`;
}

function range(keys: number[]) {
  if (!keys.length) return [];
  const out: number[] = [];
  for (let k = Math.min(...keys); k <= Math.max(...keys); k++) out.push(k);
  return out;
}

/**
 * Calendar pages, oldest first. A week that straddles two quarters appears on both pages, with the
 * days outside that quarter left blank.
 */
export function heatPages(weeks: WeekCol[]): Page<WeekCol>[] {
  const keys = weeks.flatMap((w) => w.days).filter((d) => !!d).map((d) => quarterKey(d!.date));
  return range(keys).map((key) => ({
    key,
    label: quarterLabel(key),
    weeks: weeks
      .map((w) => ({ ...w, days: w.days.map((d) => (d && quarterKey(d.date) === key ? d : null)) }))
      .filter((w) => w.days.some(Boolean)),
  }));
}

/** Weekly-bar pages, oldest first. Each week sits on the page of the quarter its Monday falls in. */
export function weekPages(weeks: WeekCol[]): Page<WeekCol>[] {
  return range(weeks.map((w) => quarterKey(w.start))).map((key) => ({
    key,
    label: quarterLabel(key),
    weeks: weeks.filter((w) => quarterKey(w.start) === key),
  }));
}

/** Index of the page that holds `date`, else the last page. */
export function pageIndexFor<W extends { days?: unknown[]; start?: string }>(pages: Page<W>[], date: string | undefined) {
  if (!date) return Math.max(pages.length - 1, 0);
  const k = quarterKey(date);
  const i = pages.findIndex((p) => p.key === k);
  return i >= 0 ? i : Math.max(pages.length - 1, 0);
}
