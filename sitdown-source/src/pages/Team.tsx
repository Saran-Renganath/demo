import { Icon } from '../lib/icons'
import { useStore } from '../lib/store'
import { PICKUP_TARGET, PLAN_ADDS, agentPickup, tierOf, Tier } from '../lib/score'
import { playById, value } from '../lib/plays'
import { Team as T, first, fmt, inDays, kmoney, money, pct } from '../lib/types'
import { Av, Empty, Health, Ring, Spark, go, useModal } from '../components/ui'
import { LogTouch, PlayModal } from '../components/PlayModal'

const TABS = [['overview', 'Overview'], ['agents', 'Agents'], ['review', 'Value review'], ['activity', 'Activity']]

export function Team({ id, tab = 'overview' }: { id: string; tab?: string }) {
  const { get, teams } = useStore()
  const { open } = useModal()
  const t = get(id)
  if (!t) return <div className="card"><Empty icon="grid" title="Team not found" sub="It may have been removed from your book."><button className="btn mt" onClick={() => go('book')}>Back to the book</button></Empty></div>
  const p = t.play ? playById(t.play) : null

  return (
    <>
      <div className="card ahead">
        <div className="lg" style={{ background: t.color }}>{t.name.replace(/&/g, '').split(' ').filter(Boolean).slice(0, 2).map(s => s[0]).join('')}</div>
        <div style={{ minWidth: 0 }}>
          <h1>{t.name}</h1>
          <div className="facts">
            <span><Icon n="users" s={14} /> {t.leader.name}, {t.leader.role}</span>
            <span><Icon n="pin" s={14} /> {t.market || 'Market not set'}</span>
            <span>{t.agent_count} agents</span>
            <span>{money(t.arr)} a year</span>
            {t.plan && <span>{t.plan} plan · {money(t.ad_spend || 0)}/mo in ads</span>}
            <span><Icon n="cal" s={14} /> Renews {fmt(inDays(t.renewal_in), { month: 'short', day: 'numeric', year: 'numeric' })}</span>
          </div>
          <div className="ahead-acts">
            {p && <button className="btn accent sm" onClick={() => open(<PlayModal t={t} playId={p.id} signal={t.signals[0]} />, true)}><Icon n={p.icon} s={14} /> Run: {p.name}</button>}
            <button className="btn sm" onClick={() => open(<LogTouch t={t} />)}><Icon n="edit" s={14} /> Log a touch</button>
          </div>
        </div>
        <div className="health" data-tour="health">
          <Ring v={t.health / 100} size={92} stroke={8} color={t.label === 'Thriving' ? 'var(--green)' : t.label === 'Steady' ? 'var(--amber)' : 'var(--accent)'}>
            <b>{t.health}</b><span>health</span>
          </Ring>
          <Health l={t.label} />
        </div>
      </div>

      <div className="tabs mt">
        {TABS.map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => go(`team/${t.id}/${k}`)}>{l}</button>)}
      </div>

      {tab === 'agents' ? <Agents t={t} /> : tab === 'review' ? <Review t={t} /> : tab === 'activity' ? <Activity t={t} /> : <Overview t={t} all={teams} />}
    </>
  )
}

