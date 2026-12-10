import { NextResponse } from "next/server";
import { categories } from "@/lib/data";
import { sendPeopleTipVerify, sendRisingVerify } from "@/lib/resend";
import { recordTip } from "@/lib/dir/tips";
import { cleanText, isPlausibleName, normalizeUrl } from "@/lib/dir/text";
import { publicOrigin } from "@/lib/dir/oauth";
import {
  buildSubscriberSession,
  isValidEmail,
  parseCookieHeader,
  readSubCookie,
  signSubCookie,
  SUB_COOKIE,
  verifyClaimToken,
  SESSION_COOKIE,
} from "@/lib/rising";

const validCats = new Set(categories.map((c) => c.slug));

function tipErrorMessage(error: string): string {
  if (error === "name") return "Please enter the person’s name.";
  if (error === "link") return "That link doesn't look right.";
  if (error === "rate_limited") return "Thanks, that's plenty for now. Please try again later.";
  return "Something went wrong. Please try again.";
}

export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  const cookieHeader = req.headers.get("cookie");

  const existingSub = readSubCookie(parseCookieHeader(cookieHeader, SUB_COOKIE));
  const claimMember = typeof b?.claim === "string" && b.claim ? verifyClaimToken(b.claim) : null;
  const incomingEmail = typeof b?.email === "string" ? b.email.trim().toLowerCase() : "";
  const isSameVerifiedEmail = Boolean(
    incomingEmail && existingSub?.email && incomingEmail === existingSub.email && existingSub.verified,
  );
  const allowClaimedSlug = Boolean(
    claimMember || (!incomingEmail && existingSub?.claimedSlug) || (incomingEmail && existingSub && (!existingSub.email || incomingEmail === existingSub.email)),
  );
  const claimedSlug = claimMember?.slug || (allowClaimedSlug ? existingSub?.claimedSlug : null) || null;
  const cats = existingSub?.categories;

  let subscriber = existingSub;
  let setNewSubCookie = false;

  if (incomingEmail) {
    if (!isValidEmail(incomingEmail)) {
      return NextResponse.json({ code: "INVALID_EMAIL", message: "Please enter a valid email address." }, { status: 400 });
    }
    const verifiedFlag = Boolean(claimMember) || isSameVerifiedEmail || Boolean(!existingSub?.email && existingSub?.verified && existingSub?.claimedSlug);
    subscriber = buildSubscriberSession(incomingEmail, verifiedFlag, claimedSlug, cats);
    setNewSubCookie = true;
  } else if (claimMember && (!subscriber || subscriber.memberSlug !== claimMember.slug || !subscriber.verified)) {
    subscriber = buildSubscriberSession(subscriber?.email || "", true, claimMember.slug, cats);
    setNewSubCookie = true;
  }

  const attachSub = (res: NextResponse) => {
    if (setNewSubCookie && subscriber) {
      res.cookies.set(
        SUB_COOKIE,
        signSubCookie(subscriber.email, subscriber.verified, claimedSlug || (subscriber.verified ? subscriber.memberSlug : null), subscriber.categories),
        SESSION_COOKIE,
      );
    }
    return res;
  };

  const source = b?.source === "people" ? "people" : "rising";

  const name = typeof b?.name === "string" ? b.name.trim() : "";
  // Rising Stars keeps the looser 1–120 check; People tips must be a plausible full name (directory queue).
  if (source === "people") {
    if (!isPlausibleName(name)) {
      return attachSub(
        NextResponse.json({ code: "INVALID_NAME", message: "Please enter the person’s name." }, { status: 400 }),
      );
    }
  } else if (!name || name.length > 120) {
    return attachSub(
      NextResponse.json({ code: "INVALID_NAME", message: "Please enter the person’s name." }, { status: 400 }),
    );
  }

  // Same link rules as recordTip (cleanText + normalizeUrl), applied before any verify email goes out,
  // so a link that the confirm step would reject is caught here. Bare domains like "jsn.io" are accepted.
  const rawUrl = cleanText(b?.url, 300);
  let url: string | null = typeof b?.url === "string" && b.url.trim() ? b.url.trim() : null;
  if (url && !/^https?:\/\//i.test(url)) {
    url = `https://${url}`;
  }
  // People tips: store the link exactly as recordTip will normalize it at confirm time.
  if (source === "people") url = rawUrl ? normalizeUrl(rawUrl) : null;
  if (source === "people" && rawUrl && !url) {
    return NextResponse.json(
      { code: "INVALID_LINK", field: "url", message: "That link doesn't look right. Try a full link or a domain, like jsn.io." },
      { status: 400 },
    );
  }

  const category = typeof b?.category === "string" && validCats.has(b.category) ? b.category : null;
  const note = typeof b?.note === "string" && b.note.trim() ? b.note.trim().slice(0, 1000) : null;
  const query = typeof b?.query === "string" ? b.query.trim().slice(0, 100) : "";

  // People not-found tips: anyone can send. Membership is not checked here.
  // Confirmed tips are stored in private.person_tip and the person joins the
  // directory as a pending entry if they are not already there.
  if (source === "people") {
    if (!subscriber) {
      return NextResponse.json(
        { code: "NEEDS_EMAIL", message: "Enter your email to send a tip to Ella." },
        { status: 401 },
      );
    }
    if (!subscriber.email || !isValidEmail(subscriber.email)) {
      return attachSub(
        NextResponse.json({ code: "INVALID_EMAIL", message: "Please enter a valid email address." }, { status: 400 }),
      );
    }
    const pending = { name, url, category, note, query: query || null, source: "people" as const };
    if (!subscriber.verified) {
      const origin = publicOrigin(req);
      await sendPeopleTipVerify({
        email: subscriber.email,
        tip: pending,
        origin,
      }).catch(() => {});
      return attachSub(
        NextResponse.json(
          {
            code: "NEEDS_VERIFICATION",
            message: `Check your inbox (${subscriber.email}) for a one-click link to confirm your email and send your tip (${name}) to Ella.`,
            subscriber,
          },
          { status: 202 },
        ),
      );
    }
    const stored = await recordTip(req, {
      source: "people",
      name,
      url,
      category,
      note,
      query: query || name,
      submittedBy: subscriber.isListMember && subscriber.memberSlug && subscriber.memberName
        ? { slug: subscriber.memberSlug, name: subscriber.memberName }
        : null,
    });
    if (!stored.ok) {
      return attachSub(NextResponse.json({ ok: false, code: stored.error.toUpperCase(), message: tipErrorMessage(stored.error), subscriber }, { status: stored.status }));
    }
    return attachSub(
      NextResponse.json({
        ok: true,
        message: `Thank you. Ella will look into ${name}.`,
        subscriber,
      }),
    );
  }

  if (!subscriber) {
    return NextResponse.json(
      { code: "NEEDS_EMAIL", message: "Enter your email to send a tip to Ella." },
      { status: 401 },
    );
  }

  if (!subscriber.isListMember || !subscriber.memberSlug || !subscriber.memberName) {
    return attachSub(
      NextResponse.json(
        {
          code: "NOT_ON_LIST",
          message: "Only those who made the list can send a person tip to Ella.",
          subscriber,
        },
        { status: 403 },
      ),
    );
  }

  if (!subscriber.verified) {
    const allSlugs = subscriber.categories?.length ? subscriber.categories : categories.map((c) => c.slug);
    const origin = new URL(req.url).origin;
    await sendRisingVerify({
      email: subscriber.email,
      memberSlug: subscriber.memberSlug,
      memberName: subscriber.memberName,
      cats: allSlugs,
      tip: { name, url, category, note },
      origin,
    }).catch(() => {});

    return attachSub(
      NextResponse.json(
        {
          code: "NEEDS_VERIFICATION",
          message: `Check your inbox (${subscriber.email}) for a one-click link to confirm your email and send your tip (${name}) to Ella.`,
          subscriber,
        },
        { status: 202 },
      ),
    );
  }

  const stored = await recordTip(req, {
    source: "rising",
    name,
    url,
    category,
    note,
    submittedBy: { slug: subscriber.memberSlug, name: subscriber.memberName },
  });
  if (!stored.ok) {
    return attachSub(NextResponse.json({ ok: false, code: stored.error.toUpperCase(), message: tipErrorMessage(stored.error), subscriber }, { status: stored.status }));
  }

  return attachSub(
    NextResponse.json({
      ok: true,
      message: `Thank you, ${subscriber.memberName}. Ella will look into ${name}.`,
      subscriber,
    }),
  );
}
