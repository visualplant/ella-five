"use client";
import { useEffect, useState } from "react";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@ui-sdk/react/tabs";

type View = "changelog" | "by-day" | "by-week";

const HASH: Record<View, string> = { changelog: "", "by-day": "by-day", "by-week": "by-week" };

function viewFromHash(h: string): { view: View; date?: string } {
  if (h === "by-day" || h === "visual") return { view: "by-day" };
  if (h === "by-week") return { view: "by-week" };
  if (/^\d{4}-\d{2}-\d{2}$/.test(h)) return { view: "changelog", date: h };
  return { view: "changelog" };
}

// Changelog (text list) by default. #by-day and #by-week switch tabs; #visual is an alias for #by-day;
// #YYYY-MM-DD opens the changelog list and scrolls to that release.
export default function ChangelogView({ changelog, byDay, byWeek }: { changelog: React.ReactNode; byDay: React.ReactNode; byWeek: React.ReactNode }) {
  const [view, setView] = useState<View>("changelog");
  useEffect(() => {
    const sync = () => {
      const { view: v, date } = viewFromHash(window.location.hash.slice(1));
      setView(v);
      if (date) requestAnimationFrame(() => document.getElementById(date)?.scrollIntoView());
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  const change = (v: View) => {
    setView(v);
    const url = new URL(window.location.href);
    url.hash = HASH[v];
    window.history.replaceState(null, "", url.toString().replace(/#$/, ""));
  };
  return (
    <Tabs className="cl-tabs" value={view} onValueChange={(v) => v && change(v as View)}>
      <TabsList aria-label="Release notes view">
        <TabsTab value="changelog">Changelog</TabsTab>
        <TabsTab value="by-day">By day</TabsTab>
        <TabsTab value="by-week">By week</TabsTab>
      </TabsList>
      <TabsPanel value="changelog" keepMounted hidden={view !== "changelog"}>{changelog}</TabsPanel>
      <TabsPanel value="by-day" keepMounted hidden={view !== "by-day"}>{byDay}</TabsPanel>
      <TabsPanel value="by-week" keepMounted hidden={view !== "by-week"}>{byWeek}</TabsPanel>
    </Tabs>
  );
}
