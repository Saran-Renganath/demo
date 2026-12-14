import { createContext, ReactNode, useContext, useEffect, useState } from 'react'
import { Icon } from '../lib/icons'
import { Label, Team, initials, labelTone } from '../lib/types'

/* ---------- hash router ---------- */
export function useRoute() {
  const read = () => (location.hash.replace(/^#\/?/, '') || 'week').split('?')[0].split('/')
  const [r, setR] = useState(read)
  useEffect(() => { const f = () => { setR(read()); window.scrollTo(0, 0) }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  return r
}
export const go = (path: string) => { location.hash = '#/' + path }

/* ---------- modal ---------- */
type ModalCtx = { open: (n: ReactNode, wide?: boolean) => void; close: () => void }
const M = createContext<ModalCtx>(null as unknown as ModalCtx)
export const useModal = () => useContext(M)
export function ModalHost({ children }: { children: ReactNode }) {
  const [node, setNode] = useState<ReactNode>(null)
  const [wide, setWide] = useState(false)
  useEffect(() => { const f = (e: KeyboardEvent) => e.key === 'Escape' && setNode(null); addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [])
  return (
    <M.Provider value={{ open: (n, w) => { setWide(!!w); setNode(n) }, close: () => setNode(null) }}>
      {children}
      <div className={'scrim' + (node ? ' open' : '')} onClick={e => e.target === e.currentTarget && setNode(null)}>
        {node && <div className="modal" style={wide ? { width: 'min(720px,100%)' } : undefined}>{node}</div>}
      </div>
    </M.Provider>
  )
}
export function ModalHead({ title, sub, eyebrow, icon }: { title: string; sub?: string; eyebrow?: string; icon?: ReactNode }) {
  const { close } = useModal()
  return (
    <div className="modal-h">
      {icon}
      <div style={{ minWidth: 0 }}>{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h3 style={eyebrow ? { marginTop: 2 } : undefined}>{title}</h3>{sub && <p>{sub}</p>}</div>
      <button className="btn ghost sm x" onClick={close} aria-label="Close"><Icon n="x" /></button>
    </div>
  )
}

/* ---------- atoms ---------- */
const COLORS = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6']
export function Av({ name, size }: { name: string; size?: number }) {
  const c = COLORS[[...name].reduce((a, ch) => a + ch.charCodeAt(0), 0) % COLORS.length]
  const st = size ? { width: size, height: size, fontSize: size * 0.38 } : undefined
  return <div className={'av ' + c} style={st} title={name}>{initials(name)}</div>
}
export const Health = ({ l, n }: { l: Label; n?: number }) =>
  <span className={'badge ' + labelTone(l)}>{l}{n !== undefined ? <b className="hn">{n}</b> : null}</span>

export function TeamCell({ t, sub }: { t: Team; sub?: string }) {
  return (
    <div className="acct">
      <div className="lg" style={{ background: t.color }}>{initials(t.name)}</div>
      <div style={{ minWidth: 0 }}><div className="nm">{t.name}{t.own && <span className="own">Yours</span>}</div><div className="sg">{sub ?? `${t.leader.name} · ${t.market}`}</div></div>
    </div>
  )
}

/** Six months of sit-downs per agent. The last point is this month. */
export function Spark({ v, w = 96, h = 28, tone }: { v: number[]; w?: number; h?: number; tone?: string }) {
  if (!v.length) return null
  const max = Math.max(...v) * 1.1, min = Math.min(...v) * 0.85
  const x = (i: number) => 3 + (i / (v.length - 1)) * (w - 6)
  const y = (n: number) => h - 3 - ((n - min) / (max - min || 1)) * (h - 6)
  const d = v.map((n, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(n).toFixed(1)}`).join(' ')
  const up = v[v.length - 1] >= v[v.length - 2]
  const c = tone || (up ? 'var(--green)' : 'var(--accent)')
  return (
    <svg width={w} height={h} className="spark" aria-hidden>
      <path d={d + ` L${x(v.length - 1)},${h} L${x(0)},${h} Z`} fill={c} opacity={0.08} />
      <path d={d} fill="none" stroke={c} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={x(v.length - 1)} cy={y(v[v.length - 1])} r={2.8} fill={c} />
    </svg>
  )
}

export function Ring({ v, size = 120, stroke = 10, color = 'var(--accent)', children }: { v: number; size?: number; stroke?: number; color?: string; children?: ReactNode }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--sand2)" strokeWidth={stroke} fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - Math.max(0, Math.min(1, v)))} style={{ transition: 'stroke-dashoffset .6s ease' }} />
      </svg>
      <div className="v">{children}</div>
    </div>
  )
}

export const Empty = ({ icon, title, sub, children }: { icon: string; title: string; sub: string; children?: ReactNode }) => (
  <div className="empty">
    <Icon n={icon} s={26} style={{ color: 'var(--faint)' }} />
    <div className="et">{title}</div>
    <div className="small muted">{sub}</div>
    {children}
  </div>
)
