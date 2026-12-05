// Suggest a person for Ella's weekly review. Stored privately; nothing is published from here.
import { storeSuggestion } from "@/lib/dir/suggest";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  if (!b || typeof b !== "object") return Response.json({ ok: false, error: "bad_request" }, { status: 400 });
  const r = await storeSuggestion(req, b);
  if (!r.ok) return Response.json({ ok: false, error: r.error }, { status: r.status });
  return Response.json({ ok: true });
}
