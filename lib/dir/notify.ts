// One short internal notice to ella@ellafive.com per new tip or new directory entry.
// Fire-and-forget: one attempt with a timeout, no retries; a failure is logged and skipped.
// The recipient is fixed here on purpose; these notices never go anywhere else.
import { after } from "next/server";

const NOTICE_TO = "ella@ellafive.com";
const TIMEOUT_MS = 8000;

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export type Notice = { kind: string; subject: string; lines: [label: string, value: string][] };

export async function sendNotice(n: Notice): Promise<{ ok: boolean; id?: string }> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from) {
    console.warn(`notice skipped (${n.kind}): email not configured`);
    return { ok: false };
  }
  const text = `${n.lines.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\nElla`;
  const html = `<p>${n.lines.map(([k, v]) => `${esc(k)}: ${esc(v)}`).join("<br/>")}</p><p>Ella</p>`;
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json", "user-agent": "ella-site/1.0" },
      body: JSON.stringify({ from, to: NOTICE_TO, subject: n.subject, text, html }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!r.ok) {
      console.error(`notice failed (${n.kind}): status ${r.status}`);
      return { ok: false };
    }
    const j = (await r.json().catch(() => ({}))) as { id?: string };
    console.log(`notice sent (${n.kind}): resend id ${j.id ?? "unknown"}`);
    return { ok: true, id: j.id };
  } catch (e) {
    console.error(`notice failed (${n.kind}): ${(e as Error).name}`);
    return { ok: false };
  }
}

/** Queue the notice to run after the response is sent. Never blocks or fails the request. */
export function queueNotice(n: Notice): void {
  try {
    after(() => sendNotice(n).then(() => undefined));
  } catch {
    // Outside a request scope: send without awaiting.
    void sendNotice(n);
  }
}
