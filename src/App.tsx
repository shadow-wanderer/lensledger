import type { ReactElement } from 'react'
import { useApp } from './state'
import { useRoute } from './router'
import { Layout } from './components/Layout'
import { Onboarding } from './pages/Onboarding'
import { Dashboard } from './pages/Dashboard'
import { ClientsPage } from './pages/Clients'
import { JobsPage } from './pages/Jobs'
import { JobDetail } from './pages/JobDetail'
import { InventoryPage } from './pages/Inventory'
import { ItemDetail } from './pages/ItemDetail'
import { DocsPage } from './pages/Docs'
import { DocEditor } from './pages/DocEditor'
import { DocView } from './pages/DocView'
import { QuoteBuilder } from './pages/QuoteBuilder'
import { ExpensesPage } from './pages/Expenses'
import { TeamPage } from './pages/Team'
import { SettingsPage } from './pages/Settings'
import { ReportsPage } from './pages/Reports'
import { can } from './lib/perms'
import { Empty } from './ui'

export default function App() {
  const { ready, company, me } = useApp()
  const route = useRoute()

  if (!ready) return <div className="p-10 text-center text-slate-500">Loading…</div>
  if (!company) return <Onboarding first />

  const [page = 'dashboard', id, sub] = route.segments
  const needs = (perm: Parameters<typeof can>[1], node: ReactElement) =>
    can(me?.role, perm) ? node : <Empty title="Not available for your role" hint="Ask an owner or admin if you need access." />

  let body: ReactElement
  switch (page) {
    case 'dashboard':
      body = <Dashboard />
      break
    case 'clients':
      body = needs('clients', <ClientsPage />)
      break
    case 'jobs':
      body = id ? <JobDetail id={id} /> : <JobsPage />
      break
    case 'inventory':
      body = id ? <ItemDetail id={id} /> : <InventoryPage />
      break
    case 'docs':
      body = needs(
        'finance',
        id === 'new' ? (
          <DocEditor key={route.query.toString()} query={route.query} />
        ) : id && sub === 'edit' ? (
          <DocEditor key={id} editId={id} query={route.query} />
        ) : id ? (
          <DocView id={id} />
        ) : (
          <DocsPage filter={route.query.get('type') ?? 'all'} />
        ),
      )
      break
    case 'estimate':
      body = needs('finance', <QuoteBuilder query={route.query} />)
      break
    case 'expenses':
      body = needs('finance', <ExpensesPage />)
      break
    case 'reports':
      body = needs('finance', <ReportsPage />)
      break
    case 'team':
      body = needs('team', <TeamPage />)
      break
    case 'settings':
      body = needs('settings', <SettingsPage />)
      break
    default:
      body = <Empty title="Page not found" />
  }
  return <Layout page={page}>{body}</Layout>
}
