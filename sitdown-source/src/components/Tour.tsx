import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Icon } from '../lib/icons'
import { useStore } from '../lib/store'
import { playById } from '../lib/plays'
import { agentPickup, tierOf } from '../lib/score'
import { Team, first, fmt, inDays, money, pct } from '../lib/types'
import { go, useModal } from './ui'
import { Mark } from './Shell'
import { TeamsModal } from './TeamsModal'

/*
  One Monday morning. The book looks healthy, but one team's sit-downs per
  agent have been sliding for four months. The CSM finds the one step where
  the meetings are hiding (pickup), finds the fix on the same team (its best
  agent), frames it as a gain, logs a promise with a date, and walks into the
  renewal with the team's best moment. Every number is read from the data.
*/

const HERO = 'harbor-pine'
type Step = { act: string; path: string; sel: string; title: string; body: (t: Team, all: Team[]) => string; action?: boolean }

const STEPS: Step[] = [
  { act: 'Monday morning', path: 'week', sel: '[data-tour=kpis]', title: 'The book looks fine',
    body: (_t, all) => { const a = all.reduce((x, t) => x + t.agent_count, 0); const s = all.reduce((x, t) => x + t.funnel.sitdowns, 0); return `${all.length} strategic teams, ${(s / a).toFixed(1)} sit-downs per agent, and the AI worked every lead overnight. But the AI only brings a lead to the door. Whether a team renews depends on what its agents do next.` } },
  { act: 'Monday morning', path: 'week', sel: '[data-tour=focus]', title: 'Three teams, not twelve',
    body: t => `Sit-Down picks the three teams that need you this week, so each one gets your best hour instead of a skim. First on the list is ${t.name}, led by ${t.leader.name}.` },
  { act: 'One team', path: 'book', sel: '[data-tour=table]', title: 'Busy on paper',
    body: t => `${t.name} had ${t.funnel.conversations} AI conversations last month. By activity, it looks great. The small line tells the real story: sit-downs per agent went from ${t.history[1]} to ${t.spa.toFixed(1)} in four months.` },
  { act: 'One team', path: 'team/' + HERO, sel: '[data-tour=chain]', title: 'The meetings are hiding in one step',
    body: t => `${t.funnel.transfers} live transfers reached ${first(t.leader.name)}'s team, and ${t.funnel.answered} were answered. After that, every step converts like the rest of your book. So the problem isn't leads, or the AI, or the market. It's pickup.` },
  { act: 'One team', path: 'team/' + HERO + '/agents', sel: '[data-tour=bench]', title: 'Not a team problem. Seven agents.',
    body: t => {
      const top = [...t.agents].sort((a, b) => agentPickup(b) - agentPickup(a) || b.sitdowns - a.sitdowns)[0]
      const nw = t.agents.filter(a => tierOf(a) === 'Getting started')
      return `${top.name} answers ${pct(agentPickup(top))} of the transfers sent her way. The ${nw.length} newest agents got ${pct(nw.reduce((x, a) => x + a.transfers, 0) / t.funnel.transfers)} of the team's transfers and held no sit-downs. The best coach for them already works on this team, and agents copy a teammate faster than any training deck.`
    } },
  { act: 'One team', path: 'team/' + HERO, sel: '[data-tour=reach]', title: 'Say it as a gain',
    body: t => `At 80% pickup, the same lead flow gives ${first(t.leader.name)} about ${t.reach.sitdowns} more sit-downs a month, around ${money(t.reach.gci)} in commission. He hears what his team can win, not what it lost. Same numbers, very different call.` },
  { act: 'One team', path: 'team/' + HERO, sel: '[data-tour=teampromises]', title: 'Nothing leaves without a date', action: true,
    body: t => `Run the pickup sprint. Sit-Down drafts the note to ${first(t.leader.name)} and adds a promise to check pickup in 7 days. Every touch in this console ends with a next step and a date, because an open loop is the one thing a team leader always remembers.` },
  { act: 'The renewal', path: 'team/' + HERO + '/review', sel: '[data-tour=readiness]', title: 'A ring that starts part-full gets finished',
    body: t => `${t.renewal_in} days to renewal, and some of the checklist is already done from the data. The value review beside it ends on the team's best moment of the quarter, because people remember the peak and the ending.` },
  { act: 'The whole book', path: 'week', sel: '[data-tour=grow]', title: 'The other half of the job',
    body: (_t, all) => { const g = all.filter(x => x.signals.some(s => s.type === 'ready_to_grow')); const top = [...g].sort((a, b) => b.grow.sitdowns - a.grow.sitdowns)[0]; return top ? `Keeping teams is half of it. ${g.length} teams already answer most transfers and beat their usual month. At ${top.name}'s cost per sit-down, $1,500 more a month in ads should add about ${top.grow.sitdowns} sit-downs. That's an expansion conversation with numbers the leader can check.` : 'Keeping teams is half of it. The other half is growing the ones that already convert.' } },
  { act: 'The whole book', path: 'plays', sel: '[data-tour=plays]', title: 'No heroics required',
    body: () => 'Every move you just watched is a play: a trigger, one message, one number it should move. Any CSM on the team can run them on Monday and show they worked by Friday.' },
]

