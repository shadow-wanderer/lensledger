import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'

type Kind = 'ok' | 'error'
interface ToastItem {
  id: number
  kind: Kind
  text: string
}

interface ToastApi {
  toast: (text: string, kind?: Kind) => void
  /** Runs an async action, shows its error (if any) and optionally a success message. Returns undefined on failure. */
  run: <T>(fn: () => Promise<T>, success?: string) => Promise<T | undefined>
}

const Ctx = createContext<ToastApi | null>(null)
let seq = 0

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const toast = useCallback((text: string, kind: Kind = 'ok') => {
    const id = ++seq
    setItems((xs) => [...xs, { id, kind, text }])
    setTimeout(() => setItems((xs) => xs.filter((x) => x.id !== id)), kind === 'error' ? 6000 : 3000)
  }, [])
  const run = useCallback(
    async <T,>(fn: () => Promise<T>, success?: string) => {
      try {
        const r = await fn()
        if (success) toast(success)
        return r
      } catch (e) {
        toast(e instanceof Error ? e.message : 'Something went wrong', 'error')
        return undefined
      }
    },
    [toast],
  )
  const api = useMemo(() => ({ toast, run }), [toast, run])
  return (
    <Ctx.Provider value={api}>
      {children}
      <div className="no-print fixed bottom-4 right-4 z-[100] flex max-w-sm flex-col gap-2">
        {items.map((t) => (
          <div
            key={t.id}
            role="status"
            className={`rounded-lg px-4 py-3 text-sm text-white shadow-lg ${t.kind === 'error' ? 'bg-rose-600' : 'bg-slate-800'}`}
          >
            {t.text}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  )
}

export function useToast(): ToastApi {
  const c = useContext(Ctx)
  if (!c) throw new Error('ToastProvider missing')
  return c
}
