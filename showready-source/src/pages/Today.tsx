import { Icon } from '../lib/icons'
import { playById } from '../lib/plays'
import { useStore } from '../lib/store'
import { fmt, inDays, PORTFOLIO, TODAY } from '../lib/types'
import { PlayModal } from '../components/PlayModal'
import { NextCurtain } from '../components/CurtainClock'
import { go, Health, useModal } from '../components/ui'

export function Today() {
  const { accounts, playRun } = useStore()
  const { open } = useModal()
  const first = PORTFOLIO.csm.name.split(' ')[0]
  const hour = new Date().getHours()
  const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  // One play per account: its most severe signal
  const queue = accounts
    .filter(a => a.signals.length)
    .map(a => ({ a, s: a.signals[0] }))
    .sort((x, y) => (x.s.severity === y.s.severity ? x.a.health - y.a.health : x.s.severity === 'high' ? -1 : 1))
  const pending = queue.filter(q => !playRun(q.a.id, q.s.play)).length

  const k = {
    risk: accounts.filter(a => a.health_label === 'At risk').length,
    open30: accounts.filter(a => a.opening_in <= 30).length,
    behind: accounts.filter(a => a.signals.some(s => s.type === 'readiness_gap')).length,
    single: accounts.filter(a => !a.understudy).length,
    renew: accounts.filter(a => a.renewal_in <= 60).length,
  }
  const KPIS = [
    ['At risk', k.risk, `of ${accounts.length} accounts`, 'risk', 'var(--red)'],
    ['Opening in 30 days', k.open30, 'productions on the clock', 'open30', 'var(--ink)'],
    ['Behind plan', k.behind, 'readiness under plan', 'behind', 'var(--amber)'],
    ['Single-threaded', k.single, 'no understudy named', 'single', 'var(--red)'],
    ['Renewing in 60 days', k.renew, 'recap due before board', 'renew', 'var(--ink)'],
  ] as const
  const upcoming = [...accounts].filter(a => a.opening_in <= 35).sort((x, y) => x.opening_in - y.opening_in).slice(0, 5)
  const dist = (['Healthy', 'Watch', 'At risk'] as const).map(l => [l, accounts.filter(a => a.health_label === l).length] as const)

  return (
    <>
      <div className="page-head">
        <div><h1>{greet}, {first}</h1><p>{fmt(TODAY, { weekday: 'long', month: 'long', day: 'numeric' })} · {pending} plays queued across {accounts.length} accounts</p></div>
        <div className="actions"><button className="btn" onClick={() => go('radar')}><Icon n="radar" s={15} /> Champion Radar</button><button className="btn primary" onClick={() => go('portfolio')}>Open portfolio <Icon n="arrow" s={15} /></button></div>
      </div>

      <div className="kpi-row" data-tour="kpis">
        {KPIS.map(([label, n, d, f, c]) => (
          <div key={label} className="card kpi" onClick={() => go('portfolio?f=' + f)}>
            <div className="k">{label}</div><div className="n" style={{ color: c }}>{n}</div><div className="d">{d}</div>
          </div>
        ))}
      </div>

      <div className="grid g-main mt">
        <div className="card" data-tour="queue">
          <div className="card-h"><h3>Today's plays</h3><span className="sub">Picked by the scoring engine, most urgent first</span></div>
          <div className="card-b" style={{ padding: '8px 0 4px' }}>
            {queue.map(({ a, s }) => {
              const p = playById(s.play); const done = playRun(a.id, s.play)
              return (
                <div key={a.id} className={'play' + (done ? ' done' : '')}>
                  <div className="ic" style={{ background: p.tone[0], color: p.tone[1] }}><Icon n={p.icon} s={19} /></div>
                  <div style={{ minWidth: 0 }}>
                    <div className="t" style={{ fontWeight: 600 }}>{p.name} <span className="muted" style={{ fontWeight: 400 }}>· </span><a href={'#/account/' + a.id} style={{ fontWeight: 500 }}>{a.name}</a></div>
                    <div className="why">{s.severity === 'high' && <span className="badge b-red nodot" style={{ marginRight: 6 }}>Urgent</span>}{s.title}. {s.detail}.</div>
                  </div>
                  <div className="r" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <span className="hide-m"><Health l={a.health_label} n={a.health} /></span>
                    {done ? <span className="badge b-green">Done</span>
                      : <button className="btn sm primary" onClick={() => open(<PlayModal a={a} playId={s.play} signal={s} />, true)}>Run play</button>}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card" data-tour="openings">
            {upcoming[0] && <NextCurtain a={upcoming[0]} onOpen={() => go('account/' + upcoming[0].id)} />}
            <div className="card-h"><h3>Opening nights</h3><span className="sub">Next 5 weeks</span></div>
            <div className="card-b"><div className="list">
              {upcoming.map(a => (
                <div className="row" key={a.id} style={{ cursor: 'pointer' }} onClick={() => go('account/' + a.id)}>
                  <span className={'tminus' + (a.opening_in <= 10 ? ' now' : '')}>T-{a.opening_in}</span>
                  <div style={{ minWidth: 0 }}><div className="t" style={{ fontSize: 13.5 }}>{a.show}</div><div className="s">{a.name} · {fmt(inDays(a.opening_in), { weekday: 'short', month: 'short', day: 'numeric' })}</div></div>
                  <div className="r"><span className={'badge ' + (a.readiness - a.expected <= -10 ? 'b-red' : 'b-green')}>{a.readiness}%</span></div>
                </div>
              ))}
            </div></div>
          </div>
          <div className="card">
            <div className="card-h"><h3>Portfolio health</h3></div>
            <div className="card-b">
              <div style={{ display: 'flex', height: 10, borderRadius: 6, overflow: 'hidden', gap: 2 }}>
                {dist.map(([l, n]) => <div key={l} style={{ flex: n, background: l === 'Healthy' ? 'var(--green)' : l === 'Watch' ? 'var(--amber)' : 'var(--red)' }} />)}
              </div>
              <div style={{ display: 'flex', gap: 16, marginTop: 10 }} className="small">
                {dist.map(([l, n]) => <span key={l}><b>{n}</b> <span className="muted">{l}</span></span>)}
              </div>
              <div className="callout info mt" style={{ padding: '10px 12px' }}><Icon n="info" s={16} /><div className="small">Health blends readiness against plan, champion coverage, logins, crew training and time to renewal. Scored nightly by <b>engine/score_portfolio.py</b>.</div></div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
