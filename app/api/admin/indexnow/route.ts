import { createHash, timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { listUpdateUrls, pingIndexNow, indexNowEnabled } from "@/lib/indexnow";

// Admin-only manual IndexNow ping, for list changes that ship without a list-update email.
// Same guard as /api/admin/list-update (LIST_UPDATE_ADMIN_TOKEN, Authorization: Bearer <token>).
// POST { changed: ["design", ...], week?: "YYYY-MM-DD" }. Pings only on production; elsewhere it
// returns the URLs it would send with { pinged: false, reason: "not production" }.
export const dynamic = "force-dynamic";
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "cache-control": "no-store" } });

function authorized(req: Request): boolean | null {
  const expected = process.env.LIST_UPDATE_ADMIN_TOKEN;
  if (!expected) return null;
  const m = /^Bearer\s+(.+)$/i.exec(req.headers.get("authorization") || "");
  if (!m) return false;
  const a = createHash("sha256").update(m[1].trim()).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

export async function POST(req: Request) {
  const auth = authorized(req);
  if (auth === null) return json({ error: "Endpoint not configured" }, 503);
  if (!auth) return json({ error: "Unauthorized" }, 401);
  const body = (await req.json().catch(() => null)) as { changed?: unknown; week?: unknown } | null;
  const changed = Array.isArray(body?.changed) ? body!.changed.filter((x): x is string => typeof x === "string") : [];
  const week = typeof body?.week === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.week) ? body.week : undefined;
  const urls = listUpdateUrls(changed, week);
  const result = await pingIndexNow(urls);
  return json({ enabled: indexNowEnabled(), urls, result });
}
