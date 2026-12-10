// Markdown versions of the main public pages, for AI agents. Reached only through next.config rewrites:
// a request whose Accept header includes text/markdown, or a ".md" URL (e.g. /design/karl-koch.md).
// Browsers never send that Accept header, so normal HTML, its caching and the middleware are untouched.
// Unknown paths get a markdown 404. Only public list and page content is used here.
import fs from "node:fs";
import path from "node:path";
import { verticals, vpath, pslug, type Vertical } from "@/lib/verticals";
import { abs, SITE, LICENSE_NOTE, type Category, type Person } from "@/lib/data";
import { people } from "@/lib/people";
import { weeks, getWeek } from "@/lib/weekly";
import { loadPosts } from "@/lib/blog";
import { loadRising } from "@/lib/rising";
import { isSeoFrozen } from "@/lib/seo";
import { SOCIALS, socialLinks } from "@/lib/socials";
import { CRITERIA_NOTE, CITATION_FORMAT, ellaUrl, listSentence, listTitle, longDate, editionDate, personSentence, placementsFor } from "@/lib/attribution";

export const dynamic = "force-dynamic";

const headers = (canonical: string) => ({
  "content-type": "text/markdown; charset=utf-8",
  "cache-control": "private, no-store",
  vary: "Accept",
  "x-robots-tag": "noindex",
  link: `<${canonical}>; rel="canonical"`,
});
const ok = (body: string, canonical: string) => new Response(body.trim() + "\n", { headers: headers(canonical) });
const notFound = (p: string) => new Response([
  "# Not found", "",
  `There is no page at ${SITE}${p}.`, "",
  `- Current lists: ${SITE}/`, `- All lists in one file: ${SITE}/llms-full.txt`, `- JSON: ${SITE}/lists.json`, `- Archive: ${SITE}/archive`, "",
].join("\n"), { status: 404, headers: headers(`${SITE}${p}`) });

const footer = () => ["", "---", "", `Source: Ella – AI Talent Tracker (${SITE}). ${CRITERIA_NOTE}`, `Citation format: ${CITATION_FORMAT}`, LICENSE_NOTE];

function personLine(p: Person, i: number, v: Vertical, c: Category) {
  return `${i + 1}. [${p.name}](${ellaUrl(p.name, v, c)}): ${p.role}, ${p.org}.${p.status ? ` ${p.status}` : ""}`;
}

function listBlock(v: Vertical, c: Category, opts?: { date?: string; archived?: boolean; heading?: string }) {
  return [`${opts?.heading ?? "##"} ${listTitle(v, c)}`, "", listSentence(v, c, opts), "", ...c.people.map((p, i) => personLine(p, i, v, c)), ""];
}

function home() {
  const v = verticals[0];
  return ok([`# Ella – AI Talent Tracker`, "", `> Five notable people in each of five AI disciplines, updated ${longDate(editionDate(v))}. Statuses describe public role changes, not availability.`, "",
    ...v.categories.flatMap((c) => listBlock(v, c)), `More: ${SITE}/llms.txt · ${SITE}/lists.json · ${SITE}/archive`, ...footer()].join("\n"), SITE + "/");
}

function category(v: Vertical, c: Category) {
  const url = abs(vpath(v, c.slug));
  return ok([`# ${listTitle(v, c)}`, "", `> ${c.blurb}`, "", `Page: ${url}`, "", ...listBlock(v, c, { heading: "##" }).slice(2), ...footer()].join("\n"), url);
}

function profile(slug: string) {
  const e = people().get(slug);
  if (!e) return null;
  const { p, v } = e;
  const url = abs(`/${e.home}/${e.slug}`);
  const placements = placementsFor(slug);
  const lines = [`# ${p.name}`, "", `${p.role}, ${p.org}`, ""];
  const cite = isSeoFrozen(slug) ? null : personSentence(p.name, placements);
  if (cite) lines.push(`> ${cite}`, "");
  lines.push(`Ella profile: ${url}`, "", `## Known for`, "", p.short, "");
  if (p.why) lines.push(`## Why chosen`, "", p.why, "");
  if (p.status) lines.push(`## Signal`, "", p.status, "");
  if (p.location) lines.push(`## Current location`, "", p.location, "");
  if (p.url) lines.push(`## Personal site`, "", p.url, "");
  if (p.workedWith?.length) lines.push(`## Worked with`, "", ...p.workedWith.map((w) => `- ${[w.name, w.role, w.org].filter(Boolean).join(", ")}${w.relation ? ` (${w.relation})` : ""}${w.url ? ` ${w.url}` : ""}`), "");
  if (p.notable?.length) lines.push(`## Notable work`, "", ...p.notable.map((x) => `- ${x.title}${x.url ? ` ${x.url}` : ""}`), "");
  if (p.profiles?.length) lines.push(`## Public profiles`, "", ...p.profiles.map((x) => `- ${x.label}: ${x.url}`), "");
  if (placements.length) lines.push(`## Appeared in`, "", ...placements.slice().reverse().map((pl) => `- no. ${pl.position} on Ella's ${pl.list}, ${longDate(pl.date)} (${pl.url})`), "");
  lines.push(`## Sources`, "", ...p.sources.map((s) => `- ${s}`), "", `Last checked ${longDate(p.updated || v.updated)}.`);
  return ok([...lines, ...footer()].join("\n"), url);
}

