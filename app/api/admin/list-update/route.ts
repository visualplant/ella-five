import { createHash, timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { categories, SITE } from "@/lib/data";
import {
  composeListUpdateEmail,
  LIST_CATEGORY_NAMES,
  LIST_CATEGORY_ORDER,
  MULTI_LIST_SUBJECT,
  MULTI_LIST_SUBJECT_NEEDS_APPROVAL,
  orderSlugs,
  singleListSubject,
  type ListCategoryContent,
} from "@/lib/list-update-email";
import { resendFetch, sendListUpdateEmail, TOPICS } from "@/lib/resend";
import { listUpdateUrls, pingIndexNow } from "@/lib/indexnow";

// Admin-only: emails a list update, one email per subscriber, covering every
// changed category they subscribe to. Guarded by LIST_UPDATE_ADMIN_TOKEN
// (Authorization: Bearer <token>). The response never contains subscriber
// emails, only counts, category combos, and (for test sends) Resend ids.
//
// POST body:
//   {
//     week: "YYYY-MM-DD",          // required when dryRun is false (idempotency)
//     dryRun: true | false,        // required
//     lists: {                     // blurbs for each changed category, 5 items each
//       technical: ["...", "..."],
//       design: ["...", "..."]
//     },
//     changed?: ["technical", "design"],  // defaults to the keys of lists
//     testTo?: "jsn@visualplant.net" | ["jsn@visualplant.net", "visualplant@gmail.com"],
//     testCombos?: [["technical","design","product"], ["research"]]
//        // test mode only: each combo is sent to every testTo address
//   }
//
// Next week: one dry-run call with all changed lists, then a testTo call,
// then one real send (dryRun: false, no testTo) after Jason approves any
// multi-list subject and the send itself. Do not call this once per category.
export const dynamic = "force-dynamic";
export const maxDuration = 300;

const SEGMENT_NAME = "Ella - Subscribers";
const TEST_ADDRESSES = ["jsn@visualplant.net", "visualplant@gmail.com"] as const;
const TEST_ADDRESS_SET = new Set<string>(TEST_ADDRESSES);
const SEND_GAP_MS = 300; // ~3 req/s, well under Resend's 10 req/s team limit
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "cache-control": "no-store" } });

function authorized(req: Request): boolean | null {
  const expected = process.env.LIST_UPDATE_ADMIN_TOKEN;
  if (!expected) return null;
  const m = /^Bearer\s+(.+)$/i.exec(req.headers.get("authorization") || "");
  if (!m) return false;
  // Hash both sides so lengths match and the comparison is constant time.
  const a = createHash("sha256").update(m[1].trim()).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

function emailHash(email: string) {
  return createHash("sha256").update(email.trim().toLowerCase()).digest("hex").slice(0, 16);
}

function idempotencyKey(week: string, slugs: string[], email: string, test: boolean) {
  return `${test ? "ella-lu-test" : "ella-lu"}:${week}:${slugs.join("+")}:${emailHash(email)}`;
}

async function findSegmentId(): Promise<string | null> {
  let after = "";
  for (let page = 0; page < 50; page++) {
    const r = await resendFetch(`/segments?limit=100${after ? `&after=${after}` : ""}`);
    if (!r.ok) break;
    const j = (await r.json()) as { data?: { id: string; name: string }[]; has_more?: boolean };
    const hit = j.data?.find((s) => s.name === SEGMENT_NAME);
    if (hit) return hit.id;
    if (!j.has_more || !j.data?.length) break;
    after = j.data[j.data.length - 1].id;
  }
  return process.env.RESEND_AUDIENCE_ID || null;
}

type Contact = { id: string; email: string; unsubscribed?: boolean };
async function listSegmentContacts(segmentId: string): Promise<Contact[]> {
  const out: Contact[] = [];
  let after = "";
  for (let page = 0; page < 1000; page++) {
    const r = await resendFetch(`/contacts?segment_id=${encodeURIComponent(segmentId)}&limit=100${after ? `&after=${after}` : ""}`);
    if (!r.ok) throw new Error(`Resend list contacts failed (${r.status})`);
    const j = (await r.json()) as { data?: Contact[]; has_more?: boolean };
    out.push(...(j.data || []));
    if (!j.has_more || !j.data?.length) break;
    after = j.data[j.data.length - 1].id;
    await sleep(SEND_GAP_MS);
  }
  return out;
}

async function optedInSlugs(contactId: string, wanted: string[]): Promise<string[]> {
  const wantedIds = new Map<string, string>();
  for (const slug of wanted) {
    const id = TOPICS[slug];
    if (id) wantedIds.set(id, slug);
  }
  const opted = new Set<string>();
  let after = "";
  for (let page = 0; page < 20; page++) {
    const r = await resendFetch(`/contacts/${encodeURIComponent(contactId)}/topics?limit=100${after ? `&after=${after}` : ""}`);
    if (!r.ok) throw new Error(`Resend contact topics failed (${r.status})`);
    const j = (await r.json()) as { data?: { id: string; subscription: string }[]; has_more?: boolean };
    for (const t of j.data || []) {
      const slug = wantedIds.get(t.id);
      if (slug && t.subscription === "opt_in") opted.add(slug);
    }
    if (!j.has_more || !j.data?.length) break;
    after = j.data[j.data.length - 1].id;
  }
  return orderSlugs(opted);
}

function parseTestTo(raw: unknown): { testTo?: string[]; error?: string } {
  if (raw == null || raw === "") return {};
  const list = Array.isArray(raw) ? raw : [raw];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const item of list) {
    if (typeof item !== "string") return { error: "testTo must be an address or an array of addresses" };
    const email = item.trim().toLowerCase();
    if (!TEST_ADDRESS_SET.has(email)) {
      return { error: `testTo may only be ${TEST_ADDRESSES.join(" or ")}` };
    }
    if (!seen.has(email)) {
      seen.add(email);
      out.push(email);
    }
  }
  return { testTo: out };
}

