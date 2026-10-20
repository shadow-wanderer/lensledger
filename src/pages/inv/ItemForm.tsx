import { useState } from 'react'
import { centsToInput, toCents } from '../../lib/money'
import { fileToDataUrl } from '../../lib/image'
import { useToast } from '../../toast'
import { Button, Modal, Select, TextArea, TextInput } from '../../ui'
import { CatalogPicker } from './CatalogPicker'
import { ITEM_CATEGORIES, type Item, type ItemCondition } from '../../types'

export function ItemForm({ item, isNew, onSave, onClose }: { item: Item; isNew: boolean; onSave: (i: Item) => void; onClose: () => void }) {
  const [i, setI] = useState(item)
  const [price, setPrice] = useState(centsToInput(item.purchaseCents))
  const { run } = useToast()
  const set = <K extends keyof Item>(k: K, v: Item[K]) => setI((p) => ({ ...p, [k]: v }))
  // A photo credit belongs to one specific photo. Replacing or removing the photo must drop it.
  const setPhoto = (photo: string | undefined) => setI((p) => ({ ...p, photo, photoCredit: undefined, photoSourceUrl: undefined }))

  return (
    <Modal title={isNew ? 'Add gear' : i.name || 'Edit gear'} onClose={onClose} wide>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault()
          if (i.name.trim()) onSave({ ...i, name: i.name.trim(), purchaseCents: toCents(price) })
        }}
      >
        {isNew && <CatalogPicker onPick={(patch) => setI((p) => ({ ...p, ...patch }))} />}
        <div className="flex items-center gap-4">
          {i.photo ? (
            <img src={i.photo} alt="Item" className="h-20 w-20 rounded-lg border border-slate-200 object-cover" />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-lg bg-slate-100 text-2xl">📷</div>
          )}
          <div className="space-y-1 text-sm">
            <input
              type="file"
              accept="image/*"
              capture="environment"
              aria-label="Item photo"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) void run(async () => setPhoto(await fileToDataUrl(f, 600)))
              }}
            />
            {i.photo && (
              <button type="button" className="block text-xs text-rose-600" onClick={() => setPhoto(undefined)}>
                Remove photo
              </button>
            )}
            {i.photoCredit && <p className="max-w-xs text-xs text-slate-500">{i.photoCredit}</p>}
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <TextInput label="Name" required autoFocus value={i.name} onChange={(e) => set('name', e.target.value)} placeholder="Canon EOS R5" />
          <Select label="Category" value={i.category} onChange={(e) => set('category', e.target.value)}>
            {ITEM_CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </Select>
          <TextInput label="Brand" value={i.brand} onChange={(e) => set('brand', e.target.value)} />
          <TextInput label="Model" value={i.model} onChange={(e) => set('model', e.target.value)} />
          <TextInput label="Serial number" value={i.serial} onChange={(e) => set('serial', e.target.value)} />
          <Select label="Condition" value={i.condition} onChange={(e) => set('condition', e.target.value as ItemCondition)}>
            <option value="new">New</option>
            <option value="good">Good</option>
            <option value="fair">Fair</option>
            <option value="needs_repair">Needs repair</option>
          </Select>
          <TextInput label="Purchase date" type="date" value={i.purchaseDate} onChange={(e) => set('purchaseDate', e.target.value)} />
          <TextInput label="Purchase price ($)" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} />
          <TextInput label="Next service due" type="date" value={i.nextServiceDate} onChange={(e) => set('nextServiceDate', e.target.value)} hint="Sensor cleaning, calibration, firmware…" />
        </div>
        <TextArea label="Notes" value={i.notes} onChange={(e) => set('notes', e.target.value)} />
        <div className="flex justify-end gap-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit">
            Save
          </Button>
        </div>
      </form>
    </Modal>
  )
}
