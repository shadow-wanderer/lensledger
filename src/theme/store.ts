import { useSyncExternalStore } from 'react'
import {
  DARK_STORAGE_KEY,
  DEFAULT_DARK,
  DEFAULT_LIGHT,
  DEFAULT_MODE,
  LIGHT_STORAGE_KEY,
  MODE_STORAGE_KEY,
  normalizeDark,
  normalizeLight,
  normalizeMode,
  type DarkId,
  type LightId,
  type ModePref,
} from './themes'

/**
 * Per-device theme preferences (brightness, light theme, dark theme). They live in
 * localStorage, not the company record, because they depend on the screen and the room.
 */
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((l) => l())

function subscribe(cb: () => void) {
  listeners.add(cb)
  window.addEventListener('storage', cb) // another tab changed it
  return () => {
    listeners.delete(cb)
    window.removeEventListener('storage', cb)
  }
}

function createPref<T extends string>(key: string, normalize: (raw: string | null) => T, fallback: T) {
  const read = (): T => {
    try {
      return normalize(localStorage.getItem(key))
    } catch {
      return fallback
    }
  }
  const write = (value: T) => {
    try {
      localStorage.setItem(key, value)
    } catch {
      /* private browsing: keeps working until the page closes */
    }
    notify()
  }
  const use = () => useSyncExternalStore(subscribe, read, () => fallback)
  return { read, write, use }
}

const modePref = createPref<ModePref>(MODE_STORAGE_KEY, normalizeMode, DEFAULT_MODE)
const lightPref = createPref<LightId>(LIGHT_STORAGE_KEY, normalizeLight, DEFAULT_LIGHT)
const darkPref = createPref<DarkId>(DARK_STORAGE_KEY, normalizeDark, DEFAULT_DARK)

export const useModePref = modePref.use
export const writeModePref = modePref.write
export const useLightTheme = lightPref.use
export const writeLightTheme = lightPref.write
export const useDarkTheme = darkPref.use
export const writeDarkTheme = darkPref.write

const DARK_QUERY = '(prefers-color-scheme: dark)'

/** Whether the device itself is set to dark. Updates live when the OS setting changes. */
export function useSystemDark(): boolean {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(DARK_QUERY)
      mq.addEventListener('change', cb)
      return () => mq.removeEventListener('change', cb)
    },
    () => window.matchMedia(DARK_QUERY).matches,
    () => false,
  )
}
