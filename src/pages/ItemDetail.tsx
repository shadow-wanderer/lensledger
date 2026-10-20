import { useState } from 'react'
import { updateItem } from '../db/inventory'
import { finishService, restoreItem, retireItem, startService } from '../db/maintenance'
import { useApp, useCompany } from '../state'
import { useItemOne } from '../hooks'
import { useToast } from '../toast'
import { can } from '../lib/perms'
import { fmtMoney } from '../lib/money'
import { fmtDate, todayISO, addDays } from '../lib/dates'
import { Badge, Button, Card, Empty, PageHeader, confirmAction } from '../ui'
import { go } from '../router'
import { ItemForm } from './inv/ItemForm'
import { CheckOutModal } from './inv/CheckOutModal'
import { CheckInModal } from './inv/CheckInModal'
import { HistoryCard } from './inv/HistoryCard'
import { SpecSheet } from './inv/SpecSheet'
import { STATUS_TEXT, STATUS_TONE } from './inv/ItemRow'

export function ItemDetail({ id }: { id: string }) {
  const company = useCompany()
  const { me, actor } = useApp()
  const item = useItemOne(id)
  const { run } = useToast()
  const [modal, setModal] = useState<'edit' | 'out' | 'in' | null>(null)
  const manage = can(me?.role, 'editInventory')

  if (item === undefined) return <p className="text-slate-500">Loading…</p>
  if (item === null || item.companyId !== company.id) {
    return <Empty title="Item not found" action={<Button onClick={() => go('/inventory')}>Back to inventory</Button>} />
  }
  const act = (fn: () => Promise<void>, msg: string) =>
    run(async () => {
      await fn()
      return true
    }, msg)
  const serviceDue = !!item.nextServiceDate && item.nextServiceDate <= todayISO() && item.status !== 'retired'
  const facts: [string, string][] = [
    ['Brand', item.brand],
    ['Model', item.model],
    ['Serial', item.serial],
    ['Condition', item.condition.replace('_', ' ')],
    ['Purchased', item.purchaseDate && fmtDate(item.purchaseDate)],
    ['Cost', item.purchaseCents ? fmtMoney(item.purchaseCents) : ''],
    ['Next service', item.nextServiceDate && fmtDate(item.nextServiceDate)],
  ]

  return (
    <>
      <PageHeader
        title={item.name}
        subtitle={`${item.tag} · ${item.category}`}
        actions={
          <>
            <Button onClick={() => go('/inventory')}>← Inventory</Button>
            {item.status === 'available' && <Button variant="primary" onClick={() => setModal('out')}>Check out</Button>}
            {item.status === 'out' && <Button variant="primary" onClick={() => setModal('in')}>Check in</Button>}
            {manage && <Button onClick={() => setModal('edit')}>Edit</Button>}
          </>
        }
      />
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="space-y-3 p-4">
          {item.photo && <img src={item.photo} alt={item.name} className="w-full rounded-lg object-cover" />}
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={STATUS_TONE[item.status]}>{STATUS_TEXT[item.status]}</Badge>
            {item.status === 'out' && <span className="text-sm text-slate-600">with <b>{item.holderLabel}</b></span>}
            {serviceDue && <Badge tone="amber">Service due</Badge>}
          </div>
          <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
            {facts.filter(([, v]) => v).map(([k, v]) => (
              <div key={k}>
                <dt className="text-xs text-slate-500">{k}</dt>
                <dd className="first-letter:uppercase">{v}</dd>
              </div>
            ))}
          </dl>
          {item.notes && <p className="whitespace-pre-wrap text-sm text-slate-600">{item.notes}</p>}
          {manage && (
            <div className="flex flex-wrap gap-2 border-t pt-3">
              {item.status === 'available' && (
                <Button size="sm" onClick={() => void act(() => startService(item.id, actor, 'Sent for service'), 'Moved to service')}>Send for service</Button>
              )}
              {item.status === 'maintenance' && (
                <Button size="sm" variant="primary" onClick={() => void act(() => finishService(item.id, addDays(todayISO(), 365), actor, 'Service complete'), 'Back in the pool')}>
                  Mark service done
                </Button>
              )}
              {item.status !== 'retired' && item.status !== 'out' && (
                <Button size="sm" variant="ghost" onClick={() => confirmAction(`Retire ${item.name}? It stays in the history.`) && void act(() => retireItem(item.id, actor), 'Retired')}>
                  Retire
                </Button>
              )}
              {item.status === 'retired' && <Button size="sm" onClick={() => void act(() => restoreItem(item.id, actor), 'Restored')}>Restore</Button>}
            </div>
          )}
        </Card>
        <HistoryCard itemId={item.id} />
        <div className="lg:col-span-3">
          <SpecSheet item={item} />
        </div>
      </div>

      {modal === 'edit' && (
        <ItemForm item={item} isNew={false} onSave={async (i) => { await run(() => updateItem(i), 'Saved'); setModal(null) }} onClose={() => setModal(null)} />
      )}
      {modal === 'out' && <CheckOutModal items={[item]} onClose={() => setModal(null)} />}
      {modal === 'in' && <CheckInModal item={item} onClose={() => setModal(null)} />}
    </>
  )
}
