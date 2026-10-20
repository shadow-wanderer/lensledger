import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from './db/db'
import { hashPin } from './lib/hash'
import type { Company, Member } from './types'

const LS_COMPANY = 'lensledger.company'
const lsMe = (companyId: string) => `lensledger.me.${companyId}`

interface AppState {
  ready: boolean
  companies: Company[]
  company?: Company
  members: Member[]
  me?: Member
  actor: { id?: string; label: string }
  selectCompany: (id: string) => void
  /** Returns false if the PIN is wrong. */
  switchUser: (id: string, pin?: string) => Promise<boolean>
}

const Ctx = createContext<AppState | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const companiesQ = useLiveQuery(() => db.companies.toArray(), [])
  const [storedCompany, setStoredCompany] = useState(() => localStorage.getItem(LS_COMPANY))
  const companies = useMemo(
    () => [...(companiesQ ?? [])].sort((a, b) => a.name.localeCompare(b.name)),
    [companiesQ],
  )
  const company = companies.find((c) => c.id === storedCompany) ?? companies[0]
  const companyId = company?.id

  const membersQ = useLiveQuery(
    () => (companyId ? db.members.where('companyId').equals(companyId).toArray() : Promise.resolve([] as Member[])),
    [companyId],
  )
  const members = useMemo(() => membersQ ?? [], [membersQ])
  const [meOverride, setMeOverride] = useState<Record<string, string>>({})

  const savedMe = companyId ? (meOverride[companyId] ?? localStorage.getItem(lsMe(companyId))) : null
  const active = members.filter((m) => m.active)
  const me =
    active.find((m) => m.id === savedMe) ??
    active.find((m) => m.role === 'owner') ??
    active[0] ??
    members[0]

  const selectCompany = useCallback((id: string) => {
    localStorage.setItem(LS_COMPANY, id)
    setStoredCompany(id)
  }, [])

  const switchUser = useCallback(
    async (id: string, pin?: string) => {
      if (!companyId) return false
      const m = await db.members.get(id)
      if (!m) return false
      if (m.pinHash && (await hashPin(pin ?? '', m.id)) !== m.pinHash) return false
      localStorage.setItem(lsMe(companyId), id)
      setMeOverride((o) => ({ ...o, [companyId]: id }))
      return true
    },
    [companyId],
  )

  const value: AppState = {
    ready: companiesQ !== undefined,
    companies,
    company,
    members,
    me,
    actor: { id: me?.id, label: me?.name ?? 'Unknown' },
    selectCompany,
    switchUser,
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useApp(): AppState {
  const c = useContext(Ctx)
  if (!c) throw new Error('AppProvider missing')
  return c
}

/** For pages that only render once a company exists. */
export function useCompany(): Company {
  const { company } = useApp()
  if (!company) throw new Error('No company selected')
  return company
}