export function useTour() {
  const [i, setI] = useState<number | null>(null)
  const [rect, setRect] = useState<DOMRect | null>(null)
  const start = useCallback(() => setI(0), [])
  const end = useCallback(() => { setI(null); setRect(null) }, [])
  useEffect(() => {
    if (i === null) return
    const s = STEPS[i]
    if (location.hash !== '#/' + s.path) go(s.path)
    const pick = () => [...document.querySelectorAll<HTMLElement>(s.sel)].find(e => e.offsetParent !== null) || null
    let tries = 0
    const find = () => {
      const el = pick()
      if (!el) { if (tries++ < 25) setTimeout(find, 60); return }
      el.scrollIntoView({ block: innerWidth < 860 ? 'start' : 'center' })
      requestAnimationFrame(() => setRect(el.getBoundingClientRect()))
    }
    setTimeout(find, 90)
    const onR = () => { const el = pick(); el && setRect(el.getBoundingClientRect()) }
    addEventListener('resize', onR)
    const k = (e: KeyboardEvent) => { if (e.key === 'ArrowRight') setI(x => x === null ? x : Math.min(STEPS.length - 1, x + 1)); if (e.key === 'ArrowLeft') setI(x => x ? x - 1 : 0) }
    addEventListener('keydown', k)
    return () => { removeEventListener('resize', onR); removeEventListener('keydown', k) }
  }, [i])
  return { i, rect, start, end, next: () => setI(x => (x === null ? 0 : x + 1)), back: () => setI(x => (x ? x - 1 : 0)) }
}

export function TourOverlay({ t, onFinish }: { t: ReturnType<typeof useTour>; onFinish: () => void }) {
  const { get, teams, runPlay, playRun } = useStore()
  const [pos, setPos] = useState({ top: 0, left: 0 })
  const tipRef = useRef<HTMLDivElement>(null)
  const r = t.rect
  const hero = get(HERO)
  const ran = !!playRun(HERO, 'pickup_sprint')
  useLayoutEffect(() => {
    if (!r) return
    const tw = Math.min(370, innerWidth - 32), th = (tipRef.current?.offsetHeight || 260) + 6
    let top = r.bottom + th + 20 < innerHeight ? r.bottom + 14 : r.top - th - 20 > 0 ? r.top - th - 14 : innerHeight - th - 24
    let left = Math.min(Math.max(16, r.left), innerWidth - tw - 16)
    if (r.height > innerHeight * 0.55) { top = Math.max(16, innerHeight - th - 28); left = innerWidth - tw - 28 }
    top = Math.min(Math.max(16, top), innerHeight - th - 16)
    setPos({ top, left })
  }, [r, t.i, ran])
  if (t.i === null || !hero) return null

  const s = STEPS[t.i], last = t.i === STEPS.length - 1, pad = 6
  const p = playById('pickup_sprint')
  const act = () => { if (!ran) runPlay(HERO, p.id, p.name, p.followUp, `Check ${p.metric.toLowerCase()} after the ${p.name.toLowerCase()}`) }

  return (
    <div className="tour-scrim on" onClick={e => e.target === e.currentTarget && t.end()}>
      {r && <div className="tour-hole" style={{ top: r.top - pad, left: r.left - pad, width: r.width + pad * 2, height: r.height + pad * 2 }} />}
      <div className="tour-tip" ref={tipRef} style={{ top: pos.top, left: pos.left, visibility: r ? 'visible' : 'hidden' }}>
        <div className="step">{s.act} · {t.i + 1} of {STEPS.length}</div>
        <h4>{s.title}</h4>
        <p>{s.body(hero, teams)}</p>
        {s.action && (ran
          ? <div className="tour-win"><Icon n="check" s={15} w={2.5} /><span>Done. The note is drafted and <b>“check pickup” is on your list for {fmt(inDays(p.followUp), { weekday: 'long', month: 'short', day: 'numeric' })}</b>.</span></div>
          : <button className="btn sm accent tour-act" onClick={act}><Icon n="phone" s={14} /> Run the pickup sprint</button>)}
        <div className="tf">
          <div className="dots">{STEPS.map((_, k) => <i key={k} className={k === t.i ? 'on' : ''} />)}</div>
          <div className="sp">
            {t.i ? <button className="btn sm ghost" onClick={t.back}>Back</button> : <button className="btn sm ghost" onClick={t.end}>Skip</button>}
            {last ? <button className="btn sm accent" onClick={() => { t.end(); onFinish() }}>See how it ends</button>
              : <button className="btn sm primary" onClick={t.next}>{s.action && !ran ? 'Skip this' : 'Next'}</button>}
          </div>
        </div>
      </div>
    </div>
  )
}

