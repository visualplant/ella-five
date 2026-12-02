// Directory lookup as JSON: Ella's lists, approved claims, then Wikidata/Wikipedia/GitHub only.
import { directoryLookup } from "@/lib/dir/lookup";
import { cleanText } from "@/lib/dir/text";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const q = cleanText(new URL(req.url).searchParams.get("q"), 100);
  if (q.length < 3) return Response.json({ error: "Query must be at least 3 characters" }, { status: 400 });
  const t0 = Date.now();
  const result = await directoryLookup(q);
  console.log(JSON.stringify({ evt: "directory_lookup", main: result.main.kind, reason: "reason" in result.main ? result.main.reason : null, exact: result.exact.length, ms: Date.now() - t0 }));
  const ttl = result.main.kind === "none" ? 300 : 86400;
  return Response.json(result, { headers: { "Cache-Control": `public, max-age=300, s-maxage=${ttl}` } });
}
