// Public search index for the header autocomplete. WHITELIST ONLY: name, role, org,
// category labels and profile hrefs. Never read list-members emails or /workspace/ella/private.
import { categories } from "@/lib/data";
import { people } from "@/lib/people";
import type { Person } from "@/lib/data";
import { categoryName, loadRising } from "@/lib/rising";
import { defaultVertical, pslug } from "@/lib/verticals";
import { weeks, getWeek } from "@/lib/weekly";

export type SearchHit = {
  id: string;
  name: string;
  href: string;
  secondary: string;
  /** Role, org and category names: matched together with the name. */
  keywords: string[];
  /** Icon category: where the person ranks highest (best rank on any list, newest edition on ties); "rising" for Rising Stars only. */
  cat?: string;
  /** Role and org only (no category names), for the strict /people lookup. */
  core: string[];
  /** Separate fields for ranking: org before role/headline/category. Never published. */
  role?: string;
  org?: string;
  categories?: string[];
  /** Profile prose (why, short, status, products, notable...). Matches here are "mentions", never name matches. */
  mentions: string[];
};

function line(role: string, org: string, place: string) {
  const who = [role, org].filter((s) => s && s.trim()).join(" · ");
  return who ? `${who} · ${place}` : place;
}

// Every public text field on the profile page. These are "mentions": a search for anything written
// there (e.g. a name in "Why chosen") finds the person only in the header's "Mentioned in" group.
function profileText(p: Person): string[] {
  return [
    p.orgShort, p.tag, p.location, p.status, p.short, p.signal, p.why,
    ...(p.products ?? []).map((x) => x.name),
    ...(p.notable ?? []).map((x) => x.title),
  ].filter((s): s is string => !!s && !!s.trim());
}

// Category where each person holds their best rank across the current list and every archived edition.
// Ties go to the newer edition, then to the site's category order.
function bestCategories(): Map<string, string> {
  const best = new Map<string, { rank: number; ed: number; ci: number; cat: string }>();
  const editions = [defaultVertical, ...weeks().map((w) => getWeek(w))].filter((v): v is NonNullable<typeof v> => !!v);
  editions.forEach((v, ed) => v.categories.forEach((c, ci) => c.people.forEach((p, rank) => {
    const slug = pslug(p.name);
    const cur = best.get(slug);
    if (!cur || rank < cur.rank || (rank === cur.rank && (ed < cur.ed || (ed === cur.ed && ci < cur.ci)))) best.set(slug, { rank, ed, ci, cat: c.slug });
  })));
  return new Map([...best].map(([k, v]) => [k, v.cat]));
}

export function searchPeople(): SearchHit[] {
  const bestCat = bestCategories();
  const hits: SearchHit[] = [];
  const seen = new Set<string>();

  for (const e of people().values()) {
    const homeName = categories.find((c) => c.slug === e.home)?.name || e.home;
    const catNames = e.cats.map((slug) => categories.find((c) => c.slug === slug)?.name || slug);
    hits.push({
      id: `list:${e.slug}`,
      name: e.p.name,
      href: `/${e.home}/${e.slug}`,
      secondary: line(e.p.role, e.p.org, homeName),
      keywords: [e.p.role, e.p.org, ...catNames].filter(Boolean),
      cat: bestCat.get(e.slug) ?? e.home,
      core: [e.p.role, e.p.org].filter(Boolean),
      role: e.p.role, org: e.p.org, categories: catNames,
      mentions: profileText(e.p),
    });
    seen.add(e.slug);
  }

  for (const p of loadRising().people) {
    if (seen.has(p.slug)) continue;
    const cat = categoryName(p.category);
    hits.push({
      id: `rising:${p.slug}`,
      name: p.name,
      href: `/rising-stars#${p.slug}`,
      secondary: line(p.role, p.org, "Rising Stars"),
      keywords: [p.role, p.org, cat, "Rising Stars"].filter(Boolean),
      cat: "rising",
      core: [p.role, p.org].filter(Boolean),
      role: p.role, org: p.org, categories: [cat, "Rising Stars"].filter(Boolean),
      mentions: [],
    });
    seen.add(p.slug);
  }

  return hits;
}
