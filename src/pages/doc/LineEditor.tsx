import { blankLine } from '../../db/accounting'
import { useCatalog } from '../../hooks'
import { useCompany } from '../../state'
import { centsToInput, fmtMoney, toCents } from '../../lib/money'
import { bareInput, Button } from '../../ui'
import type { LineItem } from '../../types'

/** Editable list of invoice lines. Money is typed in dollars and kept as cents. */
export function LineEditor({ lines, onChange }: { lines: LineItem[]; onChange: (l: LineItem[]) => void }) {
  const company = useCompany()
  const catalog = useCatalog(company.id)
  const update = (id: string, p: Partial<LineItem>) => onChange(lines.map((l) => (l.id === id ? { ...l, ...p } : l)))

  return (
    <div className="space-y-2">
      <div className="hidden grid-cols-12 gap-2 text-xs font-medium text-slate-500 sm:grid">
        <span className="col-span-6">Description</span>
        <span className="col-span-1">Qty</span>
        <span className="col-span-2">Price ($)</span>
        <span className="col-span-1 text-center">Tax</span>
        <span className="col-span-2 text-right">Amount</span>
      </div>
      {lines.map((l) => (
        <div key={l.id} className="grid grid-cols-12 items-center gap-2">
          <input
            aria-label="Description"
            className={`${bareInput} col-span-12 sm:col-span-6`}
            value={l.description}
            onChange={(e) => update(l.id, { description: e.target.value })}
            placeholder="What are you charging for?"
          />
          <input
            aria-label="Quantity"
            type="number"
            min="0"
            step="any"
            className={`${bareInput} col-span-3 sm:col-span-1`}
            value={l.qty}
            onChange={(e) => update(l.id, { qty: e.target.value === '' ? 0 : Number(e.target.value) })}
          />
          <PriceInput cents={l.unitCents} onCents={(c) => update(l.id, { unitCents: c })} className="col-span-4 sm:col-span-2" />
          <label className="col-span-2 flex justify-center sm:col-span-1" title="Taxable">
            <input type="checkbox" aria-label="Taxable" checked={l.taxable} onChange={(e) => update(l.id, { taxable: e.target.checked })} />
          </label>
          <span className="col-span-2 text-right text-sm tabular-nums sm:col-span-1">{fmtMoney(Math.round(l.qty * l.unitCents))}</span>
          <button
            type="button"
            aria-label="Remove line"
            className="col-span-1 text-slate-400 hover:text-rose-600"
            onClick={() => onChange(lines.length > 1 ? lines.filter((x) => x.id !== l.id) : [blankLine()])}
          >
            ✕
          </button>
        </div>
      ))}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        <Button size="sm" onClick={() => onChange([...lines, blankLine()])}>＋ Add line</Button>
        {catalog.length > 0 && (
          <select
            aria-label="Add from saved items"
            className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
            value=""
            onChange={(e) => {
              const c = catalog.find((x) => x.id === e.target.value)
              if (!c) return
              const fresh = { ...blankLine(), description: c.description || c.name, unitCents: c.unitCents, taxable: c.taxable }
              const onlyBlank = lines.length === 1 && !lines[0].description && !lines[0].unitCents
              onChange(onlyBlank ? [fresh] : [...lines, fresh])
            }}
          >
            <option value="">＋ Add a saved item…</option>
            {catalog.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({fmtMoney(c.unitCents)})
              </option>
            ))}
          </select>
        )}
      </div>
    </div>
  )
}

/** Dollar input that only commits on blur so typing "12." never gets rewritten under the cursor. */
export function PriceInput({ cents, onCents, className = '' }: { cents: number; onCents: (c: number) => void; className?: string }) {
  return (
    <input
      aria-label="Price"
      inputMode="decimal"
      key={cents}
      defaultValue={cents ? centsToInput(cents) : ''}
      placeholder="0.00"
      className={`${bareInput} ${className}`}
      onBlur={(e) => onCents(toCents(e.target.value))}
      onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
    />
  )
}
