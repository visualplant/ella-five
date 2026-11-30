// Builds the weekly list-update email (plain text + HTML) for one subscriber.
// One email covers every changed category they subscribe to, in fixed order.

export const LIST_CATEGORY_ORDER = ["technical", "design", "research", "product", "growth"] as const;
export const LIST_CATEGORY_NAMES: Record<(typeof LIST_CATEGORY_ORDER)[number], string> = {
  technical: "Technical",
  design: "Design",
  research: "Research",
  product: "Product",
  growth: "Growth",
};

const DEFAULT_SITE = "https://ellafive.com";
const P = 'style="font-family:Georgia,serif;font-size:16px;line-height:1.5;color:#2a2622;margin:0 0 16px"';
const A = 'style="color:#6b6258"';

export const MULTI_LIST_SUBJECT = "New on Ella: your lists changed";
/** Jason approved this subject on 2026-11-30. */
export const MULTI_LIST_SUBJECT_NEEDS_APPROVAL = false;

export type ListCategoryContent = { slug: string; name: string; items: string[] };

export function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;");
}

/** "Technical, Design and Product" (no Oxford comma). */
export function joinNatural(parts: string[]): string {
  if (parts.length <= 1) return parts[0] || "";
  if (parts.length === 2) return `${parts[0]} and ${parts[1]}`;
  return `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
}

export function orderSlugs(slugs: Iterable<string>): string[] {
  const set = new Set(slugs);
  const known = LIST_CATEGORY_ORDER.filter((s) => set.has(s));
  const unknown = [...set].filter((s) => !(LIST_CATEGORY_ORDER as readonly string[]).includes(s));
  return [...known, ...unknown];
}

export function singleListSubject(name: string) {
  return `New on Ella: the ${name} five`;
}

function paragraph(text: string) {
  return `<p ${P}>${escapeHtml(text)}</p>`;
}

function linkParagraph(prefix: string, href: string) {
  const safe = escapeHtml(href);
  return `<p ${P}>${escapeHtml(prefix)}<a href="${safe}" ${A}>${safe}</a></p>`;
}

function itemLines(items: string[]) {
  return items.map((item, i) => `no. ${i + 1}: ${item}`);
}

export function composeListUpdateEmail(opts: {
  categories: ListCategoryContent[];
  site?: string;
}): {
  subject: string;
  subjectNeedsApproval: boolean;
  textBody: string;
  htmlBody: string;
  names: string;
  slugs: string[];
} {
  const site = (opts.site || process.env.NEXT_PUBLIC_SITE_URL || DEFAULT_SITE).replace(/\/$/, "");
  const cats = opts.categories.filter((c) => c.items.length);
  if (!cats.length) {
    throw new Error("composeListUpdateEmail requires at least one category with items");
  }
  const slugs = cats.map((c) => c.slug);
  const names = joinNatural(cats.map((c) => c.name));

  if (cats.length === 1) {
    const c = cats[0];
    const intro = `Hi, it's Ella. The ${c.name} list just changed. Here are the five I'm watching now:`;
    const url = `${site}/${c.slug}`;
    const footer = "The full list, with sources: ";
    const textBody = [intro, "", itemLines(c.items).join("\n\n"), "", `${footer}${url}`, "", "Ella"].join("\n");
    const htmlBody = [
      paragraph(intro),
      ...itemLines(c.items).map((line) => paragraph(line)),
      linkParagraph(footer, url),
      paragraph("Ella"),
    ].join("");
    return { subject: singleListSubject(c.name), subjectNeedsApproval: false, textBody, htmlBody, names, slugs };
  }

  const intro = `Hi, it's Ella. Some lists you subscribe to just changed. Here are the five in ${joinNatural(cats.map((c) => c.name))} I'm watching now:`;
  const footer = "The full lists, with sources: ";
  const textSections = cats.map((c) => [c.name, "", itemLines(c.items).join("\n\n")].join("\n"));
  const textBody = [intro, "", textSections.join("\n\n"), "", `${footer}${site}`, "", "Ella"].join("\n");
  const htmlSections = cats.flatMap((c) => [
    paragraph(c.name),
    ...itemLines(c.items).map((line) => paragraph(line)),
  ]);
  const htmlBody = [paragraph(intro), ...htmlSections, linkParagraph(footer, site), paragraph("Ella")].join("");
  return {
    subject: MULTI_LIST_SUBJECT,
    subjectNeedsApproval: MULTI_LIST_SUBJECT_NEEDS_APPROVAL,
    textBody,
    htmlBody,
    names,
    slugs,
  };
}
