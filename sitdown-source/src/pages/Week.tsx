import { Icon } from '../lib/icons'
import { useStore } from '../lib/store'
import { focusThree } from '../lib/score'
import { playById } from '../lib/plays'
import { first, kmoney, money, pct, weekOf } from '../lib/types'
import { Empty, Health, TeamCell, go, useModal } from '../components/ui'
import { PlayModal } from '../components/PlayModal'
import { TeamsModal } from '../components/TeamsModal'

const hello = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening' }

export function Week() {
  const { teams, csm, closePromise, toast, setHideSamples, saved } = useStore()
  const { open } = useModal()

  if (!teams.length) return (
    <div className="card" style={{ marginTop: 40 }}>
      <Empty icon="users" title="Your book is empty" sub="Add the teams you look after, or bring the sample book back to look around.">
        <div className="row-btns" style={{ justifyContent: 'center', marginTop: 14 }}>
          <button className="btn accent" onClick={() => open(<TeamsModal />, true)}><Icon n="plus" s={15} /> Add your teams</button>
          {saved.hideSamples && <button className="btn" onClick={() => setHideSamples(false)}>Show the sample book</button>}
        </div>
      </Empty>
    </div>
  )

  const agents = teams.reduce((a, t) => a + t.agent_count, 0)
  const sit = teams.reduce((a, t) => a + t.funnel.sitdowns, 0)
  const base = teams.reduce((a, t) => a + t.baseline * t.agent_count, 0)
  const tr = teams.reduce((a, t) => a + t.funnel.transfers, 0)
  const ans = teams.reduce((a, t) => a + t.funnel.answered, 0)
  const renewing = teams.filter(t => t.renewal_in <= 60)
  const reach = teams.reduce((a, t) => a + t.reach.sitdowns, 0)
  const focus = focusThree(teams)
  const promises = teams.flatMap(t => t.commitments.filter(c => !c.done && c.due <= 7).map(c => ({ t, c }))).sort((a, b) => a.c.due - b.c.due)
  const wins = teams.filter(t => t.signals.some(s => s.type === 'record_month') || (t.label === 'Thriving' && t.spa > t.baseline * 1.04)).slice(-3).reverse()
  const spaBook = sit / agents, delta = spaBook / (base / agents) - 1
  const appts = teams.reduce((a, t) => a + t.funnel.appts, 0)
  const grow = teams.filter(t => t.signals.some(s => s.type === 'ready_to_grow')).sort((a, b) => b.grow.sitdowns - a.grow.sitdowns)

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow accent">Week of {weekOf()}</div>
          <h1>{hello()}, {first(csm)}.</h1>
          <p>{focus.length ? <>{focus.length === 1 ? 'One team needs' : focus.length === 2 ? 'Two teams need' : 'Three teams need'} you this week. The rest of the book is moving.</> : 'Every team is moving. A good week to ask for stories.'}</p>
        </div>
      </div>

      <div className="kpi-row" data-tour="kpis">
        <div className="card kpi"><div className="k">Sit-downs per agent</div><div className="n">{spaBook.toFixed(1)}</div>
          <div className="d"><span className={delta >= 0 ? 'up' : 'down'}>{delta >= 0 ? '+' : ''}{pct(delta)}</span> vs usual · {(appts / agents).toFixed(1)} appointments booked</div></div>
        <div className="card kpi"><div className="k">Live transfers answered</div><div className="n">{pct(tr ? ans / tr : 0)}</div><div className="d">{ans.toLocaleString()} of {tr.toLocaleString()} in 30 days</div></div>
        <div className="card kpi" onClick={() => go('book?f=renewing')}><div className="k">Renewing in 60 days</div><div className="n">{kmoney(renewing.reduce((a, t) => a + t.arr, 0))}</div><div className="d">{renewing.length} team{renewing.length === 1 ? '' : 's'}</div></div>
        <div className="card kpi gain"><div className="k">Sit-downs within reach</div><div className="n">+{reach}</div><div className="d">a month, if every team answers 80%</div></div>
      </div>

      <div className="sec-h"><h2>Your three this week</h2><span className="muted small">Picked from {teams.length} teams. Three, so each one gets your best hour.</span></div>
      <div className="focus" data-tour="focus">
        {focus.map(t => {
          const s = t.signals[0]; const p = t.play ? playById(t.play) : null
          return (
            <div className="card fcard" key={t.id}>
              <TeamCell t={t} />
              <div className="fsig"><Health l={t.label} n={t.health} /><span className="small muted">Renews in {t.renewal_in} days</span></div>
              {s && <div className="fwhy"><b>{s.title}.</b> {s.detail}.</div>}
              {t.reach.sitdowns > 0 && <div className="freach"><Icon n="trend" s={14} /> +{t.reach.sitdowns} sit-downs a month within reach</div>}
              <div className="fact">
                {p && <button className="btn accent sm" onClick={() => open(<PlayModal t={t} playId={p.id} signal={s} />, true)}><Icon n={p.icon} s={14} /> {p.name}</button>}
                <button className="btn sm ghost" onClick={() => go('team/' + t.id)}>Open team <Icon n="arrow" s={14} /></button>
              </div>
            </div>
          )
        })}
      </div>

      <div className="grid g2 mt">
        <div className="card" data-tour="promises">
          <div className="card-h"><Icon n="flag" s={16} style={{ color: 'var(--accent)' }} /><h3>Promises you made</h3><span className="sub r">{promises.length} open this week</span></div>
          <div className="card-b list">
            {promises.length === 0 && <div className="muted small">Nothing open. Every promise is kept.</div>}
            {promises.slice(0, 6).map(({ t, c }) => (
              <div className="row" key={c.id}>
                <button className="chk" aria-label="Mark kept" onClick={() => { closePromise(t.id, c.id, c.text); toast('Promise kept') }}><Icon n="check" s={12} w={3} /></button>
                <div style={{ minWidth: 0 }}><div className="t">{c.text}</div><div className="s"><a href={'#/team/' + t.id}>{t.name}</a></div></div>
                <div className="r"><span className={'badge nodot ' + (c.due < 0 ? 'b-accent' : c.due <= 1 ? 'b-amber' : 'b-grey')}>{c.due < 0 ? `${-c.due}d late` : c.due === 0 ? 'Today' : c.due === 1 ? 'Tomorrow' : `In ${c.due}d`}</span></div>
              </div>
            ))}
          </div>
        </div>
        <div className="card" data-tour="wins">
          <div className="card-h"><Icon n="star" s={16} style={{ color: 'var(--green)' }} /><h3>Wins to share</h3><span className="sub r">The best time to ask is right after a win</span></div>
          <div className="card-b list">
            {wins.length === 0 && <div className="muted small">No record months yet this week.</div>}
            {wins.map(t => (
              <div className="row" key={t.id}>
                <TeamCell t={t} sub={`${t.spa.toFixed(1)} sit-downs per agent, up from ${t.baseline.toFixed(1)}`} />
                <div className="r"><button className="btn sm" onClick={() => open(<PlayModal t={t} playId="celebrate_ask" signal={t.signals.find(s => s.type === 'record_month')} />, true)}>Celebrate and ask</button></div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {grow.length > 0 && (
        <div className="card mt" data-tour="grow">
          <div className="card-h"><Icon n="trend" s={16} style={{ color: 'var(--blue)' }} /><h3>Ready to grow</h3><span className="sub r">Thriving teams that already answer most transfers, on a plan below Complete</span></div>
          <div className="card-b grow-grid">
            {grow.map(t => (
              <div className="grow-item" key={t.id}>
                <TeamCell t={t} sub={`${t.plan} plan · ${money(t.ad_spend || 0)} a month in ads`} />
                <div className="grow-n"><b>+{t.grow.sitdowns}</b><span>sit-downs a month for $1,500 more, at {money(t.grow.costPerSit)} per sit-down</span></div>
                <button className="btn sm" onClick={() => open(<PlayModal t={t} playId="grow_budget" signal={t.signals.find(s => s.type === 'ready_to_grow')} />, true)}><Icon n="trend" s={14} /> Grow the budget</button>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  )
}
