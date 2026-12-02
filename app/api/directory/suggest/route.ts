// Suggest a person for Ella's weekly review. Stored privately; nothing is published from here.
import { rpc, dbConfigured } from "@/lib/dir/db";
import { ipHash } from "@/lib/dir/claims";
import { cleanText, isPlausibleName, normalizeUrl } from "@/lib/dir/text";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  if (!b || typeof b !== "object") return Response.json({ ok: false, error: "bad_request" }, { status: 400 });
  if (cleanText(b.website, 200)) return Response.json({ ok: true }); // honeypot
  const name = cleanText(b.name, 80);
  if (!isPlausibleName(name)) return Response.json({ ok: false, error: "name" }, { status: 400 });
  const rawLink = cleanText(b.link, 300);
  const link = rawLink ? normalizeUrl(rawLink) : null;
  if (rawLink && !link) return Response.json({ ok: false, error: "link" }, { status: 400 });
  if (!dbConfigured()) return Response.json({ ok: false, error: "unavailable" }, { status: 503 });
  try {
    const r = await rpc<{ ok: boolean; error?: string }>("ella_suggest_person", {
      p_name: name,
      p_link: link,
      p_note: cleanText(b.note, 500) || null,
      p_query: cleanText(b.query, 100) || null,
      p_ip_hash: ipHash(req),
    });
    if (!r.ok) return Response.json({ ok: false, error: r.error || "failed" }, { status: r.error === "rate_limited" ? 429 : 400 });
    return Response.json({ ok: true });
  } catch (e) {
    console.error("suggest failed", (e as Error).message);
    return Response.json({ ok: false, error: "failed" }, { status: 500 });
  }
}
