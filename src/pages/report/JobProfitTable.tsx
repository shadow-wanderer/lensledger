import { fmtMoney } from '../../lib/money'
import { fmtDate } from '../../lib/dates'
import type { JobProfit } from '../../lib/reports'
import { Card } from '../../ui'
import { Link } from '../../router'

export function JobProfitTable({ rows }: { rows: JobProfit[] }) {
  return (
    <Card className="mt-4 p-4">
      <h2 className="mb-2 font-semibold text-slate-900">Profit by job</h2>
      {rows.length === 0 ? (
        <p className="text-sm text-slate-500">Record payments and tag expenses to a job to see profit per job.</p>
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-slate-500">
              <th className="py-1">Job</th>
              <th className="text-right">Collected</th>
              <th className="text-right">Spent</th>
              <th className="text-right">Profit</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((j) => (
              <tr key={j.jobId} className="border-t border-slate-100">
                <td className="py-1.5">
                  <Link className="text-indigo-700 hover:underline" to={`/jobs/${j.jobId}`}>{j.title}</Link>
                  <span className="ml-2 text-xs text-slate-400">{j.date && fmtDate(j.date)}</span>
                </td>
                <td className="text-right tabular-nums">{fmtMoney(j.collected)}</td>
                <td className="text-right tabular-nums">{fmtMoney(j.spent)}</td>
                <td className={`text-right font-medium tabular-nums ${j.profit < 0 ? 'text-rose-600' : ''}`}>{fmtMoney(j.profit)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Card>
  )
}
