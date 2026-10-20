import { useMemo, useState } from 'react'
import { addItem, blankItem } from '../db/inventory'
import { useApp, useCompany } from '../state'
import { useItems } from '../hooks'
import { useToast } from '../toast'
import { can } from '../lib/perms'
import { fmtMoney } from '../lib/money'
import { todayISO } from '../lib/dates'
import { Button, Card, Empty, PageHeader, SearchBox, Select, matches } from '../ui'
import { ItemForm } from './inv/ItemForm'
import { ItemRow } from './inv/ItemRow'
import { CheckOutModal } from './inv/CheckOutModal'
import { LabelSheet } from './inv/LabelSheet'
import { ITEM_CATEGORIES, type Item, type ItemStatus } from '../types'

export function InventoryPage() {
  const company = useCompany()
  const { me, actor } = useApp()
  const items = useItems(company.id)
  const { run } = useToast()
  const [q, setQ] = useState('')
  const [status, setStatus] = useState<'active' | ItemStatus>('active')
  const [category, setCategory] = useState('')
  const [adding, setAdding] = useState<Item | null>(null)
  const [picked, setPicked] = useState<Set<string>>(new Set())
  const [checkingOut, setCheckingOut] = useState(false)
  const [labels, setLabels] = useState(false)
  const manage = can(me?.role, 'editInventory')
  const today = todayISO()

  const rows = useMemo(
    () =>
      items
        .filter((i) => (status === 'active' ? i.status !== 'retired' : i.status === status))
        .filter((i) => !category || i.category === category)
        .filter((i) => matches(q, i.name, i.tag, i.serial, i.brand, i.model, i.holderLabel))
        .sort((a, b) => a.name.localeCompare(b.name)),
    [items, q, status, category],
  )
  const live = items.filter((i) => i.status !== 'retired')
  const value = live.reduce((s, i) => s + i.purchaseCents, 0)
  const outCount = live.filter((i) => i.status === 'out').length
  const dueService = live.filter((i) => i.nextServiceDate && i.nextServiceDate <= today).length
  const pickedItems = items.filter((i) => picked.has(i.id))
  const toggle = (id: string) =>
    setPicked((p) => {
      const n = new Set(p)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })
  const startAdd = () => setAdding(blankItem(company.id))

  async function save(i: Item) {
    const ok = await run(async () => { await addItem(i, actor); return true }, 'Gear added')
    if (ok) setAdding(null)
  }

  return (
    <>
      <PageHeader
        title="Inventory"
        subtitle={`${live.length} item${live.length === 1 ? '' : 's'} · ${outCount} out · ${fmtMoney(value)} at cost${dueService ? ` · ${dueService} due for service` : ''}`}
        actions={
          <>
            <Button onClick={() => setLabels(true)} disabled={items.length === 0}>Print QR labels</Button>
            {manage && <Button variant="primary" onClick={startAdd}>＋ Add gear</Button>}
          </>
        }
      />
      <div className="mb-4 flex flex-wrap items-end gap-2">
        <SearchBox value={q} onChange={setQ} placeholder="Search name, tag, serial, who has it…" />
        <div className="w-40">
          <Select label="Status" value={status} onChange={(e) => setStatus(e.target.value as typeof status)}>
            <option value="active">All active</option>
            <option value="available">Available</option>
            <option value="out">Checked out</option>
            <option value="maintenance">In service</option>
            <option value="retired">Retired</option>
          </Select>
        </div>
        <div className="w-44">
          <Select label="Category" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">All categories</option>
            {ITEM_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </Select>
        </div>
      </div>

      {picked.size > 0 && (
        <div className="mb-3 flex items-center gap-3 rounded-lg bg-indigo-50 px-4 py-2 text-sm">
          <span>{picked.size} selected</span>
          <Button size="sm" variant="primary" onClick={() => setCheckingOut(true)}>Check out selected</Button>
          <Button size="sm" variant="ghost" onClick={() => setPicked(new Set())}>Clear</Button>
        </div>
      )}

      {rows.length === 0 ? (
        <Empty
          title={items.length ? 'No gear matches' : 'No gear yet'}
          hint="Add your cameras, lenses, lights and other gear. Every check-out and return is logged."
          action={manage && !items.length ? <Button variant="primary" onClick={startAdd}>＋ Add gear</Button> : undefined}
        />
      ) : (
        <Card className="divide-y divide-slate-100">
          {rows.map((i) => (
            <ItemRow key={i.id} item={i} today={today} selected={picked.has(i.id)} onToggle={() => toggle(i.id)} />
          ))}
        </Card>
      )}

      {adding && <ItemForm item={adding} isNew onSave={save} onClose={() => setAdding(null)} />}
      {checkingOut && <CheckOutModal items={pickedItems} onClose={() => { setCheckingOut(false); setPicked(new Set()) }} />}
      {labels && <LabelSheet items={rows} onClose={() => setLabels(false)} />}
    </>
  )
}
