import { newId } from '../lib/hash'
import { SHOOT_TYPES } from '../data/florida'
import type { Job, ShootType } from '../types'

export function blankJob(companyId: string, init: Partial<Job> = {}): Job {
  return {
    id: newId(),
    companyId,
    title: '',
    type: 'portrait',
    status: 'inquiry',
    date: '',
    startTime: '',
    endTime: '',
    location: '',
    zip: '',
    notes: '',
    shotList: [],
    memberIds: [],
    gearIds: [],
    createdAt: new Date().toISOString(),
    ...init,
  }
}

export const typeLabel = (t: ShootType) => SHOOT_TYPES[t]?.label ?? t

/** Starter shot lists so a new job is never a blank page. */
export const SHOT_LIST_STARTERS: Partial<Record<ShootType, string[]>> = {
  wedding: ['Getting ready', 'First look', 'Ceremony', 'Family formals', 'Wedding party', 'Couple portraits', 'Reception details', 'Cake cutting', 'First dance', 'Send-off'],
  engagement: ['Close-up portraits', 'Walking shots', 'Ring detail', 'Location landmark'],
  portrait: ['Individual portraits', 'Group shot', 'Candid / lifestyle', 'Detail shots'],
  headshot: ['Standard headshot', 'Relaxed / smiling', 'Full body', 'Outfit change'],
  real_estate: ['Front exterior', 'Living room', 'Kitchen', 'Primary bedroom', 'Bathrooms', 'Backyard / pool', 'Twilight exterior'],
  corporate_event: ['Venue and signage', 'Speakers', 'Audience reactions', 'Networking', 'Group photo', 'Sponsor logos'],
  event: ['Venue and decor', 'Guests arriving', 'Key moments', 'Group photos', 'Candids'],
  commercial: ['Hero shots', 'Detail shots', 'In-use / lifestyle', 'Flat lays', 'Alternate crops'],
  food: ['Hero dishes', 'Overheads', 'Drinks', 'Interior / ambiance', 'Staff / chef'],
}
