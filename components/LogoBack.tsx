// Left-pointing back arrow shown to the left of the "Ella 5x5" logo on internal pages. It sits inside the
// same link as the logo (both go home). Same chevron path, stroke and hover background as the category
// prev/next arrows (PersonNav, .pv-nb).
export default function LogoBack() {
  return (
    <span className="lb-arrow" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke">
        <path d="M15 4.5 7.5 12l7.5 7.5" vectorEffect="non-scaling-stroke" />
      </svg>
    </span>
  );
}
