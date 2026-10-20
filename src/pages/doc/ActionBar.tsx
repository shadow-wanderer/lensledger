import { deleteDraft, setDocStatus, voidDoc } from '../../db/accounting'
import { canConvert, convertDoc } from '../../db/convert'
import { useToast } from '../../toast'
import { balanceDue, DOC_LABEL, isLocked } from '../../lib/docs'
import { fmtMoney } from '../../lib/money'
import { buildDocPdf, pdfFilename } from '../../lib/pdf'
import { Button, confirmAction } from '../../ui'
import { go } from '../../router'
import type { Client, Company, Doc } from '../../types'

export function ActionBar({
  doc,
  company,
  client,
  onPay,
  onSign,
}: {
  doc: Doc
  company: Company
  client?: Client
  onPay: () => void
  onSign: () => void
}) {
  const { run, toast } = useToast()
  const open = doc.status !== 'void' && doc.status !== 'declined'
  const due = balanceDue(doc)

  const convert = async (to: 'contract' | 'invoice', depositOnly = false) => {
    const next = await run(() => convertDoc(doc.id, to, { depositOnly }), `${DOC_LABEL[to]} created`)
    if (next) go(`/docs/${next.id}${to === 'contract' ? '/edit' : ''}`)
  }
  const mark = (s: Doc['status'], msg: string) =>
    run(async () => {
      await setDocStatus(doc.id, s)
      return true
    }, msg)

  return (
    <div className="no-print mb-4 flex flex-wrap gap-2">
      {doc.type === 'invoice' && open && due > 0 && (
        <Button variant="primary" onClick={onPay}>Record payment · {fmtMoney(due)} due</Button>
      )}
      {doc.type === 'contract' && doc.status !== 'signed' && open && (
        <Button variant="primary" onClick={onSign}>Sign contract</Button>
      )}
      {open && canConvert(doc.type, 'contract') && (
        <Button variant={doc.type === 'quote' ? 'primary' : 'secondary'} onClick={() => void convert('contract')}>Convert to contract</Button>
      )}
      {open && canConvert(doc.type, 'invoice') && <Button onClick={() => void convert('invoice')}>Convert to invoice</Button>}
      {open && canConvert(doc.type, 'invoice') && doc.depositPercent > 0 && (
        <Button onClick={() => void convert('invoice', true)}>Invoice retainer only ({doc.depositPercent}%)</Button>
      )}
      {doc.status === 'draft' && doc.type !== 'receipt' && <Button onClick={() => void mark('sent', 'Marked as sent')}>Mark as sent</Button>}
      {doc.type === 'quote' && (doc.status === 'sent' || doc.status === 'draft') && (
        <Button onClick={() => void mark('declined', 'Marked declined')}>Client declined</Button>
      )}
      {!isLocked(doc) && <Button onClick={() => go(`/docs/${doc.id}/edit`)}>Edit</Button>}
      <Button onClick={() => buildDocPdf(doc, company, client).save(pdfFilename(doc, client))}>Download PDF</Button>
      <Button onClick={() => window.print()}>Print</Button>
      {doc.status === 'draft' && (
        <Button
          variant="ghost"
          onClick={async () => {
            if (!confirmAction('Delete this draft?')) return
            const ok = await run(async () => {
              await deleteDraft(doc.id)
              return true
            })
            if (ok) go('/docs')
          }}
        >
          Delete draft
        </Button>
      )}
      {doc.status !== 'void' && doc.status !== 'draft' && doc.type !== 'receipt' && !(doc.type === 'invoice' && doc.paidCents > 0) && (
        <Button
          variant="ghost"
          onClick={async () => {
            if (!confirmAction(`Void ${doc.number}? It stays on record but no longer counts.`)) return
            await run(async () => {
              await voidDoc(doc.id)
              toast('Voided')
              return true
            })
          }}
        >
          Void
        </Button>
      )}
    </div>
  )
}
