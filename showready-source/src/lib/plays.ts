import { Account, fmt, inDays, money } from './types'

export type Play = {
  id: string
  name: string
  icon: string
  tone: [string, string] // background, foreground
  trigger: string
  goal: string
  steps: string[]
  metric: string
  sample: { runs: number; result: string }
  email: (a: Account, csm: string) => { to: string; subject: string; body: string }
}

const TITLES = ['dr.', 'dr', 'mr.', 'ms.', 'mrs.', 'prof.']
export const first = (n: string) => /^open role/i.test(n) ? 'there' : (n.split(' ').find(w => !TITLES.includes(w.toLowerCase())) || n)
const sign = (csm: string) => `\n\n${first(csm)}\nCustomer Success, On The Stage`

export const PLAYS: Play[] = [
  {
    id: 'readiness_check', name: 'T-21 readiness check', icon: 'clock', tone: ['var(--accent-bg)', 'var(--accent-d)'],
    trigger: 'Show readiness is 10 or more points behind plan inside 30 days of opening',
    goal: 'Get the production back on plan before tickets go on sale',
    steps: ['Open the account countdown and spot the late milestone', 'Send the check-in with the two things blocking on-sale', 'Offer a 15 minute working session this week', 'Recheck readiness 3 days later'],
    metric: 'Accounts back on plan by T-14', sample: { runs: 38, result: '29 back on plan by T-14' },
    email: (a, csm) => {
      const open = a.milestones.filter(m => m.kind === 'customer' && (m.status === 'late' || m.status === 'due'))
      const items = (open.length ? open : a.milestones.filter(m => m.kind === 'customer' && m.status === 'upcoming').slice(0, 2))
        .slice(0, 3).map((m, i) => `${i + 1}. ${m.name}${m.id === 'seating' ? ' (I can build it for you from a photo of the floor plan)' : ''}`).join('\n')
      return {
        to: a.lead.email || a.lead.name, subject: `${a.show}: ${a.opening_in} days out, a quick check`,
        body: `Hi ${first(a.lead.name)},\n\n${a.show} opens ${fmt(inDays(a.opening_in), { weekday: 'long', month: 'long', day: 'numeric' })}. You are at ${a.readiness}% show ready, and the plan for this point is around ${a.expected}%. Nothing is broken, but these will make the next two weeks much easier:\n\n${items}\n\nWant to do them together in a 15 minute call this week? Pick any slot here: [booking link]${sign(csm)}`
      }
    }
  },
  {
    id: 'seating_concierge', name: 'Seating chart concierge', icon: 'seat', tone: ['var(--blue-bg)', 'var(--blue)'],
    trigger: 'Seating chart milestone is late',
    goal: 'Remove the most common setup blocker without a training call',
    steps: ['Ask for a photo or PDF of the floor plan', 'Build the chart with sections and accessible seats', 'Send it back for a one-click approval', 'Save the approved chart to the Prompt Book'],
    metric: 'Days from request to approved chart', sample: { runs: 21, result: 'Median 1.5 days to approval' },
    email: (a, csm) => ({
      to: a.lead.email || a.lead.name, subject: `I can build your seating chart for ${a.show}`,
      body: `Hi ${first(a.lead.name)},\n\nSeating charts are the fiddliest part of setup, so let me take it off your plate. Reply to this email with a phone photo of your floor plan (${a.seats} seats, right?) and tell me which rows are accessible seating.\n\nI will send back a finished chart you can approve in one click, usually within a school day.${sign(csm)}`
    })
  },
  {
    id: 'understudy_ask', name: 'Name an understudy', icon: 'users', tone: ['var(--red-bg)', 'var(--red)'],
    trigger: 'Only one person on the account knows how it runs',
    goal: 'Every account has a lead and a backup before renewal season',
    steps: ['Suggest two likely understudies from the crew list', 'Send the ask with the why (what happens if the lead is out)', 'Record the understudy in the Prompt Book', 'Assign them the short Director path'],
    metric: 'Share of accounts with an understudy', sample: { runs: 44, result: '31 understudies named' },
    email: (a, csm) => {
      const pick = a.crew.find(c => /stage manager|assistant|manager|treasurer/i.test(c.role))
      return {
        to: a.lead.email || a.lead.name, subject: `Quick ask: who is your backup on OTS?`,
        body: `Hi ${first(a.lead.name)},\n\nRight now you are the only person who knows how your OTS account runs. That is fine until you are sick on opening night or move on at the end of the year.\n\nCould you name one person as your understudy?${pick ? ` ${pick.name} (${pick.role.toLowerCase()}) looks like a good fit.` : ''} They get read access to the account notes and a 10 minute training path. Nothing changes for you.\n\nJust reply with their name and email.${sign(csm)}`
      }
    }
  },
  {
    id: 'champion_handover', name: 'Champion handover', icon: 'refresh', tone: ['var(--amber-bg)', 'var(--amber)'],
    trigger: 'Lead is leaving, school year is ending, or the lead email bounces',
    goal: 'The next person inherits a running account, not a blank one',
    steps: ['Confirm who is taking over (understudy, admin office or new hire)', 'Send the Prompt Book handover pack', 'Book a 20 minute welcome call with the new lead', 'Move the old lead to alumni, keep the history'],
    metric: 'Accounts that run a show within 90 days of a lead change', sample: { runs: 17, result: '14 ran their next show' },
    email: (a, csm) => ({
      to: a.understudy?.name || a.finance.name, subject: `Keeping ${a.name} running smoothly`,
      body: `Hi ${first(a.understudy?.name || a.finance.name)},\n\nI look after ${a.name} at On The Stage. ${/^open role/i.test(a.lead.name) ? `Your theatre director role has been open since June, and emails to ${a.lead.email} are bouncing` : a.email_bounced ? `Emails to ${first(a.lead.name)} have started bouncing` : `${first(a.lead.name)} may be moving on soon`}, and I want to make sure your next production does not start from zero.\n\nEverything is saved: your seating chart, ticket prices, fee settings, payout details and ${a.seasons} seasons of results. Could you tell me who will run the next show? I will send them a short handover pack and set up a 20 minute welcome call.${sign(csm)}`
    })
  },
  {
    id: 'reengage', name: 'Wake a quiet account', icon: 'bell', tone: ['var(--sand)', 'var(--ink2)'],
    trigger: 'No login in 30 or more days during an active season',
    goal: 'Find the current owner before the show date sneaks up',
    steps: ['Check for bounced emails and staff changes', 'Reach the second contact (finance, office, PTO)', 'Share the countdown so they see what is due', 'Escalate to a call if there is no reply in 5 days'],
    metric: 'Quiet accounts reactivated within 14 days', sample: { runs: 26, result: '18 reactivated' },
    email: (a, csm) => ({
      to: a.finance.name, subject: `${a.show} is ${a.opening_in} days out. Who is running ticketing?`,
      body: `Hi,\n\nI am the On The Stage contact for ${a.name}. ${a.show} opens in ${a.opening_in} days and nobody has logged in for ${a.last_login} days, so I want to make sure ticketing is in good hands.\n\nWho should I talk to about this production? I can get them set up in about 20 minutes.${sign(csm)}`
    })
  },
  {
    id: 'refresher', name: 'Welcome-back refresher', icon: 'play', tone: ['var(--blue-bg)', 'var(--blue)'],
    trigger: 'Customer returns after 60+ days between productions',
    goal: 'Returning users relearn in minutes, not by trial and error',
    steps: ['Send the 6 minute "what changed" refresher', 'Highlight the one feature most useful for this show', 'Offer office hours for questions', 'Check the first two milestones land on time'],
    metric: 'Returning accounts hitting T-21 on plan', sample: { runs: 52, result: '41 on plan at T-21' },
    email: (a, csm) => ({
      to: a.lead.email || a.lead.name, subject: `Welcome back. Here is what changed since your last show`,
      body: `Hi ${first(a.lead.name)},\n\nIt has been ${a.break_days} days since your last production, and a few things have improved since then. This 6 minute video covers them: [refresher link]\n\nThe one I would use for ${a.show}: faster walk-up checkout, which helps with door lines on opening night.\n\nI run open office hours on Thursdays if anything feels unfamiliar.${sign(csm)}`
    })
  },
  {
    id: 'crew_path', name: 'Volunteer crew path', icon: 'ticket', tone: ['var(--green-bg)', 'var(--green)'],
    trigger: 'Crew under 50% trained inside 21 days of opening',
    goal: 'Every volunteer on the door has done the 9 minute box office path',
    steps: ['Send the lead a ready-to-forward volunteer note', 'Share the printable show-night card', 'Suggest a practice show run at T-3', 'Report crew completion at the T-7 check'],
    metric: 'Crew trained by T-7', sample: { runs: 33, result: 'Average 84% trained by T-7' },
    email: (a, csm) => ({
      to: a.lead.email || a.lead.name, subject: `A 9 minute path for your ${a.show} volunteers`,
      body: `Hi ${first(a.lead.name)},\n\nYour crew is ${a.crew_pct}% through training with ${a.opening_in} days to go. Below is a note you can forward straight to volunteers. It links to three short videos (scanning, walk-up sales, comps) and a one-page card for the door.\n\n---\nHi all, before opening night please watch these three short videos (9 minutes total): [path link]. Print the show-night card and keep it at the table.\n---\n\nWant me to set up a practice show so they can try it at the dress rehearsal?${sign(csm)}`
    })
  },
  {
    id: 'season_recap', name: 'Pre-renewal season recap', icon: 'chart', tone: ['var(--accent-bg)', 'var(--accent-d)'],
    trigger: 'Renewal within 60 days',
    goal: 'The board sees what the season delivered before it discusses fees',
    steps: ['Pull tickets sold, donations and patrons for the season', 'Build the one-page recap from the Prompt Book history', 'Send to the lead and the finance contact', 'Offer to join the board meeting for 10 minutes'],
    metric: 'Renewals closed on time', sample: { runs: 29, result: '27 renewed on time' },
    email: (a, csm) => ({
      to: `${a.lead.name}, ${a.finance.name}`, subject: `${a.name}: your season on one page`,
      body: `Hi ${first(a.lead.name)} and ${first(a.finance.name)},\n\nAhead of your renewal I put your last season on one page for the board:\n\n· ${a.tickets_ly.toLocaleString('en-US')} tickets sold across ${a.history.length} productions\n· ${money(a.raised_ly)} raised through fundraising\n· ${a.history[0]?.[0] ?? 'Your latest show'} was your biggest run (${a.history[0]?.[2].toLocaleString('en-US') ?? 0} tickets)\n\nIf the board has questions about patron fees, I am happy to join for 10 minutes and walk through what they fund.${sign(csm)}`
    })
  }
]

export const playById = (id: string) => PLAYS.find(p => p.id === id)!