function parseItems(raw: unknown, slug: string): { items?: string[]; error?: string } {
  const arr = Array.isArray(raw) ? raw : raw && typeof raw === "object" && Array.isArray((raw as { items?: unknown }).items) ? (raw as { items: unknown[] }).items : null;
  if (!arr) return { error: `lists.${slug} must be an array of blurb strings` };
  const items: string[] = [];
  for (const item of arr) {
    if (typeof item !== "string" || !item.trim()) return { error: `lists.${slug} has an empty or non-string blurb` };
    items.push(item.trim());
  }
  if (!items.length) return { error: `lists.${slug} must include at least one blurb` };
  return { items };
}

type Parsed = {
  week: string;
  dryRun: boolean;
  changed: string[];
  contents: Record<string, ListCategoryContent>;
  testTo?: string[];
  testCombos?: string[][];
  warnings: string[];
};

function parseBody(b: unknown): { ok: true; value: Parsed } | { ok: false; error: string; extra?: unknown; status?: number } {
  if (!b || typeof b !== "object") return { ok: false, error: "JSON body required" };
  const body = b as Record<string, unknown>;

  if ((body.category || body.textBody || body.htmlBody || body.subject) && body.lists == null) {
    return {
      ok: false,
      error: "This endpoint now sends one combined email per subscriber. Pass { week, lists, dryRun } with every changed category in a single request, instead of calling once per category.",
      status: 400,
    };
  }

  if (body.dryRun !== true && body.dryRun !== false) {
    return { ok: false, error: "dryRun must be true or false" };
  }
  const dryRun = body.dryRun === true;

  const week = typeof body.week === "string" ? body.week.trim() : "";
  if (!dryRun && !/^\d{4}-\d{2}-\d{2}$/.test(week)) {
    return { ok: false, error: "week is required as YYYY-MM-DD when dryRun is false (used for idempotency)" };
  }
  if (week && !/^\d{4}-\d{2}-\d{2}$/.test(week)) {
    return { ok: false, error: "week must be YYYY-MM-DD" };
  }

  if (!body.lists || typeof body.lists !== "object" || Array.isArray(body.lists)) {
    return { ok: false, error: "lists is required: an object of category slug -> blurb strings" };
  }

  const validSlugs = new Set(categories.map((c) => c.slug));
  const lists: Record<string, string[]> = {};
  for (const [slug, raw] of Object.entries(body.lists as Record<string, unknown>)) {
    if (!validSlugs.has(slug)) return { ok: false, error: `Unknown category "${slug}"`, extra: { valid: [...validSlugs] } };
    const parsed = parseItems(raw, slug);
    if (parsed.error || !parsed.items) return { ok: false, error: parsed.error || `lists.${slug} is invalid` };
    lists[slug] = parsed.items;
  }
  if (!Object.keys(lists).length) return { ok: false, error: "lists must include at least one category" };

  let changed: string[];
  if (body.changed == null) {
    changed = orderSlugs(Object.keys(lists));
  } else if (!Array.isArray(body.changed) || body.changed.some((s) => typeof s !== "string")) {
    return { ok: false, error: "changed must be an array of category slugs" };
  } else {
    const unknown = body.changed.filter((s) => !validSlugs.has(s));
    if (unknown.length) return { ok: false, error: `Unknown category in changed: ${unknown.join(", ")}`, extra: { valid: [...validSlugs] } };
    const missing = body.changed.filter((s) => !lists[s]);
    if (missing.length) return { ok: false, error: `changed includes categories missing from lists: ${missing.join(", ")}` };
    changed = orderSlugs(body.changed);
  }
  if (!changed.length) return { ok: false, error: "changed must include at least one category" };

  const testParsed = parseTestTo(body.testTo);
  if (testParsed.error) return { ok: false, error: testParsed.error };
  const testTo = testParsed.testTo;

  let testCombos: string[][] | undefined;
  if (body.testCombos != null) {
    if (!testTo) return { ok: false, error: "testCombos is only valid with testTo" };
    if (!Array.isArray(body.testCombos) || !body.testCombos.length) {
      return { ok: false, error: "testCombos must be an array of category slug arrays" };
    }
    testCombos = [];
    for (const combo of body.testCombos) {
      if (!Array.isArray(combo) || !combo.length || combo.some((s) => typeof s !== "string")) {
        return { ok: false, error: "each testCombos entry must be a non-empty array of slugs" };
      }
      const missing = combo.filter((s) => !lists[s]);
      if (missing.length) return { ok: false, error: `testCombos includes categories missing from lists: ${missing.join(", ")}` };
      testCombos.push(orderSlugs(combo));
    }
  }

  const warnings: string[] = [];
  for (const slug of changed) {
    if (lists[slug].length !== 5) warnings.push(`${slug} has ${lists[slug].length} blurbs; weekly lists are usually five`);
  }

  const nameOf = (slug: string) => categories.find((c) => c.slug === slug)?.name || LIST_CATEGORY_NAMES[slug as keyof typeof LIST_CATEGORY_NAMES] || slug;
  const contents: Record<string, ListCategoryContent> = {};
  for (const slug of Object.keys(lists)) {
    contents[slug] = { slug, name: nameOf(slug), items: lists[slug] };
  }

  return { ok: true, value: { week, dryRun, changed, contents, testTo, testCombos, warnings } };
}

