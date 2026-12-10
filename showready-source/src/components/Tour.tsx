import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Icon } from '../lib/icons'
import { useStore } from '../lib/store'
import { go, useModal } from './ui'

/*
  The tour tells one story: a single Monday morning in which a CSM catches
  a school account (Maple Grove, Dana Rivera) slipping three weeks before
  opening night, saves it, then sees the same pattern across the portfolio.
  Structure: hook, curiosity gap, stakes, small wins the viewer performs,
  zoom out, and a peak ending on opening night.
*/

type Step = {
  act: string
  path: string
  sel: string
  title: string
  body: string
  action?: { label: string; done: string }
}

const STEPS: Step[] = [
  {
    act: 'Act 1 · An ordinary morning', path: 'today', sel: '[data-tour=kpis]',
    title: 'A quiet week, on paper',
    body: 'Twelve theatres, nine of them opening a show in the next 30 days. Nothing is on fire and nobody has emailed support. But two of these accounts are already slipping, and nobody has told you.',
  },
  {
    act: 'Act 1 · An ordinary morning', path: 'today', sel: '[data-tour=queue]',
    title: 'Your work, already picked',
    body: 'Overnight, the scoring engine read every account and lined up today’s plays, most urgent first. Third on the list is a school that logged in yesterday and hasn’t raised a single ticket. So why is it there?',
  },
  {
    act: 'Act 2 · One account', path: 'portfolio', sel: '[data-tour=table], [data-tour=tableM]',
    title: 'It looks fine. It isn’t.',
    body: 'Maple Grove High logged in yesterday, and nothing is broken. A login-based health check would call it fine. Now look at the black tick: three weeks out, the plan says 25%. They are at 12%.',
  },
  {
    act: 'Act 2 · One account', path: 'account/maple/countdown', sel: '[data-tour=curtain]',
    title: 'Meet Dana. Her clock is running.',
    body: 'Dana Rivera directs the theatre program. In 21 days, 412 people sit down to watch her students in The Music Man. This is the only deadline she cares about, so it’s the one you lead with. Watch the seconds. They don’t stop.',
  },
  {
    act: 'Act 2 · One account', path: 'account/maple/countdown', sel: '[data-tour=timeline]',
    title: 'One blocker, one email',
    body: 'The seating chart is three days late, and tickets can’t go on sale without it. Dana doesn’t need a training call. She needs it done. So the play is simple: offer to build the chart from a phone photo of her floor plan.',
  },
  {
    act: 'Act 2 · One account', path: 'account/maple/promptbook', sel: '[data-tour=people]',
    title: 'The risk nobody sees coming',
    body: 'Dana is the only person who knows how this account runs. Teachers change schools in June, and when they do, the account goes quiet until the renewal fails. Jordan, her student stage manager, already knows half the system.',
    action: { label: 'Make Jordan the understudy', done: 'Done. One name, and one less way to lose this account.' },
  },
  {
    act: 'Act 2 · One account', path: 'account/maple/training', sel: '[data-tour=crew]',
    title: 'Fast forward to opening night',
    body: 'Tom Hale, a parent volunteer, is on the door. He has never logged in. The line backs up past curtain time, and that’s the story the principal hears. Nine minutes of training, sent today, changes the ending.',
  },
  {
    act: 'Act 3 · The whole portfolio', path: 'radar', sel: '[data-tour=radarCards]',
    title: 'Maple Grove isn’t the exception',
    body: 'Seven accounts depend on one person. Three champions could be gone by summer. Without this view you would learn about each one at renewal, when it’s too late to do anything.',
  },
  {
    act: 'Act 3 · The whole portfolio', path: 'playbooks', sel: '[data-tour=plays]',
    title: 'No heroics required',
    body: 'Every save you just watched is a play with a trigger, a template and a number it should move. The whole team can run it on Monday, and you can show it worked by Friday.',
  },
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
      if (!el) { if (tries++ < 20) setTimeout(find, 60); return }
      el.scrollIntoView({ block: innerWidth < 860 ? 'start' : 'center' })
      requestAnimationFrame(() => setRect(el.getBoundingClientRect()))
    }
    setTimeout(find, 80)
    const onR = () => { const el = pick(); el && setRect(el.getBoundingClientRect()) }
    addEventListener('resize', onR)
    return () => removeEventListener('resize', onR)
  }, [i])
  return { i, rect, start, end, next: () => setI(x => (x === null ? 0 : x + 1)), back: () => setI(x => (x ? x - 1 : 0)) }
}

