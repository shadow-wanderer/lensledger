import { docTotals, DOC_LABEL } from '../../lib/docs'
import { fmtDate } from '../../lib/dates'
import { fmtMoney } from '../../lib/money'
import { TotalsBox } from './TotalsBox'
import type { Client, Company, Doc } from '../../types'

/** On-screen, printable rendering of a document. */
export function DocPaper({ doc, company, client }: { doc: Doc; company: Company; client?: Client }) {
  const totals = docTotals(doc)
  return (
    <div className="print-area rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          {company.logo && <img src={company.logo} alt="" className="h-14 w-14 object-contain" />}
          <div className="text-sm text-slate-600">
            <p className="text-lg font-bold text-slate-900">{company.name}</p>
            {company.address && <p>{company.address}</p>}
            <p>{[company.city, company.state, company.zip].filter(Boolean).join(' ')}</p>
            <p>{[company.email, company.phone].filter(Boolean).join(' · ')}</p>
            {company.taxId && <p>Tax ID: {company.taxId}</p>}
          </div>
        </div>
        <div className="text-right text-sm text-slate-600">
          <p className="text-2xl font-bold tracking-wide text-slate-900">{DOC_LABEL[doc.type].toUpperCase()}</p>
          <p>No. {doc.number}</p>
          <p>Date: {fmtDate(doc.issueDate)}</p>
          {(doc.type === 'quote' || doc.type === 'invoice') && <p>{doc.type === 'quote' ? 'Valid until' : 'Due'}: {fmtDate(doc.dueDate)}</p>}
        </div>
      </div>

      <div className="mt-6 text-sm">
        <p className="text-xs font-semibold uppercase text-slate-500">Bill to</p>
        <p className="font-semibold">{client?.name ?? 'Client'}</p>
        {client && (
          <div className="text-slate-600">
            {client.organization && <p>{client.organization}</p>}
            {client.address && <p>{client.address}</p>}
            <p>{[client.city, client.state, client.zip].filter(Boolean).join(' ')}</p>
            {client.email && <p>{client.email}</p>}
          </div>
        )}
      </div>

      {doc.type === 'contract' && doc.body && (
        <pre className="mt-6 whitespace-pre-wrap rounded-lg bg-slate-50 p-4 font-sans text-sm leading-relaxed text-slate-800">{doc.body}</pre>
      )}

      <div className="mt-6 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-100 text-left text-xs text-slate-600">
              <th className="px-2 py-1.5">Description</th>
              <th className="px-2 py-1.5 text-right">Qty</th>
              <th className="px-2 py-1.5 text-right">Price</th>
              <th className="px-2 py-1.5 text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {doc.lines.map((l, i) => (
              <tr key={l.id} className="border-b border-slate-100">
                <td className="px-2 py-2">{l.description || '—'}{!l.taxable && <span className="ml-1 text-xs text-slate-400">(non-taxable)</span>}</td>
                <td className="px-2 py-2 text-right tabular-nums">{l.qty}</td>
                <td className="px-2 py-2 text-right tabular-nums">{fmtMoney(l.unitCents)}</td>
                <td className="px-2 py-2 text-right tabular-nums">{fmtMoney(totals.lineTotals[i])}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4">
        <TotalsBox
          lines={doc.lines}
          taxRate={doc.taxRate}
          discountCents={doc.discountCents}
          depositPercent={doc.type === 'quote' || doc.type === 'contract' ? doc.depositPercent : undefined}
          paidCents={doc.type === 'invoice' ? doc.paidCents : 0}
        />
      </div>

      {doc.notes && <p className="mt-6 whitespace-pre-wrap text-sm text-slate-700"><b>Notes: </b>{doc.notes}</p>}
      {doc.terms && doc.type !== 'receipt' && <p className="mt-3 whitespace-pre-wrap text-sm text-slate-700"><b>Terms: </b>{doc.terms}</p>}
      {doc.signature && (
        <div className="mt-6">
          <img src={doc.signature} alt="Signature" className="h-16" />
          <p className="text-xs text-slate-500">Signed by {doc.signerName} on {doc.signedAt && fmtDate(doc.signedAt.slice(0, 10))}</p>
        </div>
      )}
      {company.invoiceFooter && doc.type !== 'contract' && <p className="mt-8 text-center text-xs italic text-slate-500">{company.invoiceFooter}</p>}
    </div>
  )
}
