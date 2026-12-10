import { createContext, ReactNode, useContext, useEffect, useState } from 'react'
import { Icon } from '../lib/icons'
import { Account, HealthLabel, healthTone, initials } from '../lib/types'

/* ---------- hash router ---------- */
export function useRoute() {
  const read = () => (location.hash.replace(/^#\/?/, '') || 'today').split('?')[0].split('/')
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
        {node && <div className="modal" style={wide ? { width: 'min(680px,100%)' } : undefined}>{node}</div>}
      </div>
    </M.Provider>
  )
}
export function ModalHead({ title, sub, eyebrow, icon }: { title: string; sub?: string; eyebrow?: string; icon?: ReactNode }) {
  const { close } = useModal()
  return (
    <div className="modal-h">
      {icon}
      <div>{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h3 style={eyebrow ? { marginTop: 2 } : undefined}>{title}</h3>{sub && <p>{sub}</p>}</div>
      <button className="btn ghost sm x" onClick={close} aria-label="Close"><Icon n="x" /></button>
    </div>
  )
}

/* ---------- small atoms ---------- */
const COLORS = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6']
export function Av({ name, size }: { name: string; size?: number }) {
  const c = COLORS[[...name].reduce((a, ch) => a + ch.charCodeAt(0), 0) % COLORS.length]
  const st = size ? { width: size, height: size, fontSize: size * 0.38 } : undefined
  return <div className={'av ' + c} style={st} title={name}>{initials(name)}</div>
}
export const Health = ({ l, n }: { l: HealthLabel; n?: number }) =>
  <span className={'badge ' + healthTone(l)}>{l}{n !== undefined ? ` · ${n}` : ''}</span>

export function AcctCell({ a }: { a: Account }) {
  return (
    <div className="acct">
      <div className="lg" style={{ background: a.color }}>{initials(a.name)}</div>
      <div><div className="nm">{a.name}</div><div className="sg">{a.segment} · {a.city}</div></div>
    </div>
  )
}
export function ReadyBar({ a }: { a: Account }) {
  const gap = a.readiness - a.expected
  const tone = gap <= -10 ? 'red' : gap < 0 ? 'amber' : ''
  return (
    <div className="rb" title={`${a.readiness}% done, plan says ${a.expected}% by now`}>
      <div className={'bar ' + tone}><i style={{ width: Math.max(2, a.readiness) + '%' }} /><span className="bm" style={{ left: a.expected + '%' }} /></div>
      <b>{a.readiness}%</b>
    </div>
  )
}
export const Empty = ({ icon, title, sub }: { icon: string; title: string; sub: string }) => (
  <div style={{ textAlign: 'center', padding: '28px 10px', color: 'var(--muted)' }}>
    <Icon n={icon} s={26} style={{ color: 'var(--faint)' }} />
    <div style={{ fontWeight: 600, color: 'var(--ink)', marginTop: 8 }}>{title}</div>
    <div className="small">{sub}</div>
  </div>
)
