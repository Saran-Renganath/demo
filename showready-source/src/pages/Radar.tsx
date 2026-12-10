import { useState } from 'react'
import { Icon } from '../lib/icons'
import { playById } from '../lib/plays'
import { useStore } from '../lib/store'
import { PlayModal } from '../components/PlayModal'
import { AcctCell, Health, useModal } from '../components/ui'

const GROUPS = [
  { id: 'coverage', label: 'Single-threaded', icon: 'users', tone: ['var(--red-bg)', 'var(--red)'], types: ['no_understudy'] },
  { id: 'leaving', label: 'Champion leaving', icon: 'refresh', tone: ['var(--amber-bg)', 'var(--amber)'], types: ['champion_leaving', 'email_bounced'] },
  { id: 'quiet', label: 'Gone quiet', icon: 'bell', tone: ['var(--sand)', 'var(--ink2)'], types: ['login_gap'] },
  { id: 'adoption', label: 'Adoption gaps', icon: 'clock', tone: ['var(--blue-bg)', 'var(--blue)'], types: ['readiness_gap', 'seating_late', 'crew_untrained', 'back_after_break'] },
  { id: 'renewal', label: 'Renewal window', icon: 'chart', tone: ['var(--accent-bg)', 'var(--accent-d)'], types: ['renewal_soon'] },
]

export function Radar() {
  const { accounts, playRun } = useStore()
  const { open } = useModal()
  const [g, setG] = useState<string | null>(null)
  const rows = accounts.flatMap(a => a.signals.map(s => ({ a, s })))
  const inGroup = (type: string, gid: string) => GROUPS.find(x => x.id === gid)!.types.includes(type)
  const shown = rows.filter(r => !g || inGroup(r.s.type, g)).sort((x, y) => (x.s.severity === 'high' ? 0 : 1) - (y.s.severity === 'high' ? 0 : 1) || x.a.health - y.a.health)

  return (
    <>
      <div className="page-head"><div><h1>Champion Radar</h1><p>Every signal that an account could lose its champion or stall, with the play to run.</p></div></div>
      <div className="grid radar-cards" data-tour="radarCards">
        {GROUPS.map(x => {
          const n = rows.filter(r => x.types.includes(r.s.type)).length
          return (
            <div key={x.id} className={'card sigcount' + (g === x.id ? ' on' : '')} onClick={() => setG(g === x.id ? null : x.id)}>
              <div className="ic" style={{ background: x.tone[0], color: x.tone[1] }}><Icon n={x.icon} s={18} /></div>
              <div><b>{n}</b><span className="small muted">{x.label}</span></div>
            </div>
          )
        })}
      </div>
      <div className="card mt" data-tour="radarList">
        <div className="card-h"><h3>{g ? GROUPS.find(x => x.id === g)!.label : 'All signals'}</h3><span className="sub">{shown.length} open</span>
          {g && <div className="r"><button className="btn sm ghost" onClick={() => setG(null)}>Clear filter</button></div>}</div>
        <div className="card-b" style={{ padding: '8px 0 0' }}>
          {shown.map(({ a, s }) => {
            const p = playById(s.play); const done = playRun(a.id, s.play)
            return (
              <div key={a.id + s.type} className="sig">
                <a href={'#/account/' + a.id}><AcctCell a={a} /></a>
                <div><div style={{ display: 'flex', gap: 6, alignItems: 'center' }}><span className={'badge ' + (s.severity === 'high' ? 'b-red' : 'b-amber')}>{s.severity === 'high' ? 'High' : 'Medium'}</span><b style={{ fontWeight: 600, fontSize: 13.5 }}>{s.title}</b></div><div className="small muted" style={{ marginTop: 2 }}>{s.detail}</div></div>
                <div className="small"><span className="muted">Play: </span><b style={{ fontWeight: 600 }}>{p.name}</b><div style={{ marginTop: 3 }}><Health l={a.health_label} n={a.health} /></div></div>
                {done ? <span className="badge b-green">Done</span> : <button className="btn sm primary" onClick={() => open(<PlayModal a={a} playId={s.play} signal={s} />, true)}>Run play</button>}
              </div>
            )
          })}
        </div>
      </div>
    </>
  )
}
