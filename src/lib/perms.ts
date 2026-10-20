import type { Role } from '../types'

export type Permission = 'finance' | 'team' | 'settings' | 'clients' | 'editJobs' | 'editInventory'

const MATRIX: Record<Permission, Role[]> = {
  finance: ['owner', 'admin', 'manager', 'bookkeeper'],
  team: ['owner', 'admin'],
  settings: ['owner', 'admin'],
  clients: ['owner', 'admin', 'manager', 'bookkeeper', 'photographer'],
  editJobs: ['owner', 'admin', 'manager'],
  editInventory: ['owner', 'admin', 'manager'],
}

/**
 * Role checks are a convenience to keep the screen simple for each person.
 * This is a local-only app, so they are not a security boundary.
 */
export function can(role: Role | undefined, permission: Permission): boolean {
  return !!role && MATRIX[permission].includes(role)
}

/** Photographers and assistants only see jobs they are assigned to. */
export function seesOnlyOwnJobs(role: Role | undefined): boolean {
  return role === 'photographer' || role === 'assistant'
}
