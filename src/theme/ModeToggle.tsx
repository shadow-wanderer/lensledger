import { useModePref, useSystemDark, writeModePref } from './store'
import { resolveMode, type ModePref } from './themes'

const NEXT: Record<ModePref, ModePref> = { system: 'light', light: 'dark', dark: 'system' }
const ICON: Record<ModePref, string> = { system: '🖥', light: '☀', dark: '🌙' }
const NAME: Record<ModePref, string> = { system: 'Match device', light: 'Light', dark: 'Dark' }

/** One-tap cycle: match device, light, dark. Available to every role. */
export function ModeToggle() {
  const pref = useModePref()
  const shown = resolveMode(pref, useSystemDark())
  return (
    <button
      type="button"
      onClick={() => writeModePref(NEXT[pref])}
      title={`Brightness: ${NAME[pref]} (click for ${NAME[NEXT[pref]]})`}
      aria-label={`Brightness: ${NAME[pref]}. Switch to ${NAME[NEXT[pref]]}.`}
      className="mt-3 flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-xs text-slate-500 hover:bg-slate-100"
    >
      <span aria-hidden>{ICON[pref]}</span>
      {NAME[pref]}
      {pref === 'system' && <span className="text-slate-400">({shown})</span>}
    </button>
  )
}
