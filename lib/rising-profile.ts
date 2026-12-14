// Profile pages at /people/<slug> for people who are on Rising Stars but not on any top-five list
// (current or archived). Someone on a top-five list keeps their list profile, which already shows
// the Rising Stars appearance through lib/appearances.ts, so they never get a second page here.
import { people } from "@/lib/people";
import { loadRising, type RisingPerson } from "@/lib/rising";

/** The Rising Stars entry for a slug, only when that person has no top-five profile. */
export function risingOnlyPerson(slug: string): RisingPerson | null {
  if (!slug || people().has(slug)) return null;
  return loadRising().people.find((p) => p.slug === slug) ?? null;
}

/** Where a Rising Stars card should link: the top-five profile if there is one, else the Rising Stars profile. */
export function risingProfileHref(slug: string): string {
  const e = people().get(slug);
  return e ? `/${e.home}/${e.slug}` : `/people/${slug}`;
}

/** Slugs that have their own Rising Stars profile page (Rising Stars only, no top-five profile). */
export function risingOnlySlugs(): string[] {
  return loadRising().people.filter((p) => !people().has(p.slug)).map((p) => p.slug);
}
