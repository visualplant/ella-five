// Write a person suggestion into the private directory queue.
// Used by the not-found tip path (anyone can send, after email confirmation)
// and by the leftover /api/directory/suggest route.
import { rpc, dbConfigured } from "./db";
import { ipHash } from "./claims";
import { cleanText, isPlausibleName, normalizeUrl } from "./text";

export type SuggestInput = {
  name: unknown;
  link?: unknown;
  note?: unknown;
  query?: unknown;
  website?: unknown;
};

export type SuggestResult =
  | { ok: true; duplicate?: boolean }
  | { ok: false; error: "bad_request" | "name" | "link" | "rate_limited" | "unavailable" | "failed"; status: number };

export function parseSuggestion(b: SuggestInput): { ok: true; name: string; link: string | null; note: string | null; query: string | null } | { ok: false; error: "bad_request" | "name" | "link"; status: number } {
  const name = cleanText(b.name, 80);
  if (!isPlausibleName(name)) return { ok: false, error: "name", status: 400 };
  const rawLink = cleanText(b.link, 300);
  const link = rawLink ? normalizeUrl(rawLink) : null;
  if (rawLink && !link) return { ok: false, error: "link", status: 400 };
  return {
    ok: true,
    name,
    link,
    note: cleanText(b.note, 500) || null,
    query: cleanText(b.query, 100) || null,
  };
}

/** Store the suggestion. Honeypot fields short-circuit as a quiet success. */
export async function storeSuggestion(req: Request, b: SuggestInput, ip?: string): Promise<SuggestResult> {
  if (cleanText(b.website, 200)) return { ok: true };
  const parsed = parseSuggestion(b);
  if (!parsed.ok) return parsed;
  if (!dbConfigured()) return { ok: false, error: "unavailable", status: 503 };
  try {
    const r = await rpc<{ ok: boolean; error?: string; duplicate?: boolean }>("ella_suggest_person", {
      p_name: parsed.name,
      p_link: parsed.link,
      p_note: parsed.note,
      p_query: parsed.query,
      p_ip_hash: ip ?? ipHash(req),
    });
    if (!r.ok) {
      const err = r.error === "rate_limited" ? "rate_limited" : "failed";
      return { ok: false, error: err, status: err === "rate_limited" ? 429 : 400 };
    }
    return { ok: true, duplicate: r.duplicate };
  } catch (e) {
    console.error("suggest failed", (e as Error).message);
    return { ok: false, error: "failed", status: 500 };
  }
}
