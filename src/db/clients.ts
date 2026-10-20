import { newId } from '../lib/hash'
import type { Client } from '../types'

export function blankClient(companyId: string): Client {
  return {
    id: newId(),
    companyId,
    name: '',
    organization: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    state: 'FL',
    zip: '',
    status: 'lead',
    source: '',
    notes: '',
    createdAt: new Date().toISOString(),
  }
}