/* ---------- Overview ---------- */
function Overview({ t, all }: { t: T; all: T[] }) {
  const { open } = useModal()
  const { closePromise, toast } = useStore()
  const f = t.funnel
  const voice = f.transfers > 0
  const allSteps: { k: string; v: number; sub?: string; r?: number; m?: string; key?: string }[] = [
    { k: 'AI conversations', v: f.conversations, sub: voice ? 'texts and calls' : 'AI texts' },
    { k: 'Live transfers', v: f.transfers, r: f.transfers / (f.conversations || 1), m: 'of conversations' },
    { k: 'Answered', v: f.answered, r: f.answered / (f.transfers || 1), m: 'picked up', key: 'answered' },
    voice
      ? { k: 'Appointments set', v: f.appts, r: f.appts / (f.answered || 1), m: 'of answered', key: 'appts' }
      : { k: 'Appointments set', v: f.appts, sub: 'from AI text and the site' },
    { k: 'Sit-downs held', v: f.sitdowns, r: f.sitdowns / (f.appts || 1), m: 'showed up', key: 'sitdowns' },
    { k: 'Closings', v: f.closings, r: f.closings / (f.sitdowns || 1), m: 'of sit-downs' },
  ]
  const steps = allSteps.filter(s => (voice || !['Live transfers', 'Answered'].includes(s.k)) && !(s.k === 'AI conversations' && !s.v))
  // Book median for each step, so a team is compared with its peers, not a made-up target
  const med = (fn: (x: T) => number) => { const v = all.map(fn).sort((a, b) => a - b); return v[Math.floor(v.length / 2)] || 0 }
  const meds: Record<string, number> = {
    answered: med(x => x.pickup),
    appts: med(x => x.funnel.appts / (x.funnel.answered || 1)),
    sitdowns: med(x => x.funnel.sitdowns / (x.funnel.appts || 1)),
  }
  const gaps = steps.filter(s => s.key).map(s => ({ key: s.key!, gap: (s.r || 0) - meds[s.key!] }))
  const weakest = gaps.sort((a, b) => a.gap - b.gap)[0]
  const hot = weakest && weakest.gap < -0.03 ? weakest.key : null
  const open_ = t.commitments.filter(c => !c.done).sort((a, b) => a.due - b.due)
  const parts: [string, number, number][] = [['Momentum', t.parts.momentum, 35], ...(f.transfers ? [['Transfers answered', t.parts.pickup, 25] as [string, number, number]] : []), ['Agent coverage', t.parts.coverage, 20], ['Leader contact', t.parts.leader, 10], ['Promises kept', t.parts.promises, 10]]

  return (
    <div className="grid g-main">
      <div className="grid" style={{ alignContent: 'start' }}>
        <div className="card" data-tour="chain">
          <div className="card-h"><h3>The handoff chain</h3><span className="sub">Last 30 days, from the AI's first message to a signed client</span></div>
          <div className="card-b">
            <div className="chain" style={{ ['--n' as string]: steps.length } as React.CSSProperties}>
              {steps.map((s, i) => (
                <div key={s.k} className={'cstep' + (hot && s.key === hot ? ' hot' : '')}>
                  <div className="ck">{s.k}</div>
                  <div className="cv">{s.v.toLocaleString()}</div>
                  <div className="cr">{s.r !== undefined ? <><b>{pct(s.r)}</b> {s.m}</> : s.sub}</div>
                  {s.key && <div className="cm">Book median {pct(meds[s.key])}</div>}
                  {i < steps.length - 1 && <span className="carrow"><Icon n="chev" s={14} /></span>}
                </div>
              ))}
            </div>
            <div className="chain-src small muted">{f.transfers ? '' : 'No live transfers yet: AI Voice and live transfers come with the Growing Team plan and up. '}Appointments booked come from the platform. Whether a sit-down was held comes from the team's CRM.</div>
            {hot && <div className="hot-note"><Icon n="spark" s={15} /><span>The biggest gap against the rest of your book is <b>{({ answered: 'answering live transfers', appts: 'booking appointments', sitdowns: 'appointments that actually happen' } as Record<string, string>)[hot]}</b>. That's the step to work on first.</span></div>}
          </div>
        </div>

        {t.signals.some(s => s.type === 'ready_to_grow') ? (
          <div className="card reach grow" data-tour="reach">
            <div>
              <div className="eyebrow">Ready to grow</div>
              <div className="big">+{t.grow.sitdowns} sit-downs a month</div>
              <p>{first(t.leader.name)}'s team {t.funnel.transfers ? `answers ${pct(t.pickup)} of live transfers and ` : ''}beats its usual month. Each sit-down costs about <b>{money(t.grow.costPerSit)}</b> in ads today, so $1,500 more a month should add roughly {t.grow.sitdowns}.{t.grow.nextPlan ? <> The other route is the <b>{t.grow.nextPlan}</b> plan, which adds {PLAN_ADDS[t.grow.nextPlan]}.</> : null}</p>
            </div>
            <button className="btn primary" onClick={() => open(<PlayModal t={t} playId="grow_budget" signal={t.signals.find(s => s.type === 'ready_to_grow')} />, true)}><Icon n="trend" s={15} /> Grow the budget</button>
          </div>
        ) : t.reach.sitdowns > 0 ? (
          <div className="card reach" data-tour="reach">
            <div>
              <div className="eyebrow">Within reach</div>
              <div className="big">+{t.reach.sitdowns} sit-downs a month</div>
              <p>If {first(t.leader.name)}'s team answers {pct(PICKUP_TARGET)} of live transfers, the same lead flow should give them about <b>{t.reach.closings.toFixed(1)} more closings</b> a month, around <b>{money(t.reach.gci)}</b> in commission. No extra ad spend.</p>
            </div>
            <button className="btn accent" onClick={() => open(<PlayModal t={t} playId="pickup_sprint" signal={t.signals.find(s => s.type === 'pickup_low')} />, true)}><Icon n="phone" s={15} /> Pickup sprint</button>
          </div>
        ) : (
          <div className="card reach calm" data-tour="reach">
            <div><div className="eyebrow">Momentum</div><div className="big">{t.spa.toFixed(1)} sit-downs per agent</div><p>Usual month: {t.baseline.toFixed(1)}. {f.transfers ? `This team answers ${pct(t.pickup)} of live transfers, above the 80% line. The next lift comes from coverage and from stories.` : `No live transfers on the ${t.plan || 'current'} plan yet, so the next lift is AI Voice on Growing Team, plus coverage and stories.`}</p></div>
            <Spark v={t.history} w={150} h={48} />
          </div>
        )}

        <div className="card">
          <div className="card-h"><h3>What makes up {t.health}</h3><span className="sub">{f.transfers ? 'Five things you can move' : 'Four things you can move, scaled to 100 (no live transfers on this plan)'}</span></div>
          <div className="card-b parts">
            {parts.map(([k, v, max]) => (
              <div className="part" key={k}><span>{k}</span><div className="bar"><i style={{ width: (v / max * 100) + '%' }} /></div><b>{Math.round(v)}<span className="muted">/{max}</span></b></div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid" style={{ alignContent: 'start' }}>
        <div className="card" data-tour="signals">
          <div className="card-h"><h3>Signals</h3><span className="sub r">{t.signals.length || 'None'}</span></div>
          <div className="card-b list">
            {t.signals.length === 0 && <div className="small muted">Nothing needs you here. Keep the rhythm.</div>}
            {t.signals.map(s => (
              <div className="sigrow" key={s.type}>
                <span className={'sdot ' + s.severity} />
                <div style={{ minWidth: 0, flex: 1 }}><div className="t">{s.title}</div><div className="s">{s.detail}</div></div>
                <button className="btn sm" onClick={() => open(<PlayModal t={t} playId={s.play} signal={s} />, true)}>{playById(s.play).name}</button>
              </div>
            ))}
          </div>
        </div>
        <div className="card" data-tour="teampromises">
          <div className="card-h"><h3>Promises</h3><span className="sub r">{open_.length} open</span></div>
          <div className="card-b list">
            {open_.length === 0 && <div className="small muted">No open promises. Log a touch to add the next step.</div>}
            {open_.map(c => (
              <div className="row" key={c.id}>
                <button className="chk" aria-label="Mark kept" onClick={() => { closePromise(t.id, c.id, c.text); toast('Promise kept') }}><Icon n="check" s={12} w={3} /></button>
                <div style={{ minWidth: 0 }}><div className="t">{c.text}</div><div className="s">{fmt(inDays(c.due), { weekday: 'short', month: 'short', day: 'numeric' })}</div></div>
                <div className="r"><span className={'badge nodot ' + (c.due < 0 ? 'b-accent' : c.due <= 1 ? 'b-amber' : 'b-grey')}>{c.due < 0 ? `${-c.due}d late` : c.due === 0 ? 'Today' : `In ${c.due}d`}</span></div>
              </div>
            ))}
            <button className="btn sm mt8" onClick={() => open(<LogTouch t={t} />)}><Icon n="edit" s={14} /> Log a touch</button>
          </div>
        </div>
        <div className="card">
          <div className="card-h"><h3>People</h3></div>
          <div className="card-b list">
            <div className="row"><Av name={t.leader.name} /><div><div className="t">{t.leader.name}</div><div className="s">{t.leader.role} · last spoke {t.leader_touch === 0 ? 'today' : `${t.leader_touch} days ago`}</div></div></div>
            {t.second_contact
              ? <div className="row"><Av name={t.second_contact} /><div><div className="t">{t.second_contact.split(',')[0]}</div><div className="s">{t.second_contact.split(',').slice(1).join(',').trim()} · second contact</div></div></div>
              : <div className="row"><div className="av ghost">?</div><div><div className="t">No second contact yet</div><div className="s">If {first(t.leader.name)} is away at renewal, who else knows the numbers?</div></div></div>}
          </div>
        </div>
      </div>
    </div>
  )
}

/* ---------- Agents ---------- */
const TIERS: [Tier, string, string][] = [
  ['Ready to scale', 'b-green', 'Answering and converting. The benchmark for everyone else.'],
  ['One habit away', 'b-amber', 'Answering some transfers, holding some meetings. One habit from the top group.'],
  ['Getting started', 'b-grey', 'No sit-down from the system yet. The first one changes everything.'],
]
function Agents({ t }: { t: T }) {
  const { open } = useModal()
  if (!t.agents.length) return (
    <div className="card"><Empty icon="users" title="Agent detail isn't loaded for this team" sub={`Team totals are in. ${t.active} of ${t.agent_count} agents held a sit-down this month. In a live version, agent rows come straight from the platform.`} /></div>
  )
  const top = [...t.agents].filter(a => a.transfers >= 4).sort((a, b) => agentPickup(b) - agentPickup(a) || b.sitdowns - a.sitdowns)[0]
  const groups = TIERS.map(([tier, tone, sub]) => ({ tier, tone, sub, list: t.agents.filter(a => tierOf(a) === tier).sort((a, b) => b.sitdowns - a.sitdowns || agentPickup(b) - agentPickup(a)) }))
  const newer = groups[2].list
  const newerShare = newer.reduce((a, x) => a + x.transfers, 0) / (t.funnel.transfers || 1)

  return (
    <>
      <div className="callout ok" data-tour="bench">
        <Icon n="star" s={18} />
        <div>
          <b>The benchmark is already on this team.</b> {top.name} answered {pct(agentPickup(top))} of the transfers sent their way and held {top.sitdowns} sit-downs.
          {newer.length > 0 && <> {newer.length} agents are just getting started, and they received {pct(newerShare)} of the team's live transfers this month. Pairing them with {first(top.name)} for a week is the fastest lift on the page.</>}
          <div className="acts"><button className="btn sm accent" onClick={() => open(<PlayModal t={t} playId="pickup_sprint" signal={t.signals.find(s => s.type === 'pickup_low')} />, true)}><Icon n="phone" s={14} /> Plan the pickup sprint</button></div>
        </div>
      </div>
      <p className="small muted mt8">Agent rows are the same lead activity teams see in Ylopo Stars. Sit-Down rolls them up across your whole book, so you know which team to coach first.</p>
      <div className="card mt table-card" data-tour="agents">
        <table>
          <thead><tr><th>Agent</th><th className="hm">Live transfers</th><th>Answered</th><th>Sit-downs</th><th className="hm">Closings</th></tr></thead>
          {groups.map(g => g.list.length > 0 && (
            <tbody key={g.tier}>
              <tr className="grp"><td colSpan={5}><span className={'badge ' + g.tone}>{g.tier}</span><b className="gc">{g.list.length}</b><span className="small muted">{g.sub}</span></td></tr>
              {g.list.map(a => (
                <tr key={a.id} className={a.id === top.id ? 'star' : ''}>
                  <td><div className="owner"><Av name={a.name} /><div><div style={{ fontWeight: 500 }}>{a.name}{a.id === top.id && <span className="own">Benchmark</span>}</div><div className="small muted">{a.tenure < 12 ? `${a.tenure} months on the team` : `${Math.round(a.tenure / 12)} year${a.tenure >= 18 ? 's' : ''} on the team`}</div></div></div></td>
                  <td className="hm">{a.transfers}</td>
                  <td><div className="pb"><div className={'bar ' + (agentPickup(a) < 0.45 ? 'red' : agentPickup(a) < 0.75 ? 'amber' : 'green')}><i style={{ width: pct(agentPickup(a)) }} /></div><b>{pct(agentPickup(a))}</b></div></td>
                  <td><b>{a.sitdowns}</b></td>
                  <td className="hm">{a.closings}</td>
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
    </>
  )
}

/* ---------- Value review ---------- */
function Review({ t }: { t: T }) {
  const { check, setCheck, csm, toast } = useStore()
  const { open } = useModal()
  const v = value(t)
  const top = t.agents.length ? [...t.agents].sort((a, b) => b.sitdowns - a.sitdowns)[0] : null
  const best = t.best_moment || (top ? `${top.name} turned ${top.answered} answered transfers into ${top.sitdowns} sit-downs and ${top.closings} closing${top.closings === 1 ? '' : 's'} in a single month.` : `${t.funnel.sitdowns} sit-downs in the last 30 days, ${t.spa.toFixed(1)} for every agent.`)
  const items: { k: string; label: string; done: boolean; auto: boolean }[] = [
    { k: 'leader', label: `Spoke with ${first(t.leader.name)} in the last 21 days`, done: t.leader_touch <= 21, auto: true },
    { k: 'second', label: 'A second contact knows the numbers', done: !!t.second_contact, auto: true },
    { k: 'promises', label: 'Every promise kept on time', done: t.overdue === 0, auto: true },
    t.funnel.transfers > 0
      ? { k: 'pickup', label: 'Team answers 70% or more of live transfers', done: t.pickup >= 0.7, auto: true }
      : { k: 'pickup', label: 'Holds most of the appointments it books', done: t.funnel.sitdowns >= t.funnel.appts * 0.6, auto: true },
    { k: 'review_sent', label: 'Value review sent and walked through', done: check(t.id, 'review_sent'), auto: false },
    { k: 'date', label: 'Renewal date confirmed with the leader', done: check(t.id, 'date'), auto: false },
  ]
  const done = items.filter(i => i.done).length
  const copy = () => {
    const txt = `${t.name}: the last 90 days\n\n${v.sitdowns} sit-downs held\n${v.closings} closings\n${money(v.gci)} estimated commission\n\nWhat worked: ${top ? `${top.name} led the team with ${top.sitdowns} sit-downs this month.` : ''} ${t.funnel.transfers ? `The team answered ${pct(t.pickup)} of AI live transfers.` : `The team booked ${t.funnel.appts} appointments and held ${t.funnel.sitdowns}.`}\n\nNext quarter:\n1. ${t.funnel.transfers ? 'Answer 80% of live transfers' : 'Turn on AI Voice with the Growing Team plan'}\n2. A sit-down for every agent, every month\n3. ${Math.ceil(t.baseline * 1.15 * 10) / 10} sit-downs per agent\n\nThe best moment: ${best}`
    navigator.clipboard?.writeText(txt)
  }

  return (
    <div className="grid g-main">
      <div className="card doc" data-tour="review" id="printArea">
        <div className="doc-h">
          <div className="eyebrow accent">Value review · {fmt(new Date(), { month: 'long', year: 'numeric' })}</div>
          <h2>{t.name}: the last 90 days</h2>
          <p className="muted">Prepared for {t.leader.name} by {csm}</p>
        </div>
        <div className="doc-stats">
          <div><b>{v.sitdowns}</b><span>sit-downs held</span></div>
          <div><b>{v.closings}</b><span>closings</span></div>
          <div><b>{kmoney(v.gci)}</b><span>estimated commission</span></div>
          {t.funnel.conversations > 0
            ? <div><b>{(t.funnel.conversations * 3).toLocaleString()}</b><span>AI conversations started</span></div>
            : <div><b>{t.funnel.appts * 3}</b><span>appointments booked</span></div>}
        </div>
        <div className="doc-sec">
          <h4>What worked</h4>
          <ul>
            {top && <li>{top.name} led the team with {top.sitdowns} sit-downs this month, answering {pct(agentPickup(top))} of live transfers.</li>}
            {t.funnel.transfers > 0
              ? <li>The AI started {t.funnel.conversations.toLocaleString()} conversations in 30 days and passed {t.funnel.transfers} live transfers to the team.</li>
              : <li>The team booked {t.funnel.appts} appointments in 30 days and held {t.funnel.sitdowns} of them.</li>}
            <li>{t.active} of {t.agent_count} agents held at least one sit-down this month.</li>
          </ul>
        </div>
        <div className="doc-sec">
          <h4>Next quarter, three goals</h4>
          <ol>
            {t.funnel.transfers > 0
              ? <li>Answer 80% of live transfers (today: {pct(t.pickup)}).</li>
              : <li>Turn on AI Voice and live transfers with the Growing Team plan.</li>}
            <li>A sit-down for every agent, every month (today: {t.active} of {t.agent_count}).</li>
            <li>{(Math.ceil(t.baseline * 1.15 * 10) / 10).toFixed(1)} sit-downs per agent a month (usual: {t.baseline.toFixed(1)}).</li>
          </ol>
        </div>
        <div className="peak">
          <div className="eyebrow">The best moment of the quarter</div>
          <p>{best}</p>
        </div>
        <div className="doc-acts">
          <button className="btn sm" onClick={() => { copy(); toast('Review copied as text') }}><Icon n="doc" s={14} /> Copy as text</button>
          <button className="btn sm" onClick={() => print()}><Icon n="download" s={14} /> Print or save PDF</button>
          <button className="btn sm accent" onClick={() => open(<PlayModal t={t} playId="value_review" signal={t.signals.find(s => s.type === 'renewal_window')} />, true)}><Icon n="mail" s={14} /> Send with the review play</button>
        </div>
      </div>

      <div className="card" data-tour="readiness" style={{ alignSelf: 'start' }}>
        <div className="card-h"><h3>Renewal readiness</h3><span className="sub r">{t.renewal_in} days to go</span></div>
        <div className="card-b">
          <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
            <Ring v={done / items.length} size={104} stroke={9} color={done === items.length ? 'var(--green)' : 'var(--accent)'}><b>{done}<span className="of">/{items.length}</span></b><span>ready</span></Ring>
            <p className="small muted">{done === items.length ? 'Everything is in place. Confirm the date and enjoy the call.' : `${done} of ${items.length} done already. ${items.length - done === 1 ? 'One more' : `${items.length - done} more`} and you walk into the renewal ready.`}</p>
          </div>
          <div className="checks mt">
            {items.map(i => (
              <label key={i.k} className={'stepline' + (i.done ? ' done' : '') + (i.auto ? ' auto' : '')} onClick={() => !i.auto && setCheck(t.id, i.k, !i.done)}>
                <span className="chk"><Icon n="check" s={12} w={3} /></span><span>{i.label}</span>{i.auto && <span className="src">from the data</span>}
              </label>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

/* ---------- Activity ---------- */
function Activity({ t }: { t: T }) {
  const { activity } = useStore()
  const { open } = useModal()
  const mine = activity(t.id)
  const seed = t.own ? [] : [
    { at: inDays(-Math.max(t.leader_touch, 1)).toISOString(), who: 'You', text: `Call with ${t.leader.name}: reviewed last month's sit-downs`, kind: 'touch' as const },
    { at: inDays(-34).toISOString(), who: 'You', text: 'Ran play: Leader sit-down', kind: 'play' as const },
    { at: inDays(-61).toISOString(), who: 'System', text: 'Quarterly value review sent', kind: 'system' as const },
  ]
  const list = [...mine, ...seed]
  const icon = { play: 'spark', touch: 'phone', promise: 'flag', system: 'info' }
  return (
    <div className="card">
      <div className="card-h"><h3>Activity</h3><div className="r"><button className="btn sm" onClick={() => open(<LogTouch t={t} />)}><Icon n="edit" s={14} /> Log a touch</button></div></div>
      <div className="card-b list">
        {list.map((a, i) => (
          <div className="row" key={i}>
            <div className="aic"><Icon n={icon[a.kind]} s={15} /></div>
            <div style={{ minWidth: 0 }}><div className="t">{a.text}</div><div className="s">{a.who} · {fmt(new Date(a.at), { month: 'short', day: 'numeric' })}</div></div>
          </div>
        ))}
      </div>
    </div>
  )
}
