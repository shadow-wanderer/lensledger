/** The app logo, drawn inline so it picks up the active accent color instead of a fixed one. */
export function BrandMark({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 128 128" className={className} aria-hidden="true">
      <rect width="128" height="128" rx="28" style={{ fill: 'var(--a-600)' }} />
      <circle cx="64" cy="64" r="36" fill="none" stroke="#fff" strokeWidth="8" />
      <circle cx="64" cy="64" r="14" fill="#fff" />
      <path
        d="M64 28 L84 62 M100 64 L66 84 M64 100 L44 66 M28 64 L62 44"
        stroke="#fff"
        strokeWidth="5"
        strokeLinecap="round"
        opacity=".75"
        fill="none"
      />
    </svg>
  )
}
