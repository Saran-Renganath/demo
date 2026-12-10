import { useState } from 'react'
import { Icon } from '../lib/icons'
import { useStore } from '../lib/store'
import { Account, fmt, inDays } from '../lib/types'
import { AcctCell, Av, go, Health, ReadyBar } from '../components/ui'

const FILTERS: [string, string, (a: Account) => boolean][] = [
  ['all', 'All accounts', () => true],
  ['risk', 'At risk', a => a.health_label === 'At risk'],
  ['behind', 'Behind plan', a => a.signals.some(s => s.type === 'readiness_gap')],
  ['single', 'Single-threaded', a => !a.understudy],
  ['open30', 'Opening in 30 days', a => a.opening_in <= 30],
  ['renew', 'Renewing in 60 days', a => a.renewal_in <= 60],
]

export function Portfolio() {
  const { accounts } = useStore()
  const init = new URLSearchParams(location.hash.split('?')[1] || '').get('f') || 'all'
  const [f, setF] = useState(init)
  const [q, setQ] = useState('')
  const [sort, setSort] = useState<'health' | 'opening' | 'renewal'>('health')
  const fn = FILTERS.find(x => x[0] === f)?.[2] || (() => true)
  const rows = accounts
    .filter(fn)
    .filter(a => (a.name + a.show + a.lead.name).toLowerCase().includes(q.toLowerCase()))
    .sort((x, y) => sort === 'health' ? x.health - y.health : sort === 'opening' ? x.opening_in - y.opening_in : x.renewal_in - y.renewal_in)

  return (
    <>
      <div className="page-head">
        <div><h1>Portfolio</h1><p>Every account on one opening-night clock. Click a row to open the account.</p></div>
        <div className="actions">
          <select className="btn" value={sort} onChange={e => setSort(e.target.value as typeof sort)}>
            <option value="health">Sort: lowest health</option><option value="opening">Sort: soonest opening</option><option value="renewal">Sort: soonest renewal</option>
          </select>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        <div className="chips">
          {FILTERS.map(([id, label, test]) => (
            <button key={id} className={f === id ? 'on' : ''} onClick={() => setF(id)}>{label}<span>{accounts.filter(test).length}</span></button>
          ))}
        </div>
        <div className="search" style={{ marginLeft: 'auto', marginBottom: 14, width: 240 }}><Icon n="search" s={15} /><input placeholder="Filter accounts" value={q} onChange={e => setQ(e.target.value)} /></div>
      </div>

      <div className="m-list" data-tour="tableM">
        {rows.map(a => (
          <div key={a.id} className="card m-card" onClick={() => go('account/' + a.id)}>
            <div className="m-top"><AcctCell a={a} /><Health l={a.health_label} n={a.health} /></div>
            <div className="m-show"><span className="tminus">T-{a.opening_in}</span><div><div style={{ fontWeight: 500 }}>{a.show}</div><div className="small muted">Opens {fmt(inDays(a.opening_in))}</div></div></div>
            <div className="m-ready"><span className="small muted">Readiness</span><ReadyBar a={a} /><span className="small muted">plan {a.expected}%</span></div>
            <div className="m-meta">
              <span>{a.understudy ? <><Av name={a.lead.name} size={20} /><Av name={a.understudy.name} size={20} /></> : <span className="badge b-red nodot">No understudy</span>}</span>
              <span className={a.crew_pct < 50 && a.crew.length ? 'down' : ''}>Crew {a.crew.length ? a.crew_pct + '%' : 'none'}</span>
              <span className={a.renewal_in <= 60 ? 'down' : ''}>Renews {a.renewal_in}d</span>
            </div>
          </div>
        ))}
        {!rows.length && <div style={{ padding: 30, textAlign: 'center' }} className="muted">No accounts match this filter.</div>}
      </div>
      <div className="card d-table" style={{ overflow: 'auto' }} data-tour="table">
        <table>
          <thead><tr>
            <th>Account</th><th>Next opening</th><th data-tour="readyCol">Show readiness</th><th>Champions</th><th className="hide-m">Crew trained</th><th className="hide-m">Last login</th><th>Renewal</th><th>Health</th>
          </tr></thead>
          <tbody>
            {rows.map(a => (
              <tr key={a.id} className="click" onClick={() => go('account/' + a.id)}>
                <td><AcctCell a={a} /></td>
                <td><div style={{ fontWeight: 500 }}>{a.show}</div><div className="small muted">{fmt(inDays(a.opening_in))} · T-{a.opening_in}</div></td>
                <td><ReadyBar a={a} /><div className="small muted" style={{ marginTop: 3 }}>plan {a.expected}%</div></td>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Av name={a.lead.name} size={24} />
                    {a.understudy ? <Av name={a.understudy.name} size={24} /> : <span className="badge b-red nodot">No understudy</span>}
                  </div>
                </td>
                <td className="hide-m">{a.crew.length ? <span className={a.crew_pct < 50 ? 'down' : ''}>{a.crew_pct}%</span> : <span className="muted">No crew</span>}</td>
                <td className="hide-m"><span className={a.last_login >= 30 ? 'down' : ''}>{a.last_login === 0 ? 'Today' : a.last_login + 'd ago'}</span></td>
                <td><span className={a.renewal_in <= 60 ? 'badge b-amber' : 'small'}>{a.renewal_in}d</span></td>
                <td><Health l={a.health_label} n={a.health} /></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <div style={{ padding: 30, textAlign: 'center' }} className="muted">No accounts match this filter.</div>}
      </div>
      <p className="small muted mt8">The black tick on each readiness bar is where the plan says the account should be today.</p>
    </>
  )
}
