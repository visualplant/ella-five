/** Visible release-date shorthand: MM.DD.YYYY, e.g. 12.04.2026. `d` is YYYY-MM-DD. */
export function formatShort(d: string) {
  const [y, m, day] = d.split("-");
  return `${m}.${day}.${y}`;
}

export function formatMonthShort(d: string) {
  return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short" }).format(new Date(d + "T00:00:00Z"));
}

/** Label a week column with a month when that month first appears, including mid-column and last-column starts. */
export function weekMonthLabels(weeks: { days: ({ date: string } | null)[] }[]): string[] {
  let last = "";
  return weeks.map((w) => {
    let label = "";
    for (const d of w.days) {
      if (!d) continue;
      const m = formatMonthShort(d.date);
      if (m !== last) { label = m; last = m; }
    }
    return label;
  });
}
