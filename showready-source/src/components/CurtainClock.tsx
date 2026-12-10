import { useEffect, useState } from 'react'
import { Icon } from '../lib/icons'
import { Account, fmt, inDays } from '../lib/types'

/** Curtain time for an account's opening night (7:00 PM local). */
export const curtainAt = (a: Account) => { const d = inDays(a.opening_in); d.setHours(19, 0, 0, 0); return d }

export function useTick(ms = 1000) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(t) }, [ms])
  return now
}

const split = (diff: number) => {
  const s = Math.max(0, Math.floor(diff / 1000))
  return { d: Math.floor(s / 86400), h: Math.floor(s / 3600) % 24, m: Math.floor(s / 60) % 60, s: s % 60 }
}
const pad = (n: number) => String(n).padStart(2, '0')

function Ring({ value, expected, size = 132 }: { value: number; expected: number; size?: number }) {
  const sw = 11, r = (size - sw) / 2, c = 2 * Math.PI * r
  const behind = value - expected <= -10
  const a = (expected / 100) * 2 * Math.PI - Math.PI / 2
  const mx = size / 2 + r * Math.cos(a), my = size / 2 + r * Math.sin(a)
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: "none" }}>
        <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
          <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--sand)" strokeWidth={sw} fill="none" />
          <circle cx={size / 2} cy={size / 2} r={r} stroke={behind ? 'var(--red)' : 'var(--accent)'} strokeWidth={sw} fill="none"
            strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - Math.max(value, 1) / 100)} style={{ transition: 'stroke-dashoffset .6s' }} />
        </g>
        {expected > 0 && <circle cx={mx} cy={my} r={4} fill="var(--ink)" stroke="#fff" strokeWidth={2} />}
      </svg>
      <div className="v"><div><b>{value}%</b><span>Show ready</span></div></div>
    </div>
  )
}

/** Hero at the top of an account's Countdown tab. */
export function CurtainHero({ a }: { a: Account }) {
  const now = useTick()
  const t = split(+curtainAt(a) - now)
  const cust = a.milestones.filter(m => m.kind === 'customer')
  const left = cust.filter(m => m.status !== 'done').length
  const late = cust.filter(m => m.status === 'late').length
  const gap = a.readiness - a.expected
  return (
    <div className="card curtain" data-tour="curtain">
      <div className="curtain-main">
        <div className="curtain-tags">
          <span className="badge b-accent">{a.show}</span>
          {gap <= -10 ? <span className="badge b-red">{Math.abs(gap)} pts behind plan</span> : <span className="badge b-green">On plan</span>}
        </div>
        <h2>Curtain up in <em>{t.d} {t.d === 1 ? 'day' : 'days'}</em></h2>
        <div className="curtain-meta">
          <span><Icon n="cal" s={14} />{fmt(inDays(a.opening_in), { weekday: 'short', month: 'long', day: 'numeric' })} · 7:00 PM</span>
          <span><Icon n="seat" s={14} />{a.seats} seats</span>
          <span><Icon n="ticket" s={14} />{a.performances} performances</span>
        </div>
        <div className="clock" aria-label="Time to curtain">
          {([['Days', t.d], ['Hours', t.h], ['Min', t.m], ['Sec', t.s]] as const).map(([l, v], i) => (
            <div key={l} className={'cd' + (i === 3 ? ' sec' : '')}><b>{i === 0 ? v : pad(v)}</b><span>{l}</span></div>
          ))}
          <div className="cd-sep" />
          <div className="cd"><b>{left}</b><span>Tasks left</span></div>
          <div className={'cd' + (late ? ' late' : '')}><b>{late}</b><span>Late</span></div>
        </div>
      </div>
      <div className="curtain-ring">
        <Ring value={a.readiness} expected={a.expected} />
        <div className="small muted" style={{ textAlign: 'center', marginTop: 6 }}><span className="ring-dot" /> plan {a.expected}%</div>
      </div>
    </div>
  )
}

/** Compact live clock for the next curtain in the portfolio (Today page). */
export function NextCurtain({ a, onOpen }: { a: Account; onOpen: () => void }) {
  const now = useTick()
  const t = split(+curtainAt(a) - now)
  return (
    <div className="next-curtain" onClick={onOpen}>
      <div style={{ minWidth: 0 }}>
        <div className="eyebrow" style={{ color: 'rgba(255,255,255,.6)' }}>Next curtain</div>
        <div className="nc-show">{a.show}</div>
        <div className="nc-acct">{a.name}</div>
      </div>
      <div className="nc-clock">
        {([['d', t.d], ['h', t.h], ['m', t.m], ['s', t.s]] as const).map(([l, v]) => <div key={l}><b>{l === 'd' ? v : pad(v)}</b><span>{l}</span></div>)}
      </div>
    </div>
  )
}
