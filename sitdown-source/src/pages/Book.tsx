import { useState } from 'react'
import { useStore } from '../lib/store'
import { playById } from '../lib/plays'
import { Team, kmoney, pct } from '../lib/types'
import { Empty, Health, Spark, TeamCell, go, useModal } from '../components/ui'
import { Icon } from '../lib/icons'
import { TeamsModal } from '../components/TeamsModal'

const FILTERS: [string, string, (t: Team) => boolean][] = [
  ['all', 'All teams', () => true],
  ['needs', 'Needs you', t => t.label === 'Needs you'],
  ['steady', 'Steady', t => t.label === 'Steady'],
  ['thriving', 'Thriving', t => t.label === 'Thriving'],
  ['renewing', 'Renewing in 60 days', t => t.renewal_in <= 60],
  ['grow', 'Ready to grow', t => t.signals.some(s => s.type === 'ready_to_grow')],
]

export function Book() {
  const { teams } = useStore()
  const { open } = useModal()
  const init = new URLSearchParams(location.hash.split('?')[1] || '').get('f') || 'all'
  const [f, setF] = useState(init)
  const rows = teams.filter((FILTERS.find(x => x[0] === f) || FILTERS[0])[2])
  const arr = teams.reduce((a, t) => a + t.arr, 0)

  return (
    <>
      <div className="page-head">
        <div><h1>Your book</h1><p>{teams.length} strategic teams · {kmoney(arr)} a year · sorted by who needs you most</p></div>
        <div className="actions"><button className="btn" onClick={() => open(<TeamsModal />, true)}><Icon n="plus" s={15} /> Add teams</button></div>
      </div>
      <div className="chips">
        {FILTERS.map(([k, l, fn]) => <button key={k} className={f === k ? 'on' : ''} onClick={() => setF(k)}>{l}<span>{teams.filter(fn).length}</span></button>)}
      </div>
      {!rows.length ? <div className="card"><Empty icon="grid" title="No teams here" sub="Try another filter, or add your own teams." /></div> : <>
        <div className="card table-card" data-tour="table">
          <table className="book">
            <thead><tr><th>Team</th><th>Health</th><th>Sit-downs / agent</th><th>Answered</th><th className="c-act">Active agents</th><th>Renews</th><th className="c-play">Next play</th></tr></thead>
            <tbody>
              {rows.map(t => (
                <tr key={t.id} className="click" onClick={() => go('team/' + t.id)}>
                  <td><TeamCell t={t} /></td>
                  <td><Health l={t.label} n={t.health} /></td>
                  <td><div className="spk"><Spark v={t.history} w={72} /><div className="nw"><b>{t.spa.toFixed(1)}</b><div className="small muted">usual {t.baseline.toFixed(1)} · {(t.funnel.appts / t.agent_count).toFixed(1)} booked</div></div></div></td>
                  <td>{t.funnel.transfers === 0 ? <span className="small muted">No live transfers{t.plan === 'Solo' ? ' on Solo' : ''}</span> : <div className="pb"><div className={'bar ' + (t.pickup < 0.65 ? 'red' : t.pickup < 0.8 ? 'amber' : 'green')}><i style={{ width: pct(t.pickup) }} /><span className="bm" style={{ left: '80%' }} /></div><b>{pct(t.pickup)}</b></div>}</td>
                  <td className="nw c-act"><b>{t.active}</b><span className="muted"> of {t.agent_count}</span></td>
                  <td className="nw"><div>{t.renewal_in} days</div><div className="small muted">{kmoney(t.arr)}/yr{t.plan ? ` · ${t.plan}` : ''}</div></td>
                  <td className="c-play">{t.play ? <span className="chip"><Icon n={playById(t.play).icon} s={13} /> {playById(t.play).name}</span> : <span className="muted small">Keep going</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="m-list" data-tour="table">
          {rows.map(t => (
            <div key={t.id} className="card m-item" onClick={() => go('team/' + t.id)}>
              <div className="m-top"><TeamCell t={t} /><Health l={t.label} n={t.health} /></div>
              <div className="m-stats">
                <div><span>Sit-downs / agent</span><b>{t.spa.toFixed(1)}</b></div>
                <div><span>Answered</span><b>{t.funnel.transfers ? pct(t.pickup) : '–'}</b></div>
                <div><span>Renews</span><b>{t.renewal_in}d</b></div>
              </div>
            </div>
          ))}
        </div>
        <p className="small muted mt8">The line under each bar marks 80% answered, the level your Thriving teams run at.</p>
      </>}
    </>
  )
}
