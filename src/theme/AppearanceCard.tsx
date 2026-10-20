import { updateCompany } from '../db/company'
import { useCompany } from '../state'
import { useToast } from '../toast'
import { Card } from '../ui'
import { ThemeTile } from './ThemeTile'
import { useDarkTheme, useLightTheme, useModePref, writeDarkTheme, writeLightTheme, writeModePref } from './store'
import { ACCENTS, DARK_THEMES, LIGHT_THEMES, normalizeAccent, type ModePref } from './themes'

const MODES: { value: ModePref; label: string }[] = [
  { value: 'light', label: '☀ Light' },
  { value: 'dark', label: '🌙 Dark' },
  { value: 'system', label: '🖥 Match device' },
]

const Label = ({ children }: { children: string }) => <p className="mb-2 text-xs font-medium text-slate-600">{children}</p>

/**
 * Accent color is saved per company, so two businesses can look different and you can
 * tell at a glance which one you are in. Brightness and the light and dark background
 * themes are per device, because they depend on the screen and the room.
 */
export function AppearanceCard() {
  const company = useCompany()
  const { run } = useToast()
  const mode = useModePref()
  const light = useLightTheme()
  const dark = useDarkTheme()
  const accent = normalizeAccent(company.accent)

  return (
    <Card className="space-y-5 p-5">
      <h2 className="font-semibold text-slate-900">Appearance</h2>

      <div>
        <Label>{`Accent color for ${company.name}`}</Label>
        <div role="radiogroup" aria-label="Color theme" className="flex flex-wrap gap-2">
          {ACCENTS.map((a) => (
            <button
              key={a.id}
              type="button"
              role="radio"
              aria-checked={accent === a.id}
              onClick={() => void run(() => updateCompany(company.id, { accent: a.id }))}
              data-accent={a.id}
              className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm ${
                accent === a.id ? 'border-indigo-600 bg-indigo-50 font-medium text-slate-900' : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span aria-hidden className="h-4 w-4 rounded-full" style={{ background: 'var(--a-600)' }} />
              {a.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <Label>Brightness on this device</Label>
        <div role="radiogroup" aria-label="Brightness" className="inline-flex overflow-hidden rounded-lg border border-slate-300">
          {MODES.map((m) => (
            <button
              key={m.value}
              type="button"
              role="radio"
              aria-checked={mode === m.value}
              onClick={() => writeModePref(m.value)}
              className={`px-3 py-1.5 text-sm ${mode === m.value ? 'bg-indigo-600 text-white' : 'bg-white text-slate-700 hover:bg-slate-50'}`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <Label>Light background</Label>
        <div role="radiogroup" aria-label="Light background" className="flex flex-wrap gap-3">
          {LIGHT_THEMES.map((t) => (
            <ThemeTile key={t.id} mode="light" id={t.id} label={t.label} blurb={t.blurb} selected={light === t.id} onSelect={() => writeLightTheme(t.id)} />
          ))}
        </div>
      </div>

      <div>
        <Label>Dark background</Label>
        <div role="radiogroup" aria-label="Dark background" className="flex flex-wrap gap-3">
          {DARK_THEMES.map((t) => (
            <ThemeTile key={t.id} mode="dark" id={t.id} label={t.label} blurb={t.blurb} selected={dark === t.id} onSelect={() => writeDarkTheme(t.id)} />
          ))}
        </div>
        <p className="mt-2 text-xs text-slate-500">Light and dark backgrounds are remembered separately. Brightness decides which one you see.</p>
      </div>
    </Card>
  )
}
