"use client";
import { useState } from "react";
import type { WeekCol, DayCell } from "@/lib/changelog";
import { formatShort, weekMonthLabels } from "@/lib/changelog-format";

const TYPE_LABEL = { new: "New", improved: "Improved", fixed: "Fixed" } as const;
const DOW = ["Mon", "", "Wed", "", "Fri", "", "Sun"];
const level = (n: number) => (n === 0 ? 0 : n <= 2 ? 1 : n <= 4 ? 2 : n <= 7 ? 3 : 4);
const fmt = (d: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...o }).format(new Date(d + "T00:00:00Z"));
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

// Calendar of release days (weeks as columns, Monday first). Hover, focus or tap a day to read what shipped.
// On desktop the day panel sits to the right of the map; on a narrow screen it stacks below.
export default function ChangelogHeatmap({ weeks }: { weeks: WeekCol[] }) {
  const days = weeks.flatMap((w) => w.days).filter((d): d is DayCell => !!d);
  const latest = [...days].reverse().find((d) => d.count > 0);
  const [sel, setSel] = useState<string | undefined>(latest?.date);
  const cur = days.find((d) => d.date === sel);
  const months = weekMonthLabels(weeks);
  return (
    <div className="cl-cal">
      <div className="cl-map">
        <div className="cl-scroll">
          <div className="cl-grid" style={{ ["--weeks" as string]: weeks.length }}>
            <span className="cl-corner" />
            {weeks.map((w, i) => (
              <span key={"m" + w.start} className="cl-ax cl-month" aria-hidden="true">{months[i]}</span>
            ))}
            {DOW.map((d, row) => (
              <div key={row} className="cl-row" role="presentation">
                <span className="cl-ax cl-dow" aria-hidden="true">{d}</span>
                {weeks.map((w) => {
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
              {cur.minor > 0 && <p className="cl-more"><a href={`#${cur.date}`}>{cur.highlights.length ? `Plus ${plural(cur.minor, "smaller change", "smaller changes")}` : plural(cur.minor, "smaller change", "smaller changes")}</a></p>}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
