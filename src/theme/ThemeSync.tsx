import { useEffect } from 'react'
import { useApp } from '../state'
import { useDarkTheme, useLightTheme, useModePref, useSystemDark } from './store'
import { applyTheme, normalizeAccent, resolveMode } from './themes'

/** Keeps <html data-accent data-mode data-light data-dark> in step with the company and this device's choices. */
export function ThemeSync() {
  const { ready, company } = useApp()
  const pref = useModePref()
  const light = useLightTheme()
  const dark = useDarkTheme()
  const systemDark = useSystemDark()
  const accent = normalizeAccent(company?.accent)
  const mode = resolveMode(pref, systemDark)

  useEffect(() => {
    // Until the database has loaded we don't know the company's accent. Leave the
    // one set by the early script in index.html alone so there is no color flash.
    if (!ready) return
    applyTheme({ accent, mode, light, dark })
  }, [ready, accent, mode, light, dark])

  return null
}
