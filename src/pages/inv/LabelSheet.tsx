import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { Button, Modal } from '../../ui'
import type { Item } from '../../types'

/** QR payload deep-links back into this app so scanning a label opens the item. */
export function itemLink(id: string): string {
  return `${window.location.origin}${window.location.pathname}#/inventory/${id}`
}

export function LabelSheet({ items, onClose }: { items: Item[]; onClose: () => void }) {
  const [codes, setCodes] = useState<Record<string, string>>({})

  useEffect(() => {
    let cancelled = false
    void (async () => {
      const entries = await Promise.all(
        items.map(async (i) => [i.id, await QRCode.toDataURL(itemLink(i.id), { margin: 1, width: 160 })] as const),
      )
      if (!cancelled) setCodes(Object.fromEntries(entries))
    })()
    return () => {
      cancelled = true
    }
  }, [items])

  return (
    <Modal title="QR labels" onClose={onClose} wide>
      <p className="no-print mb-3 text-sm text-slate-600">
        Print these, stick them on your gear, and scan with your phone camera to open that item and check it in or out.
      </p>
      <div className="print-area grid grid-cols-2 gap-3 sm:grid-cols-3">
        {items.map((i) => (
          <div key={i.id} className="flex items-center gap-2 rounded border border-slate-300 p-2 [break-inside:avoid]">
            {codes[i.id] ? <img src={codes[i.id]} alt={`QR for ${i.name}`} className="h-20 w-20" /> : <div className="h-20 w-20" />}
            <div className="min-w-0 text-xs">
              <p className="font-bold">{i.tag}</p>
              <p className="truncate">{i.name}</p>
            </div>
          </div>
        ))}
      </div>
      <div className="no-print mt-4 flex justify-end gap-2">
        <Button onClick={onClose}>Close</Button>
        <Button variant="primary" onClick={() => window.print()}>Print</Button>
      </div>
    </Modal>
  )
}
