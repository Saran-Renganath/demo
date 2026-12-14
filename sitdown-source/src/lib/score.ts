import { Label, Signal, Team, TeamInput, pct } from './types'

/*
  Same rules as engine/score_book.py. scripts/parity.ts checks they agree.
  Every part of the score is something a CSM can actually move.
*/
export const PICKUP_TARGET = 0.8
export const GROW_STEP = 1500
/** What the next plan up adds, per ylopo.com/pricing */
export const PLAN_ADDS: Record<string, string> = { 'Growing Team': 'AI Voice with live transfers', 'Complete': 'Radar for buyer and seller leads' }
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x))

export function score(t: TeamInput): Team {
  const f = t.funnel
  const n = Math.max(1, t.agent_count)
  const spa = f.sitdowns / n
  const hist = t.history.slice(0, 5)
  const baseline = hist.length ? hist.reduce((a, b) => a + b, 0) / hist.length : 0
  const momentum = baseline > 0 ? clamp((spa / baseline - 0.6) / 0.6, 0, 1) * 35 : 0
  const pickup = f.transfers ? f.answered / f.transfers : 0
  const pickupPts = clamp((pickup - 0.5) / 0.4, 0, 1) * 25
  const active = t.agents.length ? t.agents.filter(a => a.sitdowns > 0).length : (t.active_agents || 0)
  const coverage = active / n
  const coveragePts = clamp((coverage - 0.4) / 0.6, 0, 1) * 20
  const leaderPts = t.leader_touch <= 14 ? 10 : t.leader_touch <= 28 ? 5 : 0
  const overdue = t.commitments.filter(c => !c.done && c.due < 0).length
  const promisePts = overdue === 0 ? 10 : overdue === 1 ? 5 : 0
  // Live transfers only exist from the Growing Team plan up. With none, score the other four parts out of 100.
  const health = f.transfers
    ? Math.round(momentum + pickupPts + coveragePts + leaderPts + promisePts)
    : Math.round((momentum + coveragePts + leaderPts + promisePts) * 100 / 75)
  const label: Label = health >= 75 ? 'Thriving' : health >= 55 ? 'Steady' : 'Needs you'

  const L = t.leader.name.split(' ')[0]
  const signals: Signal[] = []
  if (overdue) {
    const c = t.commitments.find(c => !c.done && c.due < 0)!
    signals.push({ type: 'promise_overdue', severity: 'high', play: 'close_loop', title: 'A promise is past its date',
      detail: `"${c.text}" was due ${-c.due} day${c.due === -1 ? '' : 's'} ago` })
  }
  if (f.transfers && pickup < 0.65) signals.push({ type: 'pickup_low', severity: 'high', play: 'pickup_sprint', title: 'Live transfers are going unanswered',
    detail: `Agents picked up ${pct(pickup)} of ${f.transfers} AI live transfers in the last 30 days` })
  if (t.leader_touch > 21) signals.push({ type: 'leader_quiet', severity: t.renewal_in <= 90 ? 'high' : 'medium', play: 'leader_sitdown', title: `${L} hasn't heard from you`,
    detail: `Last conversation with the team leader was ${t.leader_touch} days ago` })
  if (t.renewal_in <= 60) signals.push({ type: 'renewal_window', severity: health < 55 ? 'high' : 'medium', play: 'value_review', title: 'Renewal is inside 60 days',
    detail: `Renews in ${t.renewal_in} days, worth ${'$' + t.arr.toLocaleString('en-US')} a year` })
  if (coverage < 0.6) signals.push({ type: 'coverage_low', severity: 'medium', play: 'bench_activation', title: 'Part of the team is on the bench',
    detail: `${n - active} of ${n} agents had no sit-down this month` })
  if (hist.length && spa > 0 && spa >= Math.max(...hist) * 1.1) signals.push({ type: 'record_month', severity: 'positive', play: 'celebrate_ask', title: 'Best month on record',
    detail: `${spa.toFixed(1)} sit-downs per agent, up from a ${baseline.toFixed(1)} average` })

  if (health >= 75 && (!f.transfers || pickup >= 0.75) && baseline > 0 && spa >= baseline * 1.03 && t.plan !== 'Complete') signals.push({ type: 'ready_to_grow', severity: 'positive', play: 'grow_budget', title: 'Ready to grow',
    detail: `Thriving on the ${t.plan || 'current'} plan, with sit-downs per agent above the usual month` })

  let reachSit = 0, reachClose = 0, gci = 0
  if (pickup < PICKUP_TARGET && f.answered > 0) {
    const extraAnswered = f.transfers * PICKUP_TARGET - f.answered
    reachSit = Math.round(extraAnswered * f.sitdowns / f.answered)
    const closeRate = f.sitdowns ? f.closings / f.sitdowns : 0.15
    reachClose = reachSit * closeRate
    gci = Math.round(reachSit * closeRate * t.avg_commission / 100) * 100
  }

  return {
    ...t, health, label,
    parts: { momentum, pickup: pickupPts, coverage: coveragePts, leader: leaderPts, promises: promisePts },
    spa, baseline, pickup, coverage, active, overdue,
    signals, play: signals[0]?.play ?? null,
    reach: { sitdowns: reachSit, closings: reachClose, gci },
    grow: {
      sitdowns: f.sitdowns && t.ad_spend ? Math.round(GROW_STEP / (t.ad_spend / f.sitdowns)) : 0,
      costPerSit: f.sitdowns && t.ad_spend ? Math.round(t.ad_spend / f.sitdowns) : 0,
      nextPlan: t.plan === 'Solo' ? 'Growing Team' : t.plan === 'Growing Team' ? 'Complete' : null,
    },
  }
}

/** How much a team needs the CSM this week. Used to pick the three focus teams. */
export const urgency = (t: Team) =>
  (100 - t.health) + (t.renewal_in <= 60 ? 20 : 0) + 15 * t.overdue + (t.leader_touch > 21 ? 10 : 0)

export const focusThree = (teams: Team[]) =>
  teams.filter(t => t.label !== 'Thriving' || t.signals.some(s => s.severity === 'high'))
    .sort((a, b) => urgency(b) - urgency(a)).slice(0, 3)

export type Tier = 'Ready to scale' | 'One habit away' | 'Getting started'
export const agentPickup = (a: { transfers: number; answered: number }) => a.transfers ? a.answered / a.transfers : 0
export const tierOf = (a: { transfers: number; answered: number; sitdowns: number }): Tier =>
  agentPickup(a) >= 0.75 && a.sitdowns >= 2 ? 'Ready to scale' : a.sitdowns === 0 && agentPickup(a) < 0.45 ? 'Getting started' : 'One habit away'