export function TourOverlay({ t, onFinish }: { t: ReturnType<typeof useTour>; onFinish: () => void }) {
  const { get, setUnderstudy } = useStore()
  const [pos, setPos] = useState({ top: 0, left: 0 })
  const [before, setBefore] = useState<number | null>(null)
  const tipRef = useRef<HTMLDivElement>(null)
  const r = t.rect
  const hasU = !!get('maple')?.understudy
  useLayoutEffect(() => {
    if (!r) return
    const tw = Math.min(360, innerWidth - 32), th = (tipRef.current?.offsetHeight || 250) + 6
    let top = r.bottom + th + 20 < innerHeight ? r.bottom + 14 : r.top - th - 20 > 0 ? r.top - th - 14 : innerHeight - th - 24
    let left = Math.min(Math.max(16, r.left), innerWidth - tw - 16)
    if (r.height > innerHeight * 0.55) { top = Math.max(16, innerHeight - th - 28); left = innerWidth - tw - 28 }
    top = Math.min(Math.max(16, top), innerHeight - th - 16)
    setPos({ top, left })
  }, [r, t.i, hasU])
  if (t.i === null) return null

  const s = STEPS[t.i], last = t.i === STEPS.length - 1, pad = 6
  const maple = get('maple')
  const hasUnderstudy = !!maple?.understudy
  const showDone = s.action && hasUnderstudy

  const act = () => {
    if (!maple || hasUnderstudy) return
    setBefore(maple.health)
    setUnderstudy('maple', { name: 'Jordan Lee', role: 'Student Stage Manager' })
  }

  return (
    <div className="tour-scrim on">
      {r && <div className="tour-hole" style={{ top: r.top - pad, left: r.left - pad, width: r.width + pad * 2, height: r.height + pad * 2 }} />}
      <div className="tour-tip" ref={tipRef} style={{ top: pos.top, left: pos.left, visibility: r ? 'visible' : 'hidden' }}>
        <div className="step">{s.act}</div>
        <h4>{s.title}</h4>
        <p>{s.body}</p>
        {s.action && (
          showDone
            ? <div className="tour-win"><Icon n="check" s={15} w={2.5} />
                <span>{s.action.done}{before !== null && maple ? <> Health <b>{before}</b> to <b>{maple.health}</b>.</> : null}</span></div>
            : <button className="btn sm accent tour-act" onClick={act}><Icon n="users" s={14} /> {s.action.label}</button>
        )}
        <div className="tf">
          <div className="dots">{STEPS.map((_, k) => <i key={k} className={k === t.i ? 'on' : ''} />)}</div>
          <div className="sp">
            {t.i ? <button className="btn sm ghost" onClick={t.back}>Back</button> : <button className="btn sm ghost" onClick={t.end}>Skip</button>}
            {last ? <button className="btn sm accent" onClick={() => { t.end(); onFinish() }}>See how it ends</button>
              : <button className="btn sm primary" onClick={t.next}>{s.action && !showDone ? 'Skip this' : 'Next'}</button>}
          </div>
        </div>
      </div>
    </div>
  )
}

export function Welcome({ onTour, to }: { onTour: () => void; to: string }) {
  const { close } = useModal()
  return (
    <>
      <div className="welcome"><div className="mark"><Icon n="clock" s={26} /></div>
        <h3>Hi {to}. A school is about to slip.</h3>
        <p>Three weeks before opening night, one of these accounts is quietly falling behind, and nobody on the team knows yet. This two minute story follows one CSM morning as they catch it, using a working console I built for OTS.</p>
      </div>
      <div className="modal-f" style={{ justifyContent: 'center', borderTop: 'none', background: 'none', paddingBottom: 22 }}>
        <button className="btn" onClick={close}>Explore on my own</button>
        <button className="btn accent" onClick={() => { close(); onTour() }}><Icon n="play" s={14} /> Show me the story</button>
      </div>
    </>
  )
}

export function Finale({ to }: { to: string }) {
  return (
    <>
      <div className="welcome">
        <div className="eyebrow" style={{ color: 'var(--accent-d)' }}>Thursday, December 31 · 7:00 PM</div>
        <h3 style={{ marginTop: 8 }}>The doors open on time.</h3>
        <p>The seating chart went live the same week. Tom scanned 412 tickets without a single line. In May, Dana renews. And when she moves schools in June, Jordan opens the Prompt Book and runs the fall play without starting from zero.</p>
      </div>
      <div className="modal-b" style={{ paddingTop: 4 }}>
        <div className="finale-card">
          <p>That’s the job I want to do for OTS customers: catch the quiet risks early, fix them in one useful email, and make sure no account depends on one person.</p>
          <div className="finale-sign"><div className="av c1" style={{ width: 34, height: 34 }}>SR</div><div><b>Saran Renganath</b><div className="small muted">Built for {to} and the OTS customer success team</div></div></div>
        </div>
        <p className="small muted mt8">Under the hood: React and TypeScript for the console, a Python scoring engine, and a SQL data model. All accounts are sample data.</p>
      </div>
      <div className="modal-f">
        <a className="btn" href="https://www.linkedin.com/in/saran-renganath/" target="_blank" rel="noreferrer">LinkedIn</a>
        <a className="btn accent" href="mailto:customersuccess@saranrenganath.com?subject=Showready%20for%20OTS%3A%2020%20minutes%3F">Worth 20 minutes? Email me</a>
      </div>
    </>
  )
}
