"use client";

// Quiet back / forward controls with a range label ("Oct – Dec 2026"), shared by the By day and By week views.
export default function ChangelogPager({ label, prevLabel, nextLabel, onPrev, onNext }: {
  label: string;
  prevLabel?: string; // label of the earlier page, or undefined at the first page (button disabled)
  nextLabel?: string; // label of the later page, or undefined at the latest page (button disabled)
  onPrev: () => void;
  onNext: () => void;
}) {
  return (
    <div className="cl-nav" role="group" aria-label="Choose months">
      <button type="button" className="cl-nav-btn" onClick={onPrev} disabled={!prevLabel}
        aria-label={prevLabel ? `Show earlier months: ${prevLabel}` : "Show earlier months (already at the first release)"}>
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false"><path d="M10 3 5 8l5 5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      <span className="cl-range" aria-live="polite">{label}</span>
      <button type="button" className="cl-nav-btn" onClick={onNext} disabled={!nextLabel}
        aria-label={nextLabel ? `Show later months: ${nextLabel}` : "Show later months (already at the latest release)"}>
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false"><path d="m6 3 5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
    </div>
  );
}
