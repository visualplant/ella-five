"use client";
import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
type N = { href: string; name: string; rank?: number };
const lab = (n: N) => n.rank == null ? n.name : `No. ${String(n.rank).padStart(2, "0")} ${n.name}`;
const Chev = ({ d }: { d: string }) => <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke"><path d={d} vectorEffect="non-scaling-stroke" /></svg>;
const LEFT = "M15 4.5 7.5 12l7.5 7.5";
const RIGHT = "M9 4.5 16.5 12 9 19.5";
// Prev/next. Keys: ← prev, → next, Esc back to the grid. A missing end is hidden so keyboard targets stay correct.
export default function PersonNav({ prev, next }: { prev?: N | null; next?: N | null }) {
  const router = useRouter();
  useEffect(() => {
    if (prev?.href) router.prefetch(prev.href);
    if (next?.href) router.prefetch(next.href);
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      const t = document.activeElement as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT|IFRAME)$/.test(t.tagName))) return;
      // Read targets from the rendered links so a key pressed mid-navigation never uses stale props.
      const prevLink = document.querySelector<HTMLAnchorElement>(".pv-nav a.pv-nb[data-dir=prev]");
      const nextLink = document.querySelector<HTMLAnchorElement>(".pv-nav a.pv-nb[data-dir=next]");
      if (e.key === "ArrowLeft" && prevLink) { e.preventDefault(); router.push(prevLink.getAttribute("href")!); }
      else if (e.key === "ArrowRight" && nextLink) { e.preventDefault(); router.push(nextLink.getAttribute("href")!); }
      else if (e.key === "Escape") { e.preventDefault(); router.push("/"); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router, prev?.href, next?.href]);
  const btn = (n: N | null | undefined, dir: "prev" | "next", d: string) => n ? (
    <Link href={n.href} className="pv-nb" data-dir={dir} aria-label={`${dir === "prev" ? "Previous" : "Next"}: ${lab(n)}`}><Chev d={d} /><span className="pv-tip" aria-hidden="true">{lab(n)}</span></Link>
  ) : (
    <span className="pv-nb pv-nb-off" data-dir={dir} aria-hidden="true"><Chev d={d} /></span>
  );
  return <span className="pv-nav">
    {btn(prev, "prev", LEFT)}
    {btn(next, "next", RIGHT)}
  </span>;
}
