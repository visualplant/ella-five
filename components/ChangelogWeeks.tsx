"use client";
import { useMemo, useState } from "react";
import type { WeekCol } from "@/lib/changelog";
import { weekPages, pageIndexFor } from "@/lib/changelog-pages";
import ChangelogPager from "@/components/ChangelogPager";

const CHANGE_TYPES = ["new", "improved", "fixed"] as const;
const TYPE_LABEL = { new: "New", improved: "Improved", fixed: "Fixed" } as const;
const fmt = (d: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...o }).format(new Date(d + "T00:00:00Z"));

// Weekly totals as stacked bars, one calendar quarter at a time with the same back and forward controls
// as the By day calendar. Opens on the quarter that holds the latest week.
export default function ChangelogWeeks({ weeks }: { weeks: WeekCol[] }) {
  const pages = useMemo(() => weekPages(weeks), [weeks]);
  const [pi, setPi] = useState(() => pageIndexFor(pages, weeks[weeks.length - 1]?.start));
  const page = pages[pi];
  const pw = page?.weeks ?? [];
  // Total height of the tallest bar is shared across pages so bars keep one scale while paging.
  const max = Math.max(1, ...weeks.map((w) => w.total));
  const n = Math.max(pw.length, 1);
  const H = 160, B = 28, Tp = 22, PAD = 36;
  // 100-unit slots up to 8 weeks (as before); more weeks on a page share the same total width.
  const SLOT = Math.min(100, Math.floor(800 / n)), BAR = Math.round(SLOT * 0.58);
  const width = PAD * 2 + n * SLOT;
  const height = H + B + Tp;
  return (
    <div className="cl-week">
      {page && (
        <ChangelogPager label={page.label} prevLabel={pages[pi - 1]?.label} nextLabel={pages[pi + 1]?.label}
          onPrev={() => setPi((i) => Math.max(0, i - 1))} onNext={() => setPi((i) => Math.min(pages.length - 1, i + 1))} />
      )}
      <svg className="cl-bars" viewBox={`0 0 ${width} ${height}`} style={{ aspectRatio: `${width} / ${height}` }} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
        {pw.map((wk, i) => {
          const x = PAD + i * SLOT + (SLOT - BAR) / 2;
          let y = Tp + H;
          return (
            <g key={wk.start}>
              {CHANGE_TYPES.map((t) => {
                const hh = (wk.byType[t] / max) * H;
                y -= hh;
                return hh > 0 && <rect key={t} x={x} y={y} width={BAR} height={hh} className={`cl-t-${t}`} />;
              })}
              <text x={x + BAR / 2} y={Tp + H - (wk.total / max) * H - 6} textAnchor="middle" className="cl-num">{wk.total || ""}</text>
              <text x={x + BAR / 2} y={Tp + H + 18} textAnchor="middle" className="cl-ax">{fmt(wk.start, { month: "short", day: "numeric" })}</text>
            </g>
          );
        })}
      </svg>
      <ul className="cl-legend" aria-hidden="true">
        {CHANGE_TYPES.map((t) => <li key={t}><span className={`cl-sw cl-t-${t}`} />{TYPE_LABEL[t]}</li>)}
      </ul>
      <table className="sr-only">
        <caption>Changes per week, {page?.label}</caption>
        <thead><tr><th scope="col">Week of</th><th scope="col">Total</th>{CHANGE_TYPES.map((t) => <th key={t} scope="col">{TYPE_LABEL[t]}</th>)}</tr></thead>
        <tbody>{pw.map((wk) => <tr key={wk.start}><th scope="row">{fmt(wk.start, { month: "long", day: "numeric", year: "numeric" })}</th><td>{wk.total}</td>{CHANGE_TYPES.map((t) => <td key={t}>{wk.byType[t]}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}