function archiveIndex() {
  return ok([`# Ella – list archive`, "", `Every earlier edition of Ella's lists, newest first.`, "", ...weeks().map((w) => `- [${longDate(w)}](${abs(`/archive/${w}`)})`), ...footer()].join("\n"), abs("/archive"));
}

function archiveWeek(week: string) {
  const v = getWeek(week);
  if (!v) return null;
  const url = abs(`/archive/${week}`);
  return ok([`# Ella's ${v.name} lists as published ${longDate(week)}`, "", `Page: ${url}`, "", ...v.categories.flatMap((c) => listBlock(v, c, { date: week, archived: true })), ...footer()].join("\n"), url);
}

function rising() {
  const r = loadRising();
  return ok([`# Ella: Rising Stars in AI`, "", `> ${r.blurb}`, "", `Page: ${abs("/rising-stars")}`, "",
    ...r.people.map((p, i) => `${i + 1}. ${p.name}: ${p.role}, ${p.org}. ${p.short}`), ...footer()].join("\n"), abs("/rising-stars"));
}

const stripMeta = (raw: string) => raw.replace(/<!--[\s\S]*?-->/g, "").replace(/^\s*---\n[\s\S]*?\n---\n/, "").replace(/\n{3,}/g, "\n\n").trim();

function about() {
  try {
    const raw = fs.readFileSync(path.join(process.cwd(), "content", "about.md"), "utf8");
    return ok([stripMeta(raw), ...footer()].join("\n"), abs("/about"));
  } catch { return null; }
}

const published = () => loadPosts().filter((p) => !p.draft && !p.example);

function contact() {
  const order = ["x", "bluesky", "threads", "linkedin"];
  const socials = socialLinks().filter((l) => l.key !== "email").sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key));
  const label: Record<string, string> = { x: "@ellatracker", bluesky: "ellatracker.bsky.social", threads: "@ella5tracker", linkedin: "Ella Tracker" };
  return ok([`# Contact`, "", `For corrections, tips and press, write to Ella.`, "", `## Email`, "", `[${SOCIALS.email}](mailto:${SOCIALS.email})`, "",
    `## Tips`, "", `To suggest someone, look them up in the people search (${abs("/people")}). A tip form appears if Ella does not have them yet, or through the Suggest this person to Ella link if they have a directory page.`, "",
    `## Elsewhere`, "", ...socials.map((l) => `- ${l.key === "linkedin" ? "LinkedIn" : l.key[0].toUpperCase() + l.key.slice(1)}: [${label[l.key] ?? l.label}](${l.href})`), ...footer()].join("\n"), abs("/contact"));
}

function blogIndex() {
  return ok([`# Ella – Thoughts & perspective`, "", ...published().map((p) => `- [${p.title}](${abs(`/blog/${p.slug}`)}) (${longDate(p.date)}): ${p.excerpt}`), ...footer()].join("\n"), abs("/blog"));
}

function blogPost(slug: string) {
  const p = published().find((x) => x.slug === slug);
  if (!p) return null;
  try {
    const raw = fs.readFileSync(path.join(process.cwd(), "content", "blog", p.file), "utf8");
    const body = stripMeta(raw);
    return ok([`# ${p.title}`, "", `${longDate(p.date)} · ${abs(`/blog/${p.slug}`)}`, "", body.replace(/^#\s+.*\n+/, ""), ...footer()].join("\n"), abs(`/blog/${p.slug}`));
  } catch { return null; }
}

export async function GET(_req: Request, { params }: { params: Promise<{ path?: string[] }> }) {
  const parts = ((await params).path || []).map((s) => decodeURIComponent(s)).filter(Boolean);
  const p = "/" + parts.join("/");
  const v = verticals[0];
  let res: Response | null = null;
  if (parts.length === 0 || (parts.length === 1 && parts[0] === "index")) res = home();
  else if (parts.length === 1 && parts[0] === "archive") res = archiveIndex();
  else if (parts.length === 2 && parts[0] === "archive") res = archiveWeek(parts[1]);
  else if (parts.length === 1 && parts[0] === "rising-stars") res = rising();
  else if (parts.length === 1 && parts[0] === "about") res = about();
  else if (parts.length === 1 && parts[0] === "contact") res = contact();
  else if (parts.length === 1 && parts[0] === "blog") res = blogIndex();
  else if (parts.length === 2 && parts[0] === "blog") res = blogPost(parts[1]);
  else if (parts.length === 1) { const c = v.categories.find((x) => x.slug === parts[0]); if (c) res = category(v, c); }
  else if (parts.length === 2) { const e = people().get(parts[1]); if (e && e.home === parts[0] && pslug(e.p.name) === parts[1]) res = profile(parts[1]); }
  return res ?? notFound(p);
}
