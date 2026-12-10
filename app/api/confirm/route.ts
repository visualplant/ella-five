import { NextResponse } from "next/server";
import { enabled, verify, addContacts } from "@/lib/resend";
import { recordTip } from "@/lib/dir/tips";
import { dbConfigured } from "@/lib/dir/db";
import {
  ALL_CAT_SLUGS,
  buildSubscriberSession,
  parseCookieHeader,
  readSubCookie,
  readVotesCookie,
  signSubCookie,
  signVotesCookie,
  SUB_COOKIE,
  toggleRisingVote,
  VOTES_COOKIE,
  SESSION_COOKIE,
} from "@/lib/rising";

/** Tip name for the tip-specific confirm states: from the verified token, else the unsigned `n` hint on the email link. */
const tipNameOf = (name: unknown) => (typeof name === "string" ? name.trim().slice(0, 80) : "");

function tipConfirmUrl(u: URL, s: "tip-error" | "tip-invalid", name: string) {
  const q = new URLSearchParams({ s });
  if (name) q.set("n", name);
  return new URL(`/confirm?${q.toString()}`, u);
}

/** Exception text for logs, with anything token-, email- or secret-like masked. */
function safeError(err: unknown): { message: string; stack?: string } {
  const e = err as Error;
  const scrub = (t: string) =>
    t
      .replace(/token=[^&\s"']+/gi, "token=<redacted>")
      .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[a-z]{2,}/g, "<email>")
      .replace(/[A-Za-z0-9_-]{32,}/g, "<redacted>");
  return { message: scrub(String(e?.message ?? err)), stack: e?.stack ? scrub(e.stack) : undefined };
}

export async function GET(req: Request) {
  try {
    return await handle(req);
  } catch (err) {
    // Never surface a 500 from a link in an email; log without the token or email.
    const u = new URL(req.url);
    const e = safeError(err);
    console.error("confirm: failed", { message: e.message, stack: e.stack, dbConfigured: dbConfigured() });
    // A people-tip link (marked tip=1, or a token that carries a people tip) gets the tip-specific error.
    let name = tipNameOf(u.searchParams.get("n"));
    let isTip = u.searchParams.get("tip") === "1";
    try {
      const p = verify(u.searchParams.get("token") || "", "confirm");
      if (p?.tip && (p.tip.source === "people" || p.next === "/people")) {
        isTip = true;
        name = tipNameOf(p.tip.query) || tipNameOf(p.tip.name) || name;
      }
    } catch { /* ignore */ }
    if (isTip) return NextResponse.redirect(tipConfirmUrl(u, "tip-error", name), 303);
    return NextResponse.redirect(new URL("/confirm?s=error", u), 303);
  }
}

async function handle(req: Request) {
  const u = new URL(req.url);
  const go = (s: string) => NextResponse.redirect(new URL(`/confirm?s=${s}`, u), 303);
  const p = verify(u.searchParams.get("token") || "", "confirm");
  if (!p) {
    if (u.searchParams.get("tip") === "1") {
      console.warn("confirm: people-tip link invalid or expired");
      return NextResponse.redirect(tipConfirmUrl(u, "tip-invalid", tipNameOf(u.searchParams.get("n"))), 303);
    }
    return go("invalid");
  }

  if (enabled() && p.c?.length) {
    const ok = await addContacts(p.e, p.c);
    if (!ok && !p.vote && !p.tip && !p.next) return go("invalid");
  } else if (!enabled() && !p.vote && !p.tip && !p.next) {
    return go("unavailable");
  }

  const cookieHeader = req.headers.get("cookie");
  const existingSub = readSubCookie(parseCookieHeader(cookieHeader, SUB_COOKIE));
  const cats = p.c?.length ? p.c : existingSub?.categories?.length ? existingSub.categories : ALL_CAT_SLUGS;

  const subscriber = buildSubscriberSession(p.e, true, p.m || null, cats);
  const memberSlug = subscriber?.memberSlug || p.m || null;

  let destUrl = new URL("/confirm?s=ok", u);
  let updatedVotesCookie: string | null = null;

  const peopleTip = Boolean(p.tip && (p.tip.source === "people" || p.next === "/people"));

  if (peopleTip && p.tip) {
    // Not-found tips: anyone, after email confirmation. Stored in private.person_tip;
    // the person joins the directory as a pending entry if not already there.
    const stored = await recordTip(req, {
      source: "people",
      name: p.tip.name,
      url: p.tip.url,
      category: p.tip.category,
      note: p.tip.note,
      query: p.tip.query || p.tip.name,
      submittedBy: subscriber?.isListMember && subscriber.memberSlug && subscriber.memberName
        ? { slug: subscriber.memberSlug, name: subscriber.memberName }
        : null,
    });
    const tipName = tipNameOf(p.tip.query) || tipNameOf(p.tip.name);
    console.log("confirm: people tip", {
      ok: stored.ok,
      error: stored.ok ? undefined : stored.error,
      status: stored.ok ? undefined : stored.status,
      dbConfigured: dbConfigured(),
      hasUrl: Boolean(p.tip.url),
    });
    if (!stored.ok && stored.error !== "rate_limited") {
      // Duplicate suggestions already count as ok. A hard failure goes to the tip-specific confirm state.
      destUrl = tipConfirmUrl(u, "tip-error", tipName);
    } else {
      const q = new URLSearchParams({ q: p.tip.name, tipped: p.tip.name });
      destUrl = new URL(`/people?${q.toString()}`, u);
    }
  } else if (p.next === "/rising-stars" || p.vote || p.tip) {
    const params = new URLSearchParams({ verified: "1" });
    let hash = "";

    if (p.vote && memberSlug) {
      const votesCookie = readVotesCookie(parseCookieHeader(cookieHeader, VOTES_COOKIE));
      const toggled = toggleRisingVote(p.vote, memberSlug, votesCookie);
      if (toggled) {
        if (!toggled.upvoted) {
          const reToggled = toggleRisingVote(p.vote, memberSlug, { m: memberSlug, u: toggled.memberUpvotedSlugs });
          if (reToggled) {
            updatedVotesCookie = signVotesCookie(memberSlug, reToggled.memberUpvotedSlugs);
          }
        } else {
          updatedVotesCookie = signVotesCookie(memberSlug, toggled.memberUpvotedSlugs);
        }
        params.set("voted", p.vote);
        hash = `#${p.vote}`;
      }
    }

    if (p.tip && memberSlug && subscriber?.memberName) {
      const stored = await recordTip(req, {
        source: "rising",
        name: p.tip.name,
        url: p.tip.url,
        category: p.tip.category,
        note: p.tip.note,
        submittedBy: { slug: memberSlug, name: subscriber.memberName },
      });
      if (!stored.ok) console.error("confirm: rising tip not saved", stored.error);
      params.set("tipped", p.tip.name);
      hash = "#send-tip";
    }

    destUrl = new URL(`/rising-stars?${params.toString()}${hash}`, u);
  }

  const res = NextResponse.redirect(destUrl, 303);
  res.cookies.set(SUB_COOKIE, signSubCookie(p.e, true, memberSlug, cats), SESSION_COOKIE);
  if (updatedVotesCookie) {
    res.cookies.set(VOTES_COOKIE, updatedVotesCookie, SESSION_COOKIE);
  }
  return res;
}
