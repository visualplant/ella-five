// Admin-only queue for Ella's weekly review: suggested people and profile claims.
// Authorization: Bearer <LIST_UPDATE_ADMIN_TOKEN or DIRECTORY_WRITE_TOKEN>.
// GET  → { suggestions, claims } (claim emails reduced to their domain).
// POST { kind: "suggestion" | "claim", id, status, note? } → review one item.
//      suggestion status: pending | approved | rejected | duplicate
//      claim status: approved (only once verified) | rejected
import { createHash, timingSafeEqual } from "node:crypto";
import { rpc, dbConfigured } from "@/lib/dir/db";

export const dynamic = "force-dynamic";

const h = (s: string) => createHash("sha256").update(s).digest();
function authorized(req: Request): boolean {
  const given = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!given) return false;
  return [process.env.LIST_UPDATE_ADMIN_TOKEN, process.env.DIRECTORY_WRITE_TOKEN]
    .filter((t): t is string => Boolean(t))
    .some((t) => timingSafeEqual(h(t), h(given)));
}

export async function GET(req: Request) {
  if (!authorized(req)) return Response.json({ error: "unauthorized" }, { status: 401 });
  if (!dbConfigured()) return Response.json({ error: "unavailable" }, { status: 503 });
  const data = await rpc("ella_directory_queue", { p_limit: 200 });
  return Response.json(data, { headers: { "Cache-Control": "no-store" } });
}

const STATUS = {
  suggestion: new Set(["pending", "approved", "rejected", "duplicate"]),
  claim: new Set(["approved", "rejected"]),
} as const;

export async function POST(req: Request) {
  if (!authorized(req)) return Response.json({ error: "unauthorized" }, { status: 401 });
  if (!dbConfigured()) return Response.json({ error: "unavailable" }, { status: 503 });
  const b = await req.json().catch(() => null);
  const kind = b?.kind === "claim" ? "claim" : b?.kind === "suggestion" ? "suggestion" : null;
  if (!kind || typeof b.id !== "string" || !STATUS[kind].has(b.status)) return Response.json({ error: "bad_request" }, { status: 400 });
  const r = await rpc("ella_directory_review", { p_kind: kind, p_id: b.id, p_status: b.status, p_note: typeof b.note === "string" ? b.note.slice(0, 500) : null });
  return Response.json(r);
}
