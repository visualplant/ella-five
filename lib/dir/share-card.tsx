// Share image for published directory pages (/people/<slug>): a quiet record card in the style of the
// dashed directory row in the header search autosuggest (components/HeaderSearch.tsx, .hs-wiki).
// Name, then role and company from the directory record. No Ella wordmark, logo, category, domain or photo,
// so the card reads as a record worth opening rather than an Ella endorsement of the person.
import { ImageResponse } from "next/og";
import React from "react";
import fs from "node:fs";
import path from "node:path";
import { ogSize } from "@/lib/og";
import { textWidth } from "@/lib/ttf-width";

const fontPath = (f: string) => path.join(process.cwd(), "assets", "fonts", f);
const fonts = () => [
  { name: "Newsreader", data: fs.readFileSync(fontPath("Newsreader-Light.ttf")), weight: 300 as const, style: "normal" as const },
  { name: "Inter", data: fs.readFileSync(fontPath("Inter-Regular.ttf")), weight: 400 as const, style: "normal" as const },
];

const C = { bg: "#f6f3ee", paper: "#fbf9f5", ink: "#2a2622", soft: "#6b6258" };
const BOX = { insetX: 64, height: 440, padX: 60 };
const NAME = { size: 104, lineHeight: 1.08, letterSpacing: -1.5 };
const SECONDARY = { size: 50, minSize: 38, lineHeight: 1.28, gap: 26 };
const DASH = { width: 3.5, dash: 15, gap: 10, radius: 26 };
const TEXT_W = ogSize.width - 2 * BOX.insetX - 2 * BOX.padX;

const clean = (s: string | null | undefined) => (s ?? "").replace(/\s+/g, " ").trim();

/** The secondary line exactly as the directory page and the autosuggest show it: "role · company". */
export function directoryShareSecondary(roleLine: string | null, org: string | null): string {
  return [clean(roleLine), clean(org)].filter(Boolean).join(" · ");
}

/** Alt text: the person's name and role line only. */
export function directoryShareAlt(name: string, roleLine: string | null, org: string | null): string {
  const secondary = directoryShareSecondary(roleLine, org);
  return secondary ? `${clean(name)}, ${secondary}` : clean(name);
}

const inter = (t: string, size: number) => textWidth(fontPath("Inter-Regular.ttf"), t, size);
const newsreader = (t: string, size: number) => textWidth(fontPath("Newsreader-Light.ttf"), t, size, NAME.letterSpacing);

/** Largest size (down to min) at which the widest unbreakable piece fits the text width. */
function fitSize(pieces: string[], measure: (t: string, size: number) => number, start: number, min: number, maxW: number) {
  let size = start;
  while (size > min && pieces.some((p) => measure(p, size) > maxW)) size -= 2;
  return size;
}

// Line-break rules for the role/company text. A line never ends on a connector or punctuation
// ("&", "and", ",", "of", "for", "·", ...) and phrases joined by "&" stay together.
const NO_END = new Set(["&", "and", "or", "of", "for", "the", "a", "an", "to", "in", "at", "on", "with", "·", ",", "-", "–", "/"]);
const NO_START = new Set(["&", "·", ",", ")", "]"]);

type Token = { text: string; brk: boolean; comma: boolean };

/** Split into words; a comma followed by a space is a preferred (clause) break point. */
function tokenize(text: string): Token[] {
  const words = text.split(" ").filter(Boolean);
  return words.map((w, i) => {
    const next = words[i + 1];
    const comma = /,$/.test(w) && next !== undefined && !NO_START.has(next);
    // Break after "&" would end the line on it; break before "&" would start the next line on it.
    const amp = w === "&" || next === "&";
    return { text: w, brk: i < words.length - 1 && !amp, comma };
  });
}

const joinTokens = (t: Token[]) => t.map((x) => x.text).join(" ");

function badEdges(line: Token[]): boolean {
  const first = line[0].text.toLowerCase();
  const last = line[line.length - 1].text.toLowerCase();
  if (NO_START.has(first)) return true;
  // A trailing comma is fine when it closes a clause ("Engineering Director,").
  if (last.endsWith(",") && last !== ",") return !line[line.length - 1].comma;
  if (NO_END.has(last) || /[&·]$/.test(last)) return true;
  return false;
}

/**
 * Wrap one piece of text into as few lines as possible, each within maxW. Among the ways to do that,
 * prefer breaks after commas, then the most balanced lines (smallest longest line).
 */
