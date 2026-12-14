import raw from "../../data/teams.json" with { type: "json" }

export type Agent = { id: string; name: string; tenure: number; transfers: number; answered: number; appts: number; sitdowns: number; closings: number }
export type Commitment = { id: string; text: string; due: number; done: boolean }
export type Funnel = { conversations: number; transfers: number; answered: number; appts: number; sitdowns: number; closings: number }

/** A team as stored: what the CSM (or the sample book) knows about it. */
export type TeamInput = {
  id: string; name: string; color: string; market: string
  leader: { name: string; role: string }
  second_contact: string | null
  agent_count: number; arr: number; renewal_in: number; leader_touch: number; avg_commission: number
  plan?: 'Solo' | 'Growing Team' | 'Complete'
  ad_spend?: number
  history: number[]
  funnel: Funnel
  agents: Agent[]
  active_agents?: number
  commitments: Commitment[]
  best_moment: string | null
  own?: boolean
}

export type Label = 'Thriving' | 'Steady' | 'Needs you'
export type SignalType = 'promise_overdue' | 'pickup_low' | 'leader_quiet' | 'renewal_window' | 'coverage_low' | 'record_month' | 'ready_to_grow'
export type Signal = { type: SignalType; severity: 'high' | 'medium' | 'positive'; title: string; detail: string; play: string }
export type Parts = { momentum: number; pickup: number; coverage: number; leader: number; promises: number }

/** A team after scoring. */
export type Team = TeamInput & {
  health: number; label: Label; parts: Parts
  spa: number; baseline: number; pickup: number; coverage: number; active: number; overdue: number
  signals: Signal[]; play: string | null
  reach: { sitdowns: number; closings: number; gci: number }
  grow: { sitdowns: number; costPerSit: number; nextPlan: string | null }
}

export const BOOK = raw as unknown as { csm: { name: string; title: string }; teams: TeamInput[] }

const DAY = 864e5
export const TODAY = (() => { const d = new Date(); d.setHours(0, 0, 0, 0); return d })()
export const inDays = (n: number) => new Date(+TODAY + n * DAY)
export const daysFrom = (iso: string) => Math.round((+new Date(iso) - +TODAY) / DAY)
export const fmt = (d: Date, o: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' }) => d.toLocaleDateString('en-US', o)
export const initials = (n: string) => n.replace(/&/g, '').split(' ').filter(Boolean).slice(0, 2).map(s => s[0]).join('').toUpperCase()
export const money = (n: number) => '$' + Math.round(n).toLocaleString('en-US')
export const kmoney = (n: number) => n >= 1000 ? '$' + (n / 1000).toFixed(n >= 100000 ? 0 : 1).replace(/\.0$/, '') + 'K' : money(n)
export const pct = (x: number) => Math.round(x * 100) + '%'
export const first = (n: string) => n.split(' ')[0]
export const labelTone = (l: Label) => (l === 'Thriving' ? 'b-green' : l === 'Steady' ? 'b-amber' : 'b-accent')
export const weekOf = () => {
  const d = new Date(TODAY); const day = (d.getDay() + 6) % 7; d.setDate(d.getDate() - day)
  return fmt(d, { month: 'long', day: 'numeric' })
}
