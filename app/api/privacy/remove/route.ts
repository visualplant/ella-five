import { NextResponse } from "next/server";
import { isValidEmail } from "@/lib/rising";
import { resolveRemoval } from "@/lib/privacy";
import { flagClaimRemoval } from "@/lib/dir/claims";
import { sendRemovalRequest } from "@/lib/resend";

export const dynamic = "force-dynamic";

const MAX_BYTES = 8192;
const MIN_FILL_MS = 1500;
const MAX_FILL_MS = 24 * 60 * 60 * 1000;

function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status });
}

function str(v: unknown, max: number): string {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

async function readBody(req: Request): Promise<Record<string, unknown> | null> {
  const len = Number(req.headers.get("content-length") || 0);
  if (len > MAX_BYTES) return null;
  const ct = (req.headers.get("content-type") || "").toLowerCase();
  if (ct.includes("application/json")) {
    const text = await req.text();
    if (text.length > MAX_BYTES) return null;
    const parsed = JSON.parse(text) as unknown;
    return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : null;
  }
  if (ct.includes("application/x-www-form-urlencoded") || ct.includes("multipart/form-data")) {
    const fd = await req.formData();
    const out: Record<string, unknown> = {};
    for (const [k, v] of fd.entries()) {
      if (typeof v === "string") out[k] = v;
    }
    return out;
  }
  const text = await req.text();
  if (text.length > MAX_BYTES) return null;
  try {
    const parsed = JSON.parse(text) as unknown;
    return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export async function POST(req: Request) {
  const rawLen = Number(req.headers.get("content-length") || 0);
  if (rawLen > MAX_BYTES) return json({ error: "That request is too large." }, 413);

  let body: Record<string, unknown> | null;
  try {
    body = await readBody(req);
  } catch {
    return json({ error: "That request could not be read." }, 400);
  }
  if (!body) return json({ error: "That request is too large or empty." }, 400);

  // Honeypot: look like a success, send nothing.
  const honeypot = str(body.website, 200);
  if (honeypot) return json({ ok: true });

  // Optional minimum fill time. Silently drop likely bots.
  const startedRaw = str(body.started, 20);
  const started = Number(startedRaw);
  if (startedRaw) {
    const age = Date.now() - started;
    if (!Number.isFinite(started) || age < MIN_FILL_MS || age > MAX_FILL_MS) {
      return json({ ok: true });
    }
  }

  const email = str(body.email, 254).toLowerCase();
  const name = str(body.name, 200);
  const url = str(body.url, 500);
  if (!isValidEmail(email)) return json({ error: "Please enter a valid email address." }, 400);
  if (!name) return json({ error: "Please enter the person’s name." }, 400);
  const target = await resolveRemoval(name, url);
  if ("error" in target) return json({ error: target.error }, 400);

  const sent = await sendRemovalRequest({
    email,
    name,
    url,
    kind: target.kind,
    profileName: target.name,
    profilePath: target.kind === "featured" ? target.homePath : undefined,
    claimId: target.kind === "directory" ? target.id : undefined,
    claimStatus: target.kind === "directory" ? target.status : undefined,
    claimProvider: target.kind === "directory" ? target.provider : undefined,
    claimLogin: target.kind === "directory" ? target.login : undefined,
  });
  if (!sent.ok) {
    return json({ error: "I couldn’t send that just now. Please email ella@ellafive.com." }, 503);
  }
  if (target.kind === "directory") {
    await flagClaimRemoval(target.id).catch(() => false);
  }
  return json({ ok: true });
}
