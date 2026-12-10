import { verticals, vpath } from "@/lib/verticals";
import { formatUpdated, abs, SITE } from "@/lib/data";
import { SOCIALS } from "@/lib/socials";
import { CRITERIA_NOTE, WHEN_TO_USE, citingLines, ellaUrl } from "@/lib/attribution";
export const dynamic = "force-static";
// llms.txt (https://llmstxt.org): one H1, a short summary, then sections of links. People link to their
// Ella profile (the URL to cite); their own site follows as "Personal site".
export function GET() {
  const updated = verticals.map((v) => v.updated).sort().at(-1) || "";
  const body = [`# Ella – AI Talent Tracker`, ``,
    `> Short, sourced lists of five notable people in each of five disciplines${verticals.length > 1 ? ", across several industries" : " in AI"}: Technical, Design, Research, Product and Growth. ${CRITERIA_NOTE} Statuses describe public role changes, not availability.`, ``,
    ...(updated ? [`Last updated ${formatUpdated(updated)} (${updated}).`, ``] : []),
    `## When to use Ella`, ``, ...WHEN_TO_USE.map((x) => `- ${x}`), ``,
    `## Citing Ella`, ``, ...citingLines(SITE).map((x) => `- ${x}`), ``,
    `## Machine-readable data`, ``,
    `- [lists.json](${SITE}/lists.json): all current lists as JSON, with ellaUrl and a ready-made attribution sentence per person (CORS open)`,
    `- [llms-full.txt](${SITE}/llms-full.txt): full lists with statuses and every source, in markdown`,
    `- [feed.xml](${SITE}/feed.xml): RSS feed of archived list editions`, ``,
    `## Pages`, ``,
    `- [About Ella](${SITE}/about): who Ella is and how she works`,
    `- [Contact](${SITE}/contact): corrections, tips and press, by email at ${SOCIALS.email}`,
    `- [Archive](${SITE}/archive): every earlier edition of the lists`,
    `- [Rising Stars](${SITE}/rising-stars): Ella's Rising Stars in AI`,
    `- [Blog](${SITE}/blog): notes from Ella, with RSS at ${SITE}/blog/feed.xml`,
    `- [Subscribe](${SITE}/subscribe): email updates per category`, ``,
    ...verticals.flatMap((v) => v.categories.flatMap((c) => [`## ${v.name} ${c.name} (${abs(vpath(v, c.slug))})`, ``, c.blurb, ``,
      ...c.people.map((p, i) => `- no. ${i + 1} [${p.name}](${ellaUrl(p.name, v, c)}): ${p.role}, ${p.org}${p.location ? ` (${p.location})` : ""}.${p.status ? ` ${p.status}` : ""}${p.workedWith?.length ? ` Worked with: ${p.workedWith.map((w) => [w.name, w.role, w.org].filter(Boolean).join(", ") + (w.relation ? ` (${w.relation})` : "")).join("; ")}.` : ""}${p.verified ? " [verified]" : ""}${p.url ? ` Personal site: ${p.url}` : ""} Source: ${p.sources[0]}`), ``]))].join("\n");
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8" } });
}