export function Welcome({ onTour, to }: { onTour: () => void; to: string | null }) {
  const { close, open } = useModal()
  return (
    <>
      <div className="welcome">
        <div className="wmark"><Mark s={52} /></div>
        <h3>{to ? `Hi ${to}. ` : ''}Every account, measured in meetings.</h3>
        <p>The AI starts the conversations. A team renews when its agents turn them into face-to-face meetings. Sit-Down is a working console for a strategic CSM, built around that one number.</p>
      </div>
      <div className="choices">
        <button className="choice lead" onClick={() => { close(); onTour() }}><Icon n="play" s={16} /><div><b>Show me the 2 minute story</b><span>One Monday, one team, one fix</span></div></button>
        <button className="choice" onClick={close}><Icon n="grid" s={16} /><div><b>Explore the sample book</b><span>12 teams, all sample data</span></div></button>
        <button className="choice" onClick={() => open(<TeamsModal />, true)}><Icon n="upload" s={16} /><div><b>Start with my own teams</b><span>Stays in this browser</span></div></button>
      </div>
    </>
  )
}

export function Finale({ to }: { to: string | null }) {
  return (
    <>
      <div className="welcome">
        <div className="eyebrow accent">Six weeks later · how the story could end</div>
        <h3 style={{ marginTop: 8 }}>Marcus renews on the call.</h3>
        <p>His seven newest agents spent a week sitting next to Alicia. Pickup climbed toward 80%, sit-downs per agent went back above three, and the value review closed on her Saturday listing. Nobody had to sell anything.</p>
      </div>
      <div className="modal-b" style={{ paddingTop: 4 }}>
        <div className="finale-card">
          <p>That's the work I'd love to do for Ylopo's strategic teams: find the one step where the meetings are hiding, fix it with the team's own best agent, and keep every promise on a date.</p>
          <div className="finale-sign"><div className="av c1" style={{ width: 34, height: 34 }}>SR</div><div><b>Saran Renganath</b><div className="small muted">Built for {to ? `${to} and ` : ''}the Ylopo client success team</div></div></div>
        </div>
        <p className="small muted mt8">Under the hood: React and TypeScript for the console, a Python scoring engine with the same rules, and a SQL data model. All teams and figures are sample data.</p>
      </div>
      <div className="modal-f">
        <a className="btn" href="https://www.linkedin.com/in/saran-renganath/" target="_blank" rel="noreferrer">LinkedIn</a>
        <a className="btn accent" href="mailto:customersuccess@saranrenganath.com?subject=Sit-Down%20for%20Ylopo">Email Saran</a>
      </div>
    </>
  )
}
