// Per-load log for badge SVGs. Vercel Routing Middleware runs before the CDN cache, so it sees every
// request for /badge/..., including cache HITs. The log write is fire-and-forget (event.waitUntil), has a
// short timeout and swallows every error: it can never delay or break the SVG response.
// Stored: time, badge path, full Referer, Origin, coarse UA class. Never the IP address or the raw user agent.
import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";

export const config = { matcher: "/badge/:path*" };

const BADGE = /^\/badge\/\d{4}-\d{2}-\d{2}\/(?:design|technical|product|research|growth)\/0[1-5]-(?:light|dark)\.svg$/;

/** Coarse user-agent class. Order matters: proxies and fetchers often look like browsers. */
function uaClass(ua: string): string {
  if (!ua) return "other";
  if (/github-camo/i.test(ua)) return "github-camo";
  if (/GoogleImageProxy|YahooMailProxy|ggpht\.com/i.test(ua)) return "email-proxy";
  if (/Slackbot|Twitterbot|facebookexternalhit|facebot|LinkedInBot|Discordbot|TelegramBot|WhatsApp|SkypeUriPreview|Mastodon|Embedly|Pinterest|redditbot|Applebot-Extended/i.test(ua)) return "social-preview";
  if (/bot\b|bot\/|crawl|spider|slurp|headless|lighthouse|pingdom|uptime|monitor|curl\/|wget|python|node-fetch|axios|undici|go-http|java\/|okhttp|libwww|vercel|scrapy|httpclient/i.test(ua)) return "bot";
  if (/Mozilla\/|Opera\//i.test(ua) && /Chrome|Safari|Firefox|Edg\/|CriOS|FxiOS|Gecko/i.test(ua)) return "browser";
  return "other";
}

async function record(req: NextRequest) {
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_ANON_KEY, token = process.env.DIRECTORY_WRITE_TOKEN;
  if (!url || !key || !token) return;
  const path = req.nextUrl.pathname;
  if (!BADGE.test(path)) return;
  const referer = (req.headers.get("referer") || "").slice(0, 500) || null;
  let host: string | null = null;
  if (referer) { try { host = new URL(referer).hostname.toLowerCase(); } catch { host = null; } }
  const origin = (req.headers.get("origin") || "").slice(0, 200) || null;
  await fetch(`${url.replace(/\/$/, "")}/rest/v1/rpc/ella_log_badge_load`, {
    method: "POST",
    headers: { apikey: key, authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({ write_token: token, p_path: path, p_referer: referer, p_origin: origin, p_referer_host: host, p_ua_class: uaClass(req.headers.get("user-agent") || "") }),
    cache: "no-store",
    signal: AbortSignal.timeout(3000),
  });
}

export function middleware(req: NextRequest, event: NextFetchEvent) {
  if (req.method === "GET") event.waitUntil(record(req).catch(() => {}));
  return NextResponse.next();
}
