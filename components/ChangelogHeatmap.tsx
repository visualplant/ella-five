"use client";
import { useMemo, useState } from "react";
import type { WeekCol, DayCell } from "@/lib/changelog";
import { formatShort, weekMonthLabels } from "@/lib/changelog-format";
import { heatPages, pageIndexFor } from "@/lib/changelog-pages";
import ChangelogPager from "@/components/ChangelogPager";

const TYPE_LABEL = { new: "New", improved: "Improved", fixed: "Fixed" } as const;
const DOW = ["Mon", "", "Wed", "", "Fri", "", "Sun"];
const level = (n: number) => (n === 0 ? 0 : n <= 2 ? 1 : n <= 4 ? 2 : n <= 7 ? 3 : 4);
const fmt = (d: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...o }).format(new Date(d + "T00:00:00Z"));
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

// Calendar of release days (weeks as columns, Monday first), one calendar quarter at a time with back and
// forward controls. Hover, focus or tap a day to read everything that shipped. The selected day stays
// selected when you page. On desktop the day panel sits to the right of the map; on a narrow screen it stacks below.
export default function ChangelogHeatmap({ weeks }: { weeks: WeekCol[] }) {
  const days = useMemo(() => weeks.flatMap((w) => w.days).filter((d): d is DayCell => !!d), [weeks]);
  const pages = useMemo(() => heatPages(weeks), [weeks]);
  const latest = [...days].reverse().find((d) => d.count > 0);
  const [sel, setSel] = useState<string | undefined>(latest?.date);
  const [pi, setPi] = useState(() => pageIndexFor(pages, latest?.date));
  const cur = days.find((d) => d.date === sel);
  const page = pages[pi];
  const pageWeeks = page?.weeks ?? [];
  const months = weekMonthLabels(pageWeeks);
  const maxWeeks = Math.max(1, ...pages.map((p) => p.weeks.length));
  return (
    <div className="cl-cal">
      <div className="cl-map" style={{ ["--cl-maxw" as string]: maxWeeks }}>
        {page && (
          <ChangelogPager label={page.label} prevLabel={pages[pi - 1]?.label} nextLabel={pages[pi + 1]?.label}
            onPrev={() => setPi((i) => Math.max(0, i - 1))} onNext={() => setPi((i) => Math.min(pages.length - 1, i + 1))} />
        )}
        <div className="cl-scroll">
          <div className="cl-grid" style={{ ["--weeks" as string]: pageWeeks.length }}>
            <span className="cl-corner" />
            {pageWeeks.map((w, i) => (
              <span key={"m" + w.start} className="cl-ax cl-month" aria-hidden="true">{months[i]}</span>
            ))}
            {DOW.map((d, row) => (
              <div key={row} className="cl-row" role="presentation">
                <span className="cl-ax cl-dow" aria-hidden="true">{d}</span>
                {pageWeeks.map((w) => {
                  const c = w.days[row];
                  if (!c) return <span key={w.start} className="cl-cell cl-none" aria-hidden="true" />;
                  const label = `${fmt(c.date, { month: "long", day: "numeric" })}: ${c.count ? plural(c.count, "change", "changes") : "no release"}`;
                  if (!c.count) return <span key={w.start} className="cl-cell cl-l0" title={label} aria-hidden="true" />;
                  return (
                    <button key={w.start} type="button" className={`cl-cell cl-l${level(c.count)}`} aria-label={label} aria-pressed={sel === c.date}
                      title={label} onMouseEnter={() => setSel(c.date)} onFocus={() => setSel(c.date)} onClick={() => setSel(c.date)} />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
        <p className="cl-key" aria-hidden="true">Fewer {[0, 1, 2, 3, 4].map((l) => <span key={l} className={`cl-sw cl-l${l}`} />)} More</p>
      </div>
      <div className="cl-day" aria-live="polite">
        {cur && (
          <>
            <h3><time className="cl-date" dateTime={cur.date}>{formatShort(cur.date)}</time></h3>
            <div className="cl-body">
              {cur.highlights.map((h, i) => (
                <div key={i} className="cl-hl">
                  <h4 className="cl-hl-t"><span className={`cl-tag cl-tag-${h.type}`}>{TYPE_LABEL[h.type]}</span> {h.title}</h4>
                  <p>{h.text}</p>
                </div>
              ))}
              {cur.changes.length > 0 && (
                <ul className="cl-minor">
                  {cur.changes.map((e, i) => <li key={i}><span className={`cl-tag cl-tag-${e.type}`}>{TYPE_LABEL[e.type]}</span> {e.text}</li>)}
                </ul>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
