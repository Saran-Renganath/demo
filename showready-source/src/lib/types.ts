import raw from '../data/portfolio.json'

export type Person = { name: string; role: string; email?: string }
export type Crew = { name: string; role: string; path: string; done: number; total: number; last_active: number | null }
export type Milestone = { t: number; id: string; name: string; kind: 'customer' | 'csm' | 'event'; status: 'done' | 'late' | 'due' | 'upcoming' }
export type Signal = { type: string; severity: 'high' | 'medium'; title: string; detail: string; play: string }
export type HealthLabel = 'Healthy' | 'Watch' | 'At risk'

export type Account = {
  id: string; name: string; segment: string; color: string; city: string
  show: string; opening_in: number; performances: number; seats: number
  lead: Person; understudy: Person | null; finance: Person; crew: Crew[]
  last_login: number; renewal_in: number; tickets_ly: number; raised_ly: number
  break_days: number; email_bounced: boolean; school_year_end_in: number | null; seasons: number
  history: [string, string, number, number][]
  notes: [string, string, string][]
  health: number; health_label: HealthLabel; readiness: number; expected: number; crew_pct: number
  milestones: Milestone[]; signals: Signal[]
}

export type Portfolio = {
  csm: { name: string; initials: string; team: string }
  kpis: Record<string, number>
  accounts: Account[]
}

export const PORTFOLIO = raw as unknown as Portfolio

const DAY = 864e5
export const TODAY = (() => { const d = new Date(); d.setHours(0, 0, 0, 0); return d })()
export const inDays = (n: number) => new Date(+TODAY + n * DAY)
export const fmt = (d: Date, o: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' }) => d.toLocaleDateString('en-US', o)
export const initials = (n: string) => n.split(' ').filter(Boolean).slice(0, 2).map(s => s[0]).join('').toUpperCase()
export const money = (n: number) => '$' + n.toLocaleString('en-US')
export const healthTone = (l: HealthLabel) => (l === 'Healthy' ? 'b-green' : l === 'Watch' ? 'b-amber' : 'b-red')
