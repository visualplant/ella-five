// Helpers for quoting Wikipedia on a person card: sentence boundaries that
// survive "Inc.," and "$19.3 billion", and plain text from a section parse.

/** Whole sentences from the start of a Wikipedia extract, up to max characters. */
export function firstSentences(text: string, max: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return "";
  if (clean.length <= max) return clean;
  let out = "";
  let start = 0;
  for (let i = 0; i < clean.length; i++) {
    if (!isSentenceEnd(clean, i)) continue;
    const part = clean.slice(start, i + 1);
    if (out && (out + " " + part.trim()).length > max) break;
    out = out ? `${out} ${part.trim()}` : part.trim();
    start = i + 1;
    while (start < clean.length && clean[start] === " ") start++;
  }
  // A first sentence may run longer than max; prefer it over a mid-sentence cut.
  if (!out) {
    const first = sentenceEndAfter(clean, 0);
    out = (first >= 0 ? clean.slice(0, first + 1) : clean).trim();
  }
  return out;
}

function sentenceEndAfter(s: string, from: number): number {
  for (let i = from; i < s.length; i++) {
    if (isSentenceEnd(s, i)) return i;
  }
  return -1;
}

const ABBREV = new Set(
  [
    "inc", "ltd", "llc", "corp", "co", "jr", "sr", "dr", "mr", "mrs", "ms", "mx", "prof",
    "vs", "etc", "est", "approx", "al", "st", "vol", "no", "nos", "pp", "pg", "dept",
    "assn", "bros", "univ", "gen", "gov", "hon", "rev", "sgt", "col", "adm", "rep",
    "sen", "mt", "ft", "jan", "feb", "mar", "apr", "jun", "jul", "aug", "sep", "sept",
    "oct", "nov", "dec", "phd", "md", "ba", "ma", "bs", "ms", "us", "usa", "uk", "eg", "ie",
  ],
);

/** True when s[i] is a real end of sentence, not a decimal, initial, or abbreviation. */
export function isSentenceEnd(s: string, i: number): boolean {
  const ch = s[i];
  if (ch !== "." && ch !== "!" && ch !== "?") return false;
  const next = s[i + 1];
  // "Inc.," or "e.g.," or a decimal "$19.3" — the sign is not a boundary.
  if (next && next !== " " && next !== '"' && next !== "'" && next !== "”" && next !== "’" && next !== "»") {
    return false;
  }
  if (ch === ".") {
    const prev = s[i - 1] ?? "";
    if (/\d/.test(prev) && next && /\d/.test(next)) return false;
    // Single-letter initials and "U.S.": a period after one letter is not an end.
    if (/[A-Za-z]/.test(prev) && (i < 2 || !/[A-Za-z]/.test(s[i - 2]!))) return false;
    const word = /([A-Za-z]+(?:\.[A-Za-z]+)*)$/.exec(s.slice(0, i))?.[1] ?? "";
    if (word && ABBREV.has(word.replace(/\./g, "").toLowerCase())) return false;
  }
  let j = i + 1;
  while (j < s.length && /[\s"'”’»]/.test(s[j]!)) j++;
  return j >= s.length || /[A-Z0-9“‘«]/.test(s[j]!);
}

export function htmlToPlain(html: string, heading?: string): string {
  let h = html;
  h = h.replace(/<div\b[^>]*class="[^"]*(?:mw-references-wrap|references|reflist)[^"]*"[\s\S]*?<\/div>/gi, " ");
  h = h.replace(/<ol\b[^>]*class="[^"]*references[^"]*"[\s\S]*?<\/ol>/gi, " ");
  h = h.replace(/<sup\b[^>]*>[\s\S]*?<\/sup>/gi, "");
  h = h.replace(/<(h[1-6])\b[^>]*>[\s\S]*?<\/\1>/gi, " ");
  h = h.replace(/<style[\s\S]*?<\/style>/gi, " ");
  h = h.replace(/<script[\s\S]*?<\/script>/gi, " ");
  h = h.replace(/<br\s*\/?>/gi, " ");
  h = h.replace(/<\/p>/gi, " ");
  h = h.replace(/<[^>]+>/g, " ");
  h = decodeEntities(h).replace(/\s+/g, " ").trim();
  if (heading) {
    const escaped = heading.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    h = h.replace(new RegExp(`^${escaped}\\s*`, "i"), "");
  }
  return h;
}

function decodeEntities(s: string): string {
  return s
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => safeChar(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, n: string) => safeChar(Number(n)));
}

function safeChar(code: number): string {
  if (!Number.isFinite(code) || code < 0 || code > 0x10ffff) return "";
  try {
    return String.fromCodePoint(code);
  } catch {
    return "";
  }
}

/** True when any of the person's names appears as a whole folded phrase in the text. */
export function mentionsName(text: string, names: string[], fold: (s: string) => string): boolean {
  const hay = ` ${fold(text)} `;
  return names.some((n) => {
    const needle = fold(n);
    return needle.length >= 3 && hay.includes(` ${needle} `);
  });
}
