import { jsPDF } from 'jspdf'
import { docTotals, DOC_LABEL } from './docs'
import { fmtMoney } from './money'
import { fmtDate } from './dates'
import type { Client, Company, Doc } from '../types'

const M = 48 // page margin in points

/** Builds a PDF for any document type and returns it for saving. */
export function buildDocPdf(doc: Doc, company: Company, client?: Client): jsPDF {
  const pdf = new jsPDF({ unit: 'pt', format: 'letter' })
  const W = pdf.internal.pageSize.getWidth()
  const H = pdf.internal.pageSize.getHeight()
  let y = M

  const ensure = (needed: number) => {
    if (y + needed > H - M) {
      pdf.addPage()
      y = M
    }
  }
  const text = (s: string, x: number, size = 10, style: 'normal' | 'bold' = 'normal', align: 'left' | 'right' = 'left') => {
    pdf.setFont('helvetica', style)
    pdf.setFontSize(size)
    pdf.text(s, x, y, { align })
  }
  const wrap = (s: string, width: number, size = 10, style: 'normal' | 'bold' = 'normal') => {
    pdf.setFont('helvetica', style)
    pdf.setFontSize(size)
    for (const line of pdf.splitTextToSize(s, width) as string[]) {
      ensure(size * 1.4)
      pdf.text(line, M, y)
      y += size * 1.4
    }
  }

  // Header: logo + company on the left, document title on the right.
  let leftX = M
  if (company.logo) {
    try {
      pdf.addImage(company.logo, 'JPEG', M, y - 6, 52, 52)
      leftX = M + 64
    } catch {
      /* a bad logo should never block the document */
    }
  }
  const top = y
  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(16)
  pdf.text(company.name, leftX, y + 8)
  pdf.setFont('helvetica', 'normal')
  pdf.setFontSize(9)
  let ly = y + 22
  for (const line of [company.address, [company.city, company.state, company.zip].filter(Boolean).join(' '), company.email, company.phone, company.taxId && `Tax ID: ${company.taxId}`]) {
    if (line) {
      pdf.text(String(line), leftX, ly)
      ly += 11
    }
  }
  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(22)
  pdf.text(DOC_LABEL[doc.type].toUpperCase(), W - M, top + 10, { align: 'right' })
  pdf.setFontSize(10)
  pdf.setFont('helvetica', 'normal')
  pdf.text(`No. ${doc.number}`, W - M, top + 26, { align: 'right' })
  pdf.text(`Date: ${fmtDate(doc.issueDate)}`, W - M, top + 39, { align: 'right' })
  if (doc.type === 'quote' || doc.type === 'invoice') {
    pdf.text(`${doc.type === 'quote' ? 'Valid until' : 'Due'}: ${fmtDate(doc.dueDate)}`, W - M, top + 52, { align: 'right' })
  }
  y = Math.max(ly, top + 64) + 14

  // Bill to
  text('BILL TO', M, 8, 'bold')
  y += 12
  text(client?.name ?? 'Client', M, 11, 'bold')
  y += 13
  for (const line of [client?.organization, client?.address, [client?.city, client?.state, client?.zip].filter(Boolean).join(' '), client?.email]) {
    if (line) {
      text(String(line), M, 9)
      y += 11
    }
  }
  y += 14

  if (doc.type === 'contract' && doc.body) {
    wrap(doc.body, W - M * 2, 10)
    y += 10
  }

  // Line items
  const colQty = W - M - 200
  const colPrice = W - M - 110
  const colAmt = W - M
  ensure(30)
  pdf.setFillColor(241, 245, 249)
  pdf.rect(M, y - 11, W - M * 2, 18, 'F')
  text('Description', M + 6, 9, 'bold')
  text('Qty', colQty, 9, 'bold', 'right')
  text('Price', colPrice, 9, 'bold', 'right')
  text('Amount', colAmt - 6, 9, 'bold', 'right')
  y += 18
  const totals = docTotals(doc)
  doc.lines.forEach((l, i) => {
    const descLines = pdf.splitTextToSize((l.description || '—') + (l.taxable ? '' : ' (non-taxable)'), colQty - M - 40) as string[]
    ensure(descLines.length * 12 + 6)
    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(10)
    pdf.text(descLines, M + 6, y)
    text(String(l.qty), colQty, 10, 'normal', 'right')
    text(fmtMoney(l.unitCents), colPrice, 10, 'normal', 'right')
    text(fmtMoney(totals.lineTotals[i]), colAmt - 6, 10, 'normal', 'right')
    y += descLines.length * 12 + 4
  })
  pdf.setDrawColor(203, 213, 225)
  pdf.line(M, y, W - M, y)
  y += 16

  // Totals
  const row = (label: string, value: string, bold = false) => {
    ensure(16)
    text(label, W - M - 150, 10, bold ? 'bold' : 'normal')
    text(value, colAmt - 6, 10, bold ? 'bold' : 'normal', 'right')
    y += 15
  }
  row('Subtotal', fmtMoney(totals.subtotal))
  if (totals.discount) row('Discount', `-${fmtMoney(totals.discount)}`)
  if (doc.taxRate) row(`Tax (${doc.taxRate}%)`, fmtMoney(totals.tax))
  row('Total', fmtMoney(totals.total), true)
  if (doc.type === 'invoice' && doc.paidCents > 0) {
    row('Paid', `-${fmtMoney(doc.paidCents)}`)
    row('Balance due', fmtMoney(Math.max(0, totals.total - doc.paidCents)), true)
  }
  if ((doc.type === 'quote' || doc.type === 'contract') && doc.depositPercent > 0) {
    row(`Retainer due on acceptance (${doc.depositPercent}%)`, fmtMoney(Math.round((totals.total * doc.depositPercent) / 100)))
  }
  y += 8

  if (doc.notes) {
    wrap('Notes', W - M * 2, 9, 'bold')
    wrap(doc.notes, W - M * 2, 9)
    y += 6
  }
  if (doc.terms && doc.type !== 'receipt') {
    wrap('Terms', W - M * 2, 9, 'bold')
    wrap(doc.terms, W - M * 2, 9)
    y += 6
  }
  if (doc.signature) {
    ensure(110)
    y += 8
    try {
      pdf.addImage(doc.signature, 'PNG', M, y, 160, 60)
    } catch {
      /* ignore broken signature image */
    }
    y += 72
    text(`Signed by ${doc.signerName ?? ''} on ${doc.signedAt ? fmtDate(doc.signedAt.slice(0, 10)) : ''}`, M, 9)
    y += 14
  }
  if (company.invoiceFooter && doc.type !== 'contract') {
    pdf.setFont('helvetica', 'italic')
    pdf.setFontSize(9)
    pdf.setTextColor(100, 116, 139)
    pdf.text(company.invoiceFooter, W / 2, H - 28, { align: 'center' })
    pdf.setTextColor(0, 0, 0)
  }
  return pdf
}

export function pdfFilename(doc: Doc, client?: Client): string {
  const who = (client?.name ?? '').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '')
  return `${DOC_LABEL[doc.type]}-${doc.number}${who ? `-${who}` : ''}.pdf`
}