function wrapPiece(text: string, size: number, maxW: number): string[] | null {
  const toks = tokenize(text);
  const n = toks.length;
  const width = (i: number, j: number) => inter(joinTokens(toks.slice(i, j)), size);
  // dp[i] = best cost to wrap tokens[i..n) ; cost = [lines, nonCommaBreaks, sumSquares]
  type Cost = { lines: number; nonComma: number; sq: number; next: number } | null;
  const dp: Cost[] = new Array(n + 1).fill(null);
  dp[n] = { lines: 0, nonComma: 0, sq: 0, next: n };
  for (let i = n - 1; i >= 0; i--) {
    for (let j = i + 1; j <= n; j++) {
      const w = width(i, j);
      if (w > maxW && j > i + 1) break;
      if (w > maxW) continue; // a single word wider than the line: caller shrinks the size
      if (j < n && !toks[j - 1].brk) continue;
      const seg = toks.slice(i, j);
      if (badEdges(seg)) continue;
      const rest = dp[j];
      if (!rest) continue;
      const cand = { lines: rest.lines + 1, nonComma: rest.nonComma + (j < n && !toks[j - 1].comma ? 1 : 0), sq: rest.sq + w * w, next: j };
      const cur = dp[i];
      if (!cur || cand.lines < cur.lines || (cand.lines === cur.lines && (cand.nonComma < cur.nonComma || (cand.nonComma === cur.nonComma && cand.sq < cur.sq)))) dp[i] = cand;
    }
  }
  if (!dp[0]) return null;
  // A role of the form "<title>, <area>, <area>, and <area>": if the text after the first comma is
  // itself a comma list (two or more commas) and fits on one line, break right after that first comma,
  // so the list of areas stays together instead of being split by the balanced-lines preference.
  {
    const k = toks.findIndex((t) => t.comma);
    if (k >= 0 && k < n - 1) {
      const rest = toks.slice(k + 1);
      const restCommas = rest.slice(0, -1).filter((t) => /,$/.test(t.text)).length;
      const head = toks.slice(0, k + 1);
      // Only when the text needs more than one line, so a role that fits on one line is never split.
      if (dp[0]!.lines > 1 && restCommas >= 2 && !badEdges(head) && !badEdges(rest) && width(0, k + 1) <= maxW && width(k + 1, n) <= maxW) {
        return [joinTokens(head), joinTokens(rest)];
      }
    }
  }
  const out: string[] = [];
  let i = 0;
  while (i < n) { const j = dp[i]!.next; out.push(joinTokens(toks.slice(i, j))); i = j; }
  return out;
}

export function directoryShareLines(roleLine: string | null, org: string | null) {
  const role = clean(roleLine), company = clean(org);
  const combined = directoryShareSecondary(role, company);
  if (!combined) return { lines: [] as string[], size: SECONDARY.size };
  for (let size = SECONDARY.size; size >= SECONDARY.minSize; size -= 2) {
    if (inter(combined, size) <= TEXT_W) return { lines: [combined], size };
    // Too long for one line: role on its own line(s), company below, so no line starts with "·".
    const pieces = role && company ? [role, company] : [combined];
    const wrapped = pieces.map((p) => wrapPiece(p, size, TEXT_W));
    if (wrapped.every((w) => w !== null)) return { lines: wrapped.flat() as string[], size };
  }
  // Last resort: smallest size, whatever fits.
  const size = SECONDARY.minSize;
  const pieces = role && company ? [role, company] : [combined];
  return { lines: pieces.flatMap((p) => wrapPiece(p, size, TEXT_W) ?? [p]), size };
}

function dashedBoxSvg(w: number, h: number) {
  const o = DASH.width / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect x="${o}" y="${o}" width="${w - DASH.width}" height="${h - DASH.width}" rx="${DASH.radius}" ry="${DASH.radius}" fill="${C.paper}" stroke="${C.soft}" stroke-width="${DASH.width}" stroke-dasharray="${DASH.dash} ${DASH.gap}"/></svg>`;
}

export function directoryShareCard(person: { name: string; roleLine: string | null; org: string | null }) {
  const name = clean(person.name);
  const nameSize = fitSize(name.split(" "), newsreader, NAME.size, 64, TEXT_W);
  const { lines, size } = directoryShareLines(person.roleLine, person.org);
  const bw = ogSize.width - 2 * BOX.insetX, bh = BOX.height;
  const svg = dashedBoxSvg(bw, bh);
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: C.bg }}>
      <div style={{ position: "relative", width: bw, height: bh, display: "flex", flexDirection: "column", justifyContent: "center", padding: `0 ${BOX.padX}px` }}>
        <img src={`data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`} width={bw} height={bh} style={{ position: "absolute", top: 0, left: 0 }} alt="" />
        <div style={{ display: "flex", fontFamily: "Newsreader", fontWeight: 300, fontSize: nameSize, lineHeight: NAME.lineHeight, letterSpacing: NAME.letterSpacing, color: C.ink }}>{name}</div>
        {lines.length ? (
          <div style={{ display: "flex", flexDirection: "column", marginTop: SECONDARY.gap }}>
            {lines.map((l, i) => (
              <div key={i} style={{ display: "flex", fontFamily: "Inter", fontWeight: 400, fontSize: size, lineHeight: SECONDARY.lineHeight, color: C.soft, whiteSpace: "nowrap" }}>{l}</div>
            ))}
          </div>
        ) : null}
      </div>
    </div>,
    { ...ogSize, fonts: fonts() },
  );
}