function comboKey(slugs: string[]) {
  return slugs.join("+");
}

function emailFor(slugs: string[], contents: Record<string, ListCategoryContent>) {
  return composeListUpdateEmail({ categories: slugs.map((slug) => contents[slug]), site: SITE });
}

export async function POST(req: Request) {
  const auth = authorized(req);
  if (auth === null) return json({ error: "Endpoint not configured" }, 503);
  if (!auth) return json({ error: "Unauthorized" }, 401);

  const raw = await req.json().catch(() => null);
  const parsed = parseBody(raw);
  if (!parsed.ok) return json({ error: parsed.error, ...((parsed as { extra?: unknown }).extra || {}) }, parsed.status || 400);
  const { week, dryRun, changed, contents, testTo, testCombos, warnings } = parsed.value;

  if (!process.env.RESEND_API_KEY) return json({ error: "RESEND_API_KEY not set" }, 503);
  if (!dryRun && !process.env.EMAIL_FROM) return json({ error: "EMAIL_FROM not set" }, 503);
  if (!process.env.SUBSCRIBE_SECRET) warnings.push("SUBSCRIBE_SECRET not set: unsubscribe links will not verify on production");

  const missingTopics = changed.filter((slug) => !TOPICS[slug]);
  if (missingTopics.length) {
    return json({ error: `RESEND_TOPIC_${missingTopics[0].toUpperCase()} not set` }, 503);
  }

  const sendOne = async (email: string, slugs: string[], test: boolean) => {
    const composed = emailFor(slugs, contents);
    return sendListUpdateEmail({
      email,
      cats: composed.slugs,
      names: composed.names,
      subject: composed.subject,
      textBody: composed.textBody,
      htmlBody: composed.htmlBody,
      idempotencyKey: week ? idempotencyKey(week, composed.slugs, email, test) : undefined,
    });
  };

  // Test mode: only the two allowed addresses; no subscriber lookup.
  if (testTo?.length) {
    const combos = testCombos?.length ? testCombos : [changed];
    const planned = combos.map((slugs) => {
      const composed = emailFor(slugs, contents);
      return {
        categories: slugs,
        subject: composed.subject,
        subjectNeedsApproval: composed.subjectNeedsApproval,
        recipients: testTo.length,
      };
    });
    const base = {
      mode: "test" as const,
      week: week || undefined,
      changed,
      emails: testTo.length * combos.length,
      combos: planned,
      multiListSubject: MULTI_LIST_SUBJECT,
      multiListSubjectNeedsApproval: MULTI_LIST_SUBJECT_NEEDS_APPROVAL,
      warnings,
    };
    if (dryRun) return json({ ...base, dryRun: true });

    if (!process.env.SUBSCRIBE_SECRET) return json({ error: "SUBSCRIBE_SECRET not set; refusing to send" }, 503);

    let sent = 0;
    const results: { combo: string; subject: string; id?: string; error?: string }[] = [];
    const failures: { combo: string; error: string }[] = [];
    for (const slugs of combos) {
      const composed = emailFor(slugs, contents);
      for (const address of testTo) {
        try {
          const r = await sendOne(address, slugs, true);
          if (r.ok) {
            sent++;
            results.push({ combo: comboKey(slugs), subject: composed.subject, id: r.id });
          } else {
            failures.push({ combo: comboKey(slugs), error: r.error || "Resend rejected the send" });
            results.push({ combo: comboKey(slugs), subject: composed.subject, error: r.error || "Resend rejected the send" });
          }
        } catch (e) {
          const error = e instanceof Error ? e.message : "send failed";
          failures.push({ combo: comboKey(slugs), error });
          results.push({ combo: comboKey(slugs), subject: composed.subject, error });
        }
        await sleep(SEND_GAP_MS);
      }
    }
    return json({ ...base, sent, failed: failures.length, results, failures }, failures.length && !sent ? 502 : 200);
  }

  // Real sends need the production signing secret so unsubscribe links work.
  if (!dryRun && !process.env.SUBSCRIBE_SECRET) return json({ error: "SUBSCRIBE_SECRET not set; refusing to send" }, 503);

  try {
    const segmentId = await findSegmentId();
    if (!segmentId) return json({ error: `Segment "${SEGMENT_NAME}" not found` }, 503);
    const contacts = (await listSegmentContacts(segmentId)).filter((c) => !c.unsubscribed && c.email);
    const seen = new Set<string>();
    const recipients: { email: string; slugs: string[] }[] = [];
    let lookupFailures = 0;
    for (const c of contacts) {
      const email = c.email.trim().toLowerCase();
      if (seen.has(email)) continue;
      seen.add(email);
      try {
        const slugs = await optedInSlugs(c.id, changed);
        if (slugs.length) recipients.push({ email, slugs });
      } catch {
        lookupFailures++;
      }
      await sleep(SEND_GAP_MS);
    }

    const comboCounts = new Map<string, { categories: string[]; count: number; subject: string; subjectNeedsApproval: boolean }>();
    for (const r of recipients) {
      const key = comboKey(r.slugs);
      const existing = comboCounts.get(key);
      if (existing) existing.count++;
      else {
        const composed = emailFor(r.slugs, contents);
        comboCounts.set(key, {
          categories: r.slugs,
          count: 1,
          subject: composed.subject,
          subjectNeedsApproval: composed.subjectNeedsApproval,
        });
      }
    }
    const combos = [...comboCounts.values()].sort((a, b) => {
      const ia = LIST_CATEGORY_ORDER.indexOf(a.categories[0] as (typeof LIST_CATEGORY_ORDER)[number]);
      const ib = LIST_CATEGORY_ORDER.indexOf(b.categories[0] as (typeof LIST_CATEGORY_ORDER)[number]);
      if (a.categories.length !== b.categories.length) return b.categories.length - a.categories.length;
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });

    const base = {
      week: week || undefined,
      changed,
      segmentContacts: contacts.length,
      recipients: recipients.length,
      emails: recipients.length,
      combos,
      topicLookupFailures: lookupFailures,
      singleListSubjectExample: changed[0] ? singleListSubject(contents[changed[0]].name) : undefined,
      multiListSubject: MULTI_LIST_SUBJECT,
      multiListSubjectNeedsApproval: MULTI_LIST_SUBJECT_NEEDS_APPROVAL,
      warnings,
    };
    if (dryRun) return json({ ...base, dryRun: true });

    let sent = 0;
    const failures: { index: number; combo: string; error: string }[] = [];
    for (let i = 0; i < recipients.length; i++) {
      const r = recipients[i];
      try {
        const result = await sendOne(r.email, r.slugs, false);
        if (result.ok) sent++;
        else failures.push({ index: i, combo: comboKey(r.slugs), error: result.error || "Resend rejected the send" });
      } catch (e) {
        failures.push({ index: i, combo: comboKey(r.slugs), error: e instanceof Error ? e.message : "send failed" });
      }
      await sleep(SEND_GAP_MS);
    }
    // The real send is the "lists changed" moment: tell IndexNow. pingIndexNow is a no-op outside production.
    const indexNow = await pingIndexNow(listUpdateUrls(changed, week || undefined));
    return json({ ...base, sent, failed: failures.length, failures, indexNow }, failures.length && !sent ? 502 : 200);
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : "Resend error" }, 502);
  }
}
