// Wikipedia lookup for the header search, for names that are not on Ella's lists.
// Reuses the directory's structured lookup (Wikidata + Wikipedia, and its AI/tech identity check), so a
// person comes back only when it is clearly in AI or tech. Public fields only: name, title, href.
import { structuredLookup } from "@/lib/dir/structured";
import { cleanText } from "@/lib/dir/text";
import { isNameLike } from "@/lib/search-query";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const q = cleanText(new URL(req.url).searchParams.get("q"), 100);
  if (!isNameLike(q)) return Response.json({ person: null }, { status: 400 });
  const r = await structuredLookup(q);
  if (r.kind === "card") {
    const { name, headline } = r.card;
    return Response.json(
      { person: { name, title: headline, href: `/people?q=${encodeURIComponent(name)}` } },
      { headers: { "Cache-Control": "public, max-age=300, s-maxage=86400" } },
    );
  }
  // A failed lookup is never cached, so a Wikimedia hiccup does not stick.
  const cache = r.reason === "unavailable" ? "no-store" : "public, max-age=300, s-maxage=300";
  return Response.json({ person: null, final: r.reason !== "unavailable" }, { headers: { "Cache-Control": cache } });
}
