// Minimal TrueType advance-width reader (cmap format 4 + hmtx), used to lay out share-image text
// without adding a font library. Only the tables needed for horizontal advances are read.
import fs from "node:fs";

type FontMetrics = { unitsPerEm: number; cmap: Map<number, number>; advances: number[]; numberOfHMetrics: number };

const cache = new Map<string, FontMetrics>();

function parse(buf: Buffer): FontMetrics {
  const numTables = buf.readUInt16BE(4);
  const tables = new Map<string, number>();
  for (let i = 0; i < numTables; i++) {
    const o = 12 + i * 16;
    tables.set(buf.toString("latin1", o, o + 4), buf.readUInt32BE(o + 8));
  }
  const head = tables.get("head")!;
  const unitsPerEm = buf.readUInt16BE(head + 18);
  const numberOfHMetrics = buf.readUInt16BE(tables.get("hhea")! + 34);
  const hmtx = tables.get("hmtx")!;
  const advances: number[] = [];
  for (let i = 0; i < numberOfHMetrics; i++) advances.push(buf.readUInt16BE(hmtx + i * 4));

  const cmapTable = tables.get("cmap")!;
  const n = buf.readUInt16BE(cmapTable + 2);
  let sub = -1;
  for (let i = 0; i < n; i++) {
    const rec = cmapTable + 4 + i * 8;
    const platform = buf.readUInt16BE(rec), encoding = buf.readUInt16BE(rec + 2);
    const off = cmapTable + buf.readUInt32BE(rec + 4);
    if ((platform === 3 && (encoding === 1 || encoding === 10)) || platform === 0) {
      if (buf.readUInt16BE(off) === 4) { sub = off; if (platform === 3 && encoding === 1) break; }
    }
  }
  const cmap = new Map<number, number>();
  if (sub >= 0) {
    const segCount = buf.readUInt16BE(sub + 6) / 2;
    const endO = sub + 14, startO = endO + segCount * 2 + 2, deltaO = startO + segCount * 2, rangeO = deltaO + segCount * 2;
    for (let s = 0; s < segCount; s++) {
      const end = buf.readUInt16BE(endO + s * 2), start = buf.readUInt16BE(startO + s * 2);
      const delta = buf.readInt16BE(deltaO + s * 2), range = buf.readUInt16BE(rangeO + s * 2);
      if (start === 0xffff) continue;
      for (let c = start; c <= end; c++) {
        let g: number;
        if (range === 0) g = (c + delta) & 0xffff;
        else {
          const gi = rangeO + s * 2 + range + (c - start) * 2;
          g = buf.readUInt16BE(gi);
          if (g !== 0) g = (g + delta) & 0xffff;
        }
        cmap.set(c, g);
      }
    }
  }
  return { unitsPerEm, cmap, advances, numberOfHMetrics };
}

export function textWidth(fontPath: string, text: string, fontSize: number, letterSpacing = 0): number {
  let m = cache.get(fontPath);
  if (!m) { m = parse(fs.readFileSync(fontPath)); cache.set(fontPath, m); }
  let units = 0, count = 0;
  for (const ch of text) {
    const g = m.cmap.get(ch.codePointAt(0)!) ?? m.cmap.get(0x6e) ?? 0;
    units += m.advances[Math.min(g, m.numberOfHMetrics - 1)] ?? 0;
    count++;
  }
  return (units * fontSize) / m.unitsPerEm + letterSpacing * Math.max(0, count - 1);
}
