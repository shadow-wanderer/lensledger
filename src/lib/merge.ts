/**
 * Replace {{field.name}} placeholders. Unknown fields are left in place and
 * reported in `missing` so the UI can warn before a contract is sent.
 */
export function mergeFields(
  template: string,
  values: Record<string, string>,
): { text: string; missing: string[] } {
  const missing = new Set<string>()
  const text = template.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (whole, key: string) => {
    const v = values[key]
    if (v === undefined || v === '') {
      missing.add(key)
      return v === '' ? '________' : whole
    }
    return v
  })
  return { text, missing: [...missing] }
}

export const MERGE_FIELDS = [
  'company.name',
  'company.address',
  'company.email',
  'company.phone',
  'client.name',
  'client.email',
  'client.phone',
  'client.address',
  'job.title',
  'job.type',
  'job.date',
  'job.time',
  'job.location',
  'total',
  'deposit',
  'balance',
  'today',
]
