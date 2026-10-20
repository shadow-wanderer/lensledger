import { useState, type ReactNode } from 'react'
import { useApp } from '../state'
import { Onboarding } from '../pages/Onboarding'
import { Brand, CompanySwitcher, NavList, UserChip } from './Sidebar'
import { SwitchUser } from './SwitchUser'
import { ModeToggle } from '../theme/ModeToggle'

export function Layout({ page, children }: { page: string; children: ReactNode }) {
  const { company } = useApp()
  const [open, setOpen] = useState(false)
  const [adding, setAdding] = useState(false)
  const [switching, setSwitching] = useState(false)

  return (
    <div className="flex min-h-full">
      <aside className="no-print hidden w-60 shrink-0 flex-col border-r border-slate-200 bg-white p-4 md:flex">
        <Brand />
        <CompanySwitcher onAdd={() => setAdding(true)} />
        <div className="mt-4 flex-1">
          <NavList page={page} />
        </div>
        <ModeToggle />
        <UserChip onClick={() => setSwitching(true)} />
      </aside>

      {open && (
        <div className="no-print fixed inset-0 z-40 md:hidden" onClick={() => setOpen(false)}>
          <div className="absolute inset-0 bg-slate-900/40" />
          <aside className="absolute left-0 top-0 flex h-full w-64 flex-col bg-white p-4" onClick={(e) => e.stopPropagation()}>
            <Brand />
            <CompanySwitcher onAdd={() => setAdding(true)} />
            <div className="mt-4 flex-1 overflow-y-auto">
              <NavList page={page} onNavigate={() => setOpen(false)} />
            </div>
            <ModeToggle />
            <UserChip onClick={() => setSwitching(true)} />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-3 md:hidden">
          <button aria-label="Open menu" onClick={() => setOpen(true)} className="rounded p-1 text-xl text-slate-600">
            ☰
          </button>
          <span className="truncate font-semibold text-slate-800">{company?.name}</span>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6">{children}</main>
      </div>

      {adding && <Onboarding onDone={() => setAdding(false)} onCancel={() => setAdding(false)} />}
      {switching && <SwitchUser onClose={() => setSwitching(false)} />}
    </div>
  )
}
