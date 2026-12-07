// Site search for the header autocomplete (no API key; the keyed developer API is /api/v1/search).
// Returns only public fields: id, name, href, secondary (and cat or dir).
// `results` match by name, role, org or category (directory-only people carry `dir: true`). `mentioned` holds people found only through profile
// text, shown separately under "Mentioned in"; nobody is in both.
import { siteSearch } from "@/lib/public";
import { publishedDirectoryIndex } from "@/lib/dir/people-db";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get("q") ?? "").slice(0, 100);
  const body = siteSearch(q, await publishedDirectoryIndex());
  if ("error" in body) return Response.json({ results: [], mentioned: [] }, { status: 400 });
  return Response.json(
    { results: body.results.slice(0, 20), mentioned: body.mentioned.slice(0, 10) },
    { headers: { "Cache-Control": "public, max-age=60, s-maxage=300" } },
  );
}
