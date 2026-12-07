// /<category>/<person> for the default vertical, or /<vertical>/<category> for other verticals.
import { notFound, permanentRedirect } from "next/navigation";
import { people } from "@/lib/people";
import type { Metadata } from "next";
import { defaultVertical, extraVerticals, getVertical, vpath } from "@/lib/verticals";
import { abs, getCategory } from "@/lib/data";
import CategoryView from "@/components/CategoryView";
import PersonView from "@/components/PersonView";
import { isSeoFrozen, categoryTitle, followNoun } from "@/lib/seo";
import { personSnippet } from "@/lib/snippets";

export const dynamicParams = false;
export function generateStaticParams() {
  return [
    ...[...people().values()].flatMap((e) => e.cats.map((cat) => ({ category: cat, sub: e.slug }))),
    ...extraVerticals.flatMap((v) => v.categories.map((c) => ({ category: v.slug, sub: c.slug }))),
  ];
}
type P = { params: Promise<{ category: string; sub: string }> };
const person = (cat: string, sub: string) => { const e = people().get(sub); return e && e.cats.includes(cat) ? e : null; };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { category, sub } = await params;
  const hit = person(category, sub);
  if (hit) {
    const { p } = hit;
    const path = `/${hit.home}/${hit.slug}`;
    const description = `${p.role}, ${p.org}. ${p.short}`;
    if (isSeoFrozen(hit.slug)) {
      const t = `${p.name} – Ella`;
      return { title: { absolute: t }, description, alternates: { canonical: path }, openGraph: { title: t, description: p.short }, twitter: { card: "summary_large_image", title: t, description: p.short } };
    }
    // Unique, descriptive snippet from the person's own cited fields; the same text feeds Open Graph and Twitter.
    // The Open Graph image still comes from this route's opengraph-image file.
    const snip = personSnippet(p, followNoun(hit.c), hit.current);
    return {
      title: { absolute: snip.title },
      description: snip.description,
      alternates: { canonical: path },
      openGraph: { type: "profile", url: abs(path), siteName: "Ella", title: snip.title, description: snip.description },
      twitter: { card: "summary_large_image", title: snip.title, description: snip.description },
    };
  }
  const v = getVertical(category); const c = v && getCategory(sub, v);
  if (!v || !c) return {};
  const title = v.slug === defaultVertical.slug ? categoryTitle(c) : `${c.name} – Ella – ${v.title}`;
  return { title: { absolute: title }, alternates: { canonical: vpath(v, c.slug) }, openGraph: { type: "website", url: abs(vpath(v, c.slug)), title } };
}
export default async function Page({ params }: P) {
  const { category, sub } = await params;
  const hit = person(category, sub);
  if (hit) { if (hit.home !== category) permanentRedirect(`/${hit.home}/${hit.slug}`); return <PersonView v={hit.v} c={hit.c} p={hit.p} appeared={hit.appeared} />; }
  const v = extraVerticals.find((x) => x.slug === category); const c = v && getCategory(sub, v);
  if (!v || !c) notFound();
  return <CategoryView v={v} c={c} />;
}
