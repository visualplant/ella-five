// Weekly archive: Ella saves each Monday's lists to /workspace/ella/weekly/YYYY-MM-DD.json;
// scripts/sync-weekly.sh copies them into data/weekly/ (committed) so builds from git archive include them.
import fs from "node:fs";
import path from "node:path";
import { applyPeopleOverrides } from "@/lib/overrides";
import type { Vertical } from "@/lib/verticals";
const DIR = path.join(process.cwd(), "data", "weekly");
export const weeks = (): string[] => { try { return fs.readdirSync(DIR).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).map((f) => f.slice(0, 10)).sort().reverse(); } catch { return []; } };
export const getWeek = (d: string): Vertical | null => { try { return applyPeopleOverrides(JSON.parse(fs.readFileSync(path.join(DIR, d + ".json"), "utf8")), false); } catch { return null; } };
export const weekLabel = (d: string) => new Date(d + "T12:00:00Z").toLocaleDateString("en-US", { timeZone: "UTC", month: "short", day: "numeric", year: "numeric" });
// Newest-first weeks(). Prev is the older edition; next is the newer one, or home for the newest archive.
export function archiveNeighbors(week: string): { prev: { href: string; name: string } | null; next: { href: string; name: string } } {
  const all = weeks();
  const i = all.indexOf(week);
  const older = i >= 0 && i < all.length - 1 ? all[i + 1] : null;
  const newer = i > 0 ? all[i - 1] : null;
  return {
    prev: older ? { href: `/archive/${older}`, name: weekLabel(older) } : null,
    next: newer ? { href: `/archive/${newer}`, name: weekLabel(newer) } : { href: "/", name: "Current lists" },
  };
}
