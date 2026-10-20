import { useApp } from '../state'
import { Link, go } from '../router'
import { can, type Permission } from '../lib/perms'
import { ROLES } from '../types'
import { BrandMark } from './BrandMark'

const NAV: { to: string; key: string; label: string; icon: string; perm?: Permission }[] = [
  { to: '/dashboard', key: 'dashboard', label: 'Dashboard', icon: '▦' },
  { to: '/jobs', key: 'jobs', label: 'Jobs', icon: '📅' },
  { to: '/clients', key: 'clients', label: 'Clients', icon: '👥', perm: 'clients' },
  { to: '/inventory', key: 'inventory', label: 'Inventory', icon: '📷' },
  { to: '/estimate', key: 'estimate', label: 'Quote estimator', icon: '✨', perm: 'finance' },
  { to: '/docs', key: 'docs', label: 'Quotes & invoices', icon: '🧾', perm: 'finance' },
  { to: '/expenses', key: 'expenses', label: 'Expenses', icon: '💳', perm: 'finance' },
  { to: '/reports', key: 'reports', label: 'Reports', icon: '📈', perm: 'finance' },
  { to: '/team', key: 'team', label: 'Team', icon: '🧑‍🤝‍🧑', perm: 'team' },
  { to: '/settings', key: 'settings', label: 'Settings', icon: '⚙', perm: 'settings' },
]

export function Brand() {
  return (
    <Link to="/dashboard" className="mb-4 flex items-center gap-2 text-lg font-bold text-slate-900">
      <BrandMark /> LensLedger
    </Link>
  )
}

export function NavList({ page, onNavigate }: { page: string; onNavigate?: () => void }) {
  const { me } = useApp()
  const items = NAV.filter((n) => !n.perm || can(me?.role, n.perm))
  return (
    <nav className="flex flex-col gap-0.5" aria-label="Main">
      {items.map((n) => (
        <Link
          key={n.key}
          to={n.to}
          onClick={onNavigate}
          className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium ${
            page === n.key ? 'bg-indigo-100 font-semibold text-indigo-700' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <span aria-hidden className="w-5 text-center">
            {n.icon}
          </span>
          {n.label}
        </Link>
      ))}
    </nav>
  )
}

export function CompanySwitcher({ onAdd }: { onAdd: () => void }) {
  const { companies, company, selectCompany } = useApp()
  return (
    <div>
      <label htmlFor="company-switch" className="mb-1 block text-xs font-medium text-slate-500">
        Company
      </label>
      <select
        id="company-switch"
        value={company?.id}
        onChange={(e) => {
          if (e.target.value === '__new') onAdd()
          else {
            selectCompany(e.target.value)
            go('/dashboard')
          }
        }}
        className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm"
      >
        {companies.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
        <option value="__new">＋ Add another company…</option>
      </select>
    </div>
  )
}

export function UserChip({ onClick }: { onClick: () => void }) {
  const { members, me } = useApp()
  const role = ROLES.find((r) => r.value === me?.role)?.label
  return (
    <button
      onClick={onClick}
      disabled={members.filter((m) => m.active).length < 2}
      className="mt-4 flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-left text-sm hover:bg-slate-50 disabled:cursor-default disabled:hover:bg-transparent"
      title="Switch who is using the app"
    >
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-100 text-xs font-semibold text-indigo-700">
        {me?.name.slice(0, 1).toUpperCase()}
      </span>
      <span className="min-w-0">
        <span className="block truncate font-medium text-slate-800">{me?.name}</span>
        <span className="block text-xs text-slate-500">{role}</span>
      </span>
    </button>
  )
}
