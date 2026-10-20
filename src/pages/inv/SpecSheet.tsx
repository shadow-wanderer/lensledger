import { Card } from '../../ui'
import type { Item } from '../../types'

/** The item's spec sheet and, when its photo came from the catalog, the credit the photo's license requires. */
export function SpecSheet({ item }: { item: Item }) {
  const specs = item.specs ?? []
  if (specs.length === 0 && !item.photoCredit) return null
  return (
    <Card className="p-4">
      {specs.length > 0 && (
        <>
          <h2 className="mb-2 font-semibold text-slate-900">Specs</h2>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
            {specs.map((s) => (
              <div key={s.label} className="contents">
                <dt className="text-slate-500">{s.label}</dt>
                <dd className="text-slate-900">{s.value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-2 text-xs text-slate-400">Specs from Wikipedia (CC BY-SA 4.0). Check them against your own unit.</p>
        </>
      )}
      {item.photoCredit && (
        <p className={`text-xs text-slate-500 ${specs.length ? 'mt-2 border-t border-slate-100 pt-2' : ''}`}>
          {item.photoSourceUrl ? (
            <a href={item.photoSourceUrl} target="_blank" rel="noreferrer" className="text-indigo-700 hover:underline">
              {item.photoCredit}
            </a>
          ) : (
            item.photoCredit
          )}
        </p>
      )}
    </Card>
  )
}
