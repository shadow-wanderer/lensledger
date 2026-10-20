import { useId, useState } from 'react'
import { CATALOG, entryToItemPatch, searchCatalog, type CatalogEntry } from '../../lib/catalog'
import { fetchCatalogPhoto } from '../../lib/blobToData'
import { useToast } from '../../toast'
import { bareInput } from '../../ui'
import type { Item } from '../../types'

/**
 * "Start from the catalog": search a known model, pick it, and the form fills in the name,
 * brand, model, category, specs and photo. Anything can still be edited afterwards.
 */
export function CatalogPicker({ onPick }: { onPick: (patch: Partial<Item>) => void }) {
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState(false)
  const { toast } = useToast()
  const id = useId()
  const results = searchCatalog(q)

  async function choose(e: CatalogEntry) {
    setBusy(true)
    const patch = entryToItemPatch(e)
    try {
      if (e.image) patch.photo = await fetchCatalogPhoto(e.image.localFile)
    } catch {
      // The details are still worth having without the picture, so say so and carry on.
      delete patch.photoCredit
      delete patch.photoSourceUrl
      toast('Filled in the details, but the catalog photo could not be loaded. You can add your own.', 'error')
    }
    setBusy(false)
    onPick(patch)
    setQ('')
  }

  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
      <label htmlFor={id} className="mb-1 block text-xs font-medium text-slate-600">
        Start from the catalog <span className="font-normal text-slate-400">({CATALOG.length} popular models)</span>
      </label>
      <input
        id={id}
        type="search"
        autoComplete="off"
        className={bareInput}
        placeholder="Search a camera or lens, e.g. canon r5…"
        value={q}
        disabled={busy}
        onChange={(ev) => setQ(ev.target.value)}
      />
      {q.trim() !== '' && (
        <ul aria-label="Catalog results" className="mt-2 max-h-48 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200 bg-white">
          {results.length === 0 && <li className="px-3 py-2 text-sm text-slate-500">Not in the catalog. Fill in the details below by hand.</li>}
          {results.map((e) => (
            <li key={e.id}>
              <button
                type="button"
                disabled={busy}
                onClick={() => void choose(e)}
                className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm hover:bg-slate-50 disabled:opacity-50"
              >
                <span className="min-w-0 truncate font-medium text-slate-900">{e.name}</span>
                <span className="shrink-0 text-xs text-slate-500">
                  {e.category}
                  {e.image ? ' · photo' : ''}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
