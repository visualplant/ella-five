// Fetch a public web page for claim verification without reaching private
// networks: http(s) only, default ports, every hop's DNS answers must be
// public addresses, a few redirects at most, small bodies, short timeouts.
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

const MAX_BYTES = 400_000;
const TIMEOUT_MS = 6000;
const MAX_REDIRECTS = 3;

function privateV4(ip: string): boolean {
  const p = ip.split(".").map(Number);
  if (p.length !== 4 || p.some((n) => Number.isNaN(n))) return true;
  const [a, b] = p;
  return (
    a === 0 || a === 10 || a === 127 || a >= 224 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 192 && b === 0) ||
    (a === 198 && (b === 18 || b === 19))
  );
}

function privateIp(ip: string): boolean {
  if (isIP(ip) === 4) return privateV4(ip);
  const v = ip.toLowerCase();
  if (v.startsWith("::ffff:")) return privateV4(v.slice(7));
  return v === "::" || v === "::1" || v.startsWith("fc") || v.startsWith("fd") || v.startsWith("fe80") || v.startsWith("ff");
}

// Test hook: only honoured outside Vercel, so a deployment can never fetch private hosts.
const allowLocal = () => !process.env.VERCEL && process.env.CLAIM_VERIFY_ALLOW_LOCAL === "1";

async function hostIsPublic(host: string): Promise<boolean> {
  if (allowLocal()) return true;
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".internal") || host.endsWith(".local")) return false;
  if (isIP(host)) return !privateIp(host);
  try {
    const addrs = await lookup(host, { all: true });
    return addrs.length > 0 && addrs.every((a) => !privateIp(a.address));
  } catch {
    return false;
  }
}

export type FetchedPage = { url: string; status: number; text: string };

export async function safeFetchText(input: string, accept = "text/html,text/plain;q=0.9,*/*;q=0.1"): Promise<FetchedPage | null> {
  let url = input;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    let u: URL;
    try {
      u = new URL(url);
    } catch {
      return null;
    }
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    if (u.port && !allowLocal()) return null;
    if (u.username || u.password) return null;
    if (!(await hostIsPublic(u.hostname.replace(/^\[|\]$/g, "")))) return null;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    try {
      const r = await fetch(u, {
        redirect: "manual",
        signal: ctrl.signal,
        headers: { accept, "user-agent": "EllaVerify/1.0 (+https://ellafive.com/claim)" },
        cache: "no-store",
      });
      if (r.status >= 300 && r.status < 400) {
        const loc = r.headers.get("location");
        if (!loc) return null;
        url = new URL(loc, u).toString();
        continue;
      }
      const reader = r.body?.getReader();
      if (!reader) return { url: u.toString(), status: r.status, text: "" };
      const chunks: Uint8Array[] = [];
      let total = 0;
      while (total < MAX_BYTES) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        total += value.length;
      }
      reader.cancel().catch(() => {});
      const text = new TextDecoder().decode(Buffer.concat(chunks.map((c) => Buffer.from(c))).subarray(0, MAX_BYTES));
      return { url: u.toString(), status: r.status, text };
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }
  return null;
}
