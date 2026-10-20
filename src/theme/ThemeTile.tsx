/**
 * A clickable mini-preview of a background theme. The palette is applied to the tile
 * itself through data attributes, so the preview is always the real theme, never a copy.
 * It uses inline styles on theme variables (not Tailwind classes) so it stays correct
 * even when the page is in the opposite brightness.
 */
export function ThemeTile({
  mode,
  id,
  label,
  blurb,
  selected,
  onSelect,
}: {
  mode: 'light' | 'dark'
  id: string
  label: string
  blurb: string
  selected: boolean
  onSelect: () => void
}) {
  const attrs = mode === 'light' ? { 'data-mode': 'light', 'data-light': id } : { 'data-mode': 'dark', 'data-dark': id }
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      aria-label={`${label}. ${blurb}`}
      onClick={onSelect}
      {...attrs}
      className="w-32 overflow-hidden rounded-xl text-left outline-offset-2"
      style={{
        background: 'var(--page-bg)',
        border: `2px solid ${selected ? 'var(--a-600)' : 'var(--color-slate-200)'}`,
        boxShadow: selected ? '0 0 0 2px var(--a-200)' : undefined,
      }}
    >
      <span className="block p-2">
        <span
          className="block rounded-md p-1.5"
          style={{ background: 'var(--surface)', border: '1px solid var(--color-slate-200)' }}
        >
          <span className="block text-[11px] font-semibold leading-tight" style={{ color: 'var(--color-slate-900)' }}>
            Heading
          </span>
          <span className="mt-0.5 block text-[10px] leading-tight" style={{ color: 'var(--color-slate-500)' }}>
            Body text
          </span>
          <span className="mt-1 block h-2 w-10 rounded" style={{ background: 'var(--a-600)' }} />
        </span>
      </span>
      <span
        className="block px-2 pb-1.5 text-xs font-medium"
        style={{ color: 'var(--color-slate-800)' }}
      >
        {selected ? '✓ ' : ''}
        {label}
      </span>
    </button>
  )
}
