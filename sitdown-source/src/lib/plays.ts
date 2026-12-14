import { Team, first, fmt, inDays, money, pct } from './types'
import { agentPickup, PICKUP_TARGET, PLAN_ADDS } from './score'

export type Play = {
  id: string
  name: string
  icon: string
  tone: [string, string]
  trigger: string
  goal: string
  why: string
  steps: string[]
  metric: string
  followUp: number // days until the CSM checks the result
  sample: { runs: number; result: string }
  email: (t: Team, csm: string) => { to: string; subject: string; body: string }
}

const lc = (x: string) => x.charAt(0).toLowerCase() + x.slice(1)
const sign = (csm: string) => `\n\n${first(csm)}\nStrategic Client Success`
const topAgent = (t: Team) => [...t.agents].filter(a => a.transfers >= 4).sort((a, b) => agentPickup(b) - agentPickup(a) || b.sitdowns - a.sitdowns)[0]

export const PLAYS: Play[] = [
  {
    id: 'pickup_sprint', name: 'Pickup sprint', icon: 'phone', tone: ['var(--accent-bg)', 'var(--accent)'],
    trigger: 'Agents answer fewer than 65% of AI live transfers',
    goal: 'Get the team answering the handoffs the AI already earned',
    why: 'Agents copy the teammate next to them faster than any training deck. The benchmark is someone on their own team.',
    steps: ['Open the Agents tab and find the agents marked "One habit away" and "Getting started"', 'Ask the team leader to pair each one with the team\'s best picker for one week', 'Book them into the next Master Lead Follow-Up with AI² session', 'Agree a pickup window on the team calendar, with transfer alerts on', 'Check pickup again in 7 days and share the before and after with the leader'],
    metric: 'Team pickup rate 14 days later', followUp: 7, sample: { runs: 26, result: 'Median pickup 58% to 77% in two weeks' },
    email: (t, csm) => {
      const top = topAgent(t)
      const reach = t.reach.sitdowns
      return {
        to: t.leader.name, subject: `${reach ? reach + ' more sit-downs a month for ' : 'A quick idea for '}${t.name}`,
        body: `Hi ${first(t.leader.name)},\n\nYour team had ${t.funnel.transfers} live transfers from the AI in the last 30 days, and ${t.funnel.answered} were answered. ${top ? `${top.name} picked up ${pct(agentPickup(top))} of the transfers sent their way and turned them into ${top.sitdowns} sit-downs, so the playbook already exists on your team.` : ''}\n\nIf the team gets to ${pct(PICKUP_TARGET)} pickup, the same lead flow should give you about ${reach} more sit-downs a month.\n\nAn easy way to get there: pair your newer agents with ${top ? first(top.name) : 'your best picker'} for one week and agree a pickup window. I put the agent-by-agent numbers together so you can see who to pair with whom. Want me to walk you through it on Thursday?${sign(csm)}`
      }
    }
  },
  {
    id: 'bench_activation', name: 'Bench activation', icon: 'users', tone: ['var(--blue-bg)', 'var(--blue)'],
    trigger: 'Fewer than 60% of agents held a sit-down this month',
    goal: 'Every agent on the team turns at least one AI conversation into a meeting',
    why: 'A first win is the strongest habit former. One meeting from the system makes an agent trust the next ten.',
    steps: ['List the agents with no sit-down this month', 'Enroll the newest ones in Agent Quick Start', 'Run a 20 minute group session on working AI-nurtured leads, or bring them to Coaches Office Hours', 'Give each agent five warm leads to start with', 'Check in 14 days: did each agent hold at least one sit-down?'],
    metric: 'Share of agents with a sit-down', followUp: 14, sample: { runs: 17, result: 'Coverage 52% to 81% in a month' },
    email: (t, csm) => ({
      to: t.leader.name, subject: `A first meeting for every agent on ${t.name}`,
      body: `Hi ${first(t.leader.name)},\n\n${t.active} of your ${t.agent_count} agents held a sit-down from the system this month, which is a strong core. The other ${t.agent_count - t.active} haven't had their first one yet.\n\nI'd like to run a 20 minute session with them on working the leads the AI has already warmed up, and hand each of them five to start with. One first meeting usually changes how an agent sees the whole system.\n\nDoes Tuesday or Wednesday morning suit your team?${sign(csm)}`
    })
  },
  {
    id: 'leader_sitdown', name: 'Leader sit-down', icon: 'coffee', tone: ['var(--amber-bg)', 'var(--amber)'],
    trigger: 'No conversation with the team leader in 21 days',
    goal: 'The team leader hears the numbers from you before renewal season',
    why: 'Leaders renew relationships, not dashboards. A short call with their own numbers keeps you in the room.',
    steps: ['Pull the last 30 days: sit-downs, closings, best agent', 'Send a short note with one number they will care about', 'Book 20 minutes on their calendar', 'Log the call with a next step and a date'],
    metric: 'Days since last leader conversation', followUp: 5, sample: { runs: 41, result: '37 calls booked within a week' },
    email: (t, csm) => ({
      to: t.leader.name, subject: `${t.funnel.sitdowns} sit-downs in 30 days`,
      body: `Hi ${first(t.leader.name)},\n\nQuick one. Your team held ${t.funnel.sitdowns} sit-downs from the system in the last 30 days and closed ${t.funnel.closings}. I have a couple of ideas to lift that before the new year, mostly around who on the team picks up the live transfers.\n\nCould I grab 20 minutes with you next week? Any time that works for you is fine with me.${sign(csm)}`
    })
  },
  {
    id: 'value_review', name: 'Value review', icon: 'doc', tone: ['var(--green-bg)', 'var(--green)'],
    trigger: 'Renewal is inside 60 days',
    goal: 'The team leader sees what the year produced before the renewal date',
    why: 'People remember the peak and the end. The review closes on the team\'s best moment, not a table.',
    steps: ['Open the Value review tab and check the numbers', 'Add the best moment of the quarter in one line', 'Send the one-pager and book a 30 minute review', 'Confirm the renewal date with the leader on the call'],
    metric: 'Renewals confirmed before 30 days out', followUp: 10, sample: { runs: 33, result: '30 of 33 confirmed early' },
    email: (t, csm) => ({
      to: t.leader.name, subject: `Your year with the system, on one page`,
      body: `Hi ${first(t.leader.name)},\n\nYour renewal comes up on ${fmt(inDays(t.renewal_in), { month: 'long', day: 'numeric' })}, so I put your numbers on one page: the sit-downs your team held, the closings that came from them, and what I'd focus on next quarter.\n\nCould we go through it together for 30 minutes? I'd rather walk you through it than send a PDF and hope.${sign(csm)}`
    })
  },
  {
    id: 'close_loop', name: 'Close the loop', icon: 'check', tone: ['var(--accent-bg)', 'var(--accent)'],
    trigger: 'A promise the CSM made is past its date',
    goal: 'Every promise made to a team is kept or re-dated before they notice',
    why: 'A kept promise earns more trust than a new idea. An open one quietly costs it.',
    steps: ['Do the thing, or say honestly when it will be done', 'Send it with one line on what changed', 'Set the next step and date before closing the promise'],
    metric: 'Promises closed on time', followUp: 3, sample: { runs: 58, result: '94% closed within 48 hours' },
    email: (t, csm) => {
      const c = t.commitments.find(c => !c.done && c.due < 0)
      return {
        to: t.leader.name, subject: c ? `As promised: ${lc(c.text.replace(/ with \S+$/, ''))}` : `As promised`,
        body: `Hi ${first(t.leader.name)},\n\nI owed you this${c ? ` (${lc(c.text.replace(/ with \S+$/, ''))})` : ''}, and it's later than I said. Sorry about that. It's attached.\n\nThe short version: [one line on what it shows]. Happy to walk through it whenever suits you.${sign(csm)}`
      }
    }
  },
  {
    id: 'grow_budget', name: 'Grow the budget', icon: 'trend', tone: ['var(--blue-bg)', 'var(--blue)'],
    trigger: 'A Thriving team answers most transfers and beats its usual month, on a plan below Complete',
    goal: 'Grow the teams that are already converting, with numbers the leader can check',
    why: 'Leaders spend more when they can see what the last dollar bought. Lead with their cost per sit-down, not a price list.',
    steps: ['Work out the team\'s cost per sit-down this month (ad budget divided by sit-downs)', 'Propose a 60 day test: $1,500 more a month in ads, or the next plan up (Growing Team adds AI Voice, Complete adds Radar)', 'Agree the scorecard up front: sit-downs per agent and cost per sit-down', 'Review at day 30 and day 60, then keep, scale or roll back'],
    metric: 'Expansion on Thriving teams', followUp: 30, sample: { runs: 14, result: '9 budget increases kept after 60 days' },
    email: (t, csm) => ({
      to: t.leader.name, subject: `What another $1,500 could do for ${t.name}`,
      body: `Hi ${first(t.leader.name)},\n\nYour team is in great shape: ${t.spa.toFixed(1)} sit-downs per agent this month against a usual ${t.baseline.toFixed(1)}${t.funnel.transfers ? `, and your agents answered ${pct(t.pickup)} of live transfers` : ''}.\n\nAt your current budget, each sit-down costs about ${money(t.grow.costPerSit)} in ads. If that holds, another $1,500 a month should add roughly ${t.grow.sitdowns} sit-downs.${t.grow.nextPlan ? ` The other route is the ${t.grow.nextPlan} plan, which adds ${PLAN_ADDS[t.grow.nextPlan]}.` : ''}\n\nI'd suggest a 60 day test with a clear scorecard, so you can see exactly what the extra spend bought before keeping it. Want me to put the numbers on one page?${sign(csm)}`
    })
  },
  {
    id: 'celebrate_ask', name: 'Celebrate and ask', icon: 'star', tone: ['var(--green-bg)', 'var(--green)'],
    trigger: 'The team had its best month on record',
    goal: 'Turn a great month into a story, a referral or a renewal',
    why: 'The best moment to ask is right after a win, when the value is obvious to everyone.',
    steps: ['Send the team leader the record with the numbers', 'Offer a one-page note they can read out at their team meeting', 'Ask for a two-line quote or an intro to another team leader', 'Share the win with your own team'],
    metric: 'Referrals and stories from record months', followUp: 14, sample: { runs: 12, result: '7 quotes and 4 referrals' },
    email: (t, csm) => ({
      to: t.leader.name, subject: `${t.name} just had its best month`,
      body: `Hi ${first(t.leader.name)},\n\n${t.funnel.sitdowns} sit-downs in 30 days, ${t.spa.toFixed(1)} per agent. That's your best month since we started working together, and ${t.active} of your ${t.agent_count} agents held at least one.\n\nI wrote a short note you can read out at your next team meeting if it's useful. And if you know another team leader who'd want results like this, I'd love an intro.\n\nCongratulations to the whole team.${sign(csm)}`
    })
  },
]

export const playById = (id: string) => PLAYS.find(p => p.id === id) || PLAYS[0]
export const value = (t: Team) => {
  // Last quarter from history (sit-downs per agent per month) and this month's close rate
  const q = t.history.slice(-3).reduce((a, b) => a + b, 0) * t.agent_count
  const closeRate = t.funnel.sitdowns ? t.funnel.closings / t.funnel.sitdowns : 0.15
  const closings = Math.round(q * closeRate)
  return { sitdowns: Math.round(q), closings, gci: closings * t.avg_commission, gciLabel: money(closings * t.avg_commission) }
}
