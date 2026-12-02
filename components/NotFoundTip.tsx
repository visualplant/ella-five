"use client";
import { useState } from "react";
import SuggestPerson from "@/components/SuggestPerson";

// Empty state for a lookup with no confirmed person: "Not found. Send Ella a tip."
export default function NotFoundTip({ query }: { query: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="dir-empty">
      <h2 className="dir-h2">
        Not found.{" "}
        <button type="button" className="dir-tip" aria-expanded={open} onClick={() => setOpen(true)}>Send Ella a tip</button>.
      </h2>
      {open && <SuggestPerson initialName={query} query={query} />}
    </div>
  );
}
