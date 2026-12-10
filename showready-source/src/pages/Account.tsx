import { useState } from 'react'
import { Icon } from '../lib/icons'
import { first, playById } from '../lib/plays'
import { useStore } from '../lib/store'
import { Account as A, fmt, inDays, initials, money } from '../lib/types'
import { PlayModal } from '../components/PlayModal'
import { CurtainHero } from '../components/CurtainClock'
import { Av, Empty, go, Health, ModalHead, useModal } from '../components/ui'

const TABS = [['countdown', 'Countdown'], ['promptbook', 'Prompt Book'], ['training', 'Training'], ['activity', 'Activity']] as const
const CSM_PLAY: Record<string, string> = { readiness: 'readiness_check', onsale_check: 'readiness_check', kickoff: 'refresher', recap: 'season_recap' }

export function Account({ id, tab }: { id: string; tab?: string }) {
  const { get } = useStore()
  const a = get(id)
  if (!a) return <Empty icon="grid" title="Account not found" sub="It may have been removed from your portfolio." />
  const t = TABS.some(x => x[0] === tab) ? tab! : 'countdown'
  return (
    <>
      <a className="btn ghost sm" href="#/portfolio" style={{ marginBottom: 12, marginLeft: -8 }}><Icon n="back" s={15} /> Portfolio</a>
      <Header a={a} />
      <div className="tabs mt" data-tour="tabs">
        {TABS.map(([k, l]) => <button key={k} className={t === k ? 'on' : ''} onClick={() => go(`account/${a.id}/${k}`)}>{l}</button>)}
      </div>
      {t === 'countdown' && <Countdown a={a} />}
      {t === 'promptbook' && <PromptBook a={a} />}
      {t === 'training' && <Training a={a} />}
      {t === 'activity' && <ActivityTab a={a} />}
    </>
  )
}

function Header({ a }: { a: A }) {
  const { open } = useModal()
  const { playRun } = useStore()
  return (
    <div className="card" data-tour="acctHead">
      <div className="ahead">
        <div className="lg" style={{ background: a.color }}>{initials(a.name)}</div>
        <div>
          <h1>{a.name}</h1>
          <div className="facts">
            <span>{a.segment}</span><span>{a.city}</span><span>{a.seasons} seasons on OTS</span>
            <span>{a.tickets_ly.toLocaleString('en-US')} tickets last 12 months</span><span>Renews in {a.renewal_in} days</span>
          </div>
        </div>
        <div className="health"><b style={{ color: a.health_label === 'Healthy' ? 'var(--green)' : a.health_label === 'Watch' ? 'var(--amber)' : 'var(--red)' }}>{a.health}</b><Health l={a.health_label} /></div>
      </div>
      {a.signals.length > 0 && (
        <div style={{ borderTop: '1px solid var(--line)' }}>
          {a.signals.map(s => {
            const p = playById(s.play); const done = playRun(a.id, s.play)
            return (
              <div key={s.type} className="sig sig3">
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}><span className={'badge ' + (s.severity === 'high' ? 'b-red' : 'b-amber')}>{s.severity === 'high' ? 'High' : 'Medium'}</span><b style={{ fontWeight: 600 }}>{s.title}</b></div>
                <div className="small muted">{s.detail}</div>
                {done ? <span className="badge b-green">{p.name} done</span>
                  : <button className="btn sm" onClick={() => open(<PlayModal a={a} playId={s.play} signal={s} />, true)}><Icon n={p.icon} s={14} /> {p.name}</button>}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

function Countdown({ a }: { a: A }) {
  const { open } = useModal()
  const { playRun } = useStore()
  const gap = a.readiness - a.expected
  return (
    <>
    <CurtainHero a={a} />
    <div className="grid g-main mt">
      <div className="card" data-tour="timeline" style={{ overflow: 'hidden' }}>
        <div className="card-h"><h3>{a.show}</h3><span className="sub">Opens {fmt(inDays(a.opening_in), { weekday: 'long', month: 'long', day: 'numeric' })}</span>
          <div className="r"><span className="chip"><span style={{ width: 8, height: 8, borderRadius: 3, background: 'var(--accent)' }} /> CSM touchpoint</span></div></div>
        <div className="tl" style={{ padding: '10px 0' }}>
          <div className="tl-line" />
          {a.milestones.map(m => {
            const play = CSM_PLAY[m.id]
            const cls = m.kind === 'csm' ? 'csm' : m.status === 'done' ? 'ok' : m.status === 'late' ? 'late' : m.status === 'due' ? 'now' : ''
            const ran = play && playRun(a.id, play)
            return (
              <div key={m.id} className={'tl-row ' + cls + (m.kind === 'csm' && m.status === 'done' ? ' ok' : '')}>
                <div className="when"><b>{m.t === 0 ? 'Opening' : m.t > 0 ? `T-${m.t}` : `T+${-m.t}`}</b>{fmt(inDays(a.opening_in - m.t))}</div>
                <div className="nd" />
                <div>
                  <div className="tt">{m.name}</div>
                  <div className="td">{m.kind === 'csm' ? 'You' : m.kind === 'event' ? `${a.performances} performances · ${a.seats} seats` : m.id === 'seating' || m.id === 'pricing' ? a.lead.name : m.id === 'fundraiser' ? a.finance.name : a.understudy?.name || a.lead.name}</div>
                </div>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  {m.status === 'done' && <span className="badge b-green">Done</span>}
                  {m.status === 'late' && <span className="badge b-red">Late</span>}
                  {m.status === 'due' && <span className="badge b-amber">Due today</span>}
                  {m.status === 'upcoming' && m.kind !== 'csm' && <span className="badge b-grey">Upcoming</span>}
                  {m.kind === 'csm' && m.status !== 'done' && play && (ran ? <span className="badge b-green">Sent</span>
                    : <button className="btn sm" onClick={() => open(<PlayModal a={a} playId={play} />, true)}>Prepare</button>)}
                  {m.id === 'seating' && m.status === 'late' && !playRun(a.id, 'seating_concierge') &&
                    <button className="btn sm accent" onClick={() => open(<PlayModal a={a} playId="seating_concierge" />, true)}>Offer concierge</button>}
                </div>
              </div>
            )
          })}
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="card"><div className="card-h"><h3>Show readiness</h3></div>
          <div className="card-b">
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}><span style={{ fontSize: 34, fontWeight: 700, letterSpacing: '-.03em' }}>{a.readiness}%</span><span className={gap < 0 ? 'down' : 'up'}>{gap === 0 ? 'On plan' : (gap > 0 ? '+' : '') + gap + ' vs plan'}</span></div>
            <div className={'bar mt8 ' + (gap <= -10 ? 'red' : '')} style={{ position: 'relative', overflow: 'visible' }}><i style={{ width: Math.max(2, a.readiness) + '%' }} /><span className="bm" style={{ position: 'absolute', top: -3, width: 2, height: 12, background: 'var(--ink)', left: a.expected + '%', opacity: .55 }} /></div>
            <p className="small muted mt8">Plan at T-{a.opening_in}: {a.expected}% of customer milestones done. Counted from 8 customer milestones, CSM touchpoints excluded.</p>
          </div></div>
        <div className="card"><div className="card-h"><h3>This production</h3></div>
          <div className="card-b">
            <div className="kv"><div className="k"><Icon n="cal" s={15} />Opening</div><div className="v">{fmt(inDays(a.opening_in), { weekday: 'short', month: 'short', day: 'numeric' })}</div><div /></div>
            <div className="kv"><div className="k"><Icon n="ticket" s={15} />Run</div><div className="v">{a.performances} performances</div><div /></div>
            <div className="kv"><div className="k"><Icon n="seat" s={15} />House</div><div className="v">{a.seats} seats</div><div /></div>
            <div className="kv"><div className="k"><Icon n="users" s={15} />Crew trained</div><div className="v">{a.crew.length ? a.crew_pct + '%' : 'No crew yet'}</div><div /></div>
          </div></div>
      </div>
    </div>
    </>
  )
}

function UnderstudyForm({ a }: { a: A }) {
  const { setUnderstudy, toast } = useStore()
  const { close } = useModal()
  const [name, setName] = useState(a.crew.find(c => /stage manager|assistant|manager/i.test(c.role))?.name || '')
  const [role, setRole] = useState(a.crew.find(c => c.name === name)?.role || '')
  return (
    <>
      <ModalHead title="Record understudy" sub={`Who takes over ${a.name} if ${first(a.lead.name)} is unavailable or leaves.`} />
      <div className="modal-b">
        {a.crew.length > 0 && <div style={{ marginBottom: 12 }}>
          <div className="small muted" style={{ marginBottom: 6 }}>Suggested from their crew</div>
          {a.crew.filter(c => c.name !== a.lead.name).slice(0, 3).map(c => (
            <div key={c.name} className={'opt' + (name === c.name ? ' sel' : '')} onClick={() => { setName(c.name); setRole(c.role) }}>
              <Av name={c.name} /><div><div style={{ fontWeight: 600 }}>{c.name}</div><div className="small muted">{c.role} · {c.done}/{c.total} lessons</div></div><span className="radio" />
            </div>
          ))}
        </div>}
        <div className="grid g2"><div className="field"><label>Name</label><input value={name} onChange={e => setName(e.target.value)} /></div><div className="field"><label>Role</label><input value={role} onChange={e => setRole(e.target.value)} /></div></div>
      </div>
      <div className="modal-f"><button className="btn" onClick={close}>Cancel</button>
        <button className="btn accent" disabled={!name} onClick={() => { setUnderstudy(a.id, { name, role: role || 'Understudy' }); close(); toast(`${name} recorded as understudy. Health updated.`) }}>Save understudy</button></div>
    </>
  )
}

function PromptBook({ a }: { a: A }) {
  const { open } = useModal()
  const { addNote, toast } = useStore()
  const [note, setNote] = useState('')
  const last = a.history[0]
  return (
    <div className="grid g-main">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="card" data-tour="people">
          <div className="card-h"><h3>Company</h3><span className="sub">Who runs this account</span></div>
          <div className="card-b" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="person"><Av name={a.lead.name} size={40} /><div><div className="nm">{a.lead.name} <span className="badge b-accent nodot" style={{ marginLeft: 4 }}>Lead</span>{a.email_bounced && <span className="badge b-red nodot" style={{ marginLeft: 4 }}>Email bouncing</span>}</div><div className="rl">{a.lead.role}{a.school_year_end_in !== null && a.school_year_end_in <= 60 ? ` · school year ends in ${a.school_year_end_in} days` : ''}</div></div><div className="r small muted hide-m">{a.lead.email}</div></div>
            {a.understudy
              ? <div className="person"><Av name={a.understudy.name} size={40} /><div><div className="nm">{a.understudy.name} <span className="badge b-blue nodot" style={{ marginLeft: 4 }}>Understudy</span></div><div className="rl">{a.understudy.role}</div></div></div>
              : <div className="person empty"><div className="av lg">?</div><div><div className="nm">No understudy</div><div className="rl">{/^open role/i.test(a.lead.name) ? 'No lead in place. Find the new owner before the show' : `If ${first(a.lead.name)} leaves, nobody else knows this account`}</div></div>
                <div className="r" style={{ display: 'flex', gap: 6 }}><button className="btn sm" onClick={() => open(<PlayModal a={a} playId="understudy_ask" />, true)}>Ask for one</button><button className="btn sm accent" onClick={() => open(<UnderstudyForm a={a} />)}>Record</button></div></div>}
            <div className="person"><Av name={a.finance.name} size={40} /><div><div className="nm">{a.finance.name} <span className="badge b-grey nodot" style={{ marginLeft: 4 }}>Finance</span></div><div className="rl">{a.finance.role}</div></div></div>
          </div>
        </div>
        <div className="card" data-tour="howruns">
          <div className="card-h"><h3>How this account runs</h3><span className="sub">Kept current from product events</span>
            <div className="r"><button className="btn sm" onClick={() => { toast(`Handover pack sent to ${a.understudy?.name || a.finance.name}`) }}><Icon n="refresh" s={14} /> Send handover pack</button></div></div>
          <div className="card-b">
            <div className="kv"><div className="k"><Icon n="seat" s={15} />Venue</div><div className="v">{a.seats} seats · chart saved from {last ? last[0] : 'setup'}</div><div className="src">Auto</div></div>
            <div className="kv"><div className="k"><Icon n="ticket" s={15} />Typical run</div><div className="v">{a.performances} performances · {Math.round(a.tickets_ly / Math.max(1, a.history.length)).toLocaleString('en-US')} tickets per show</div><div className="src">Auto</div></div>
            <div className="kv"><div className="k"><Icon n="dollar" s={15} />Fees</div><div className="v">Patron-paid at checkout</div><div className="src">Settings</div></div>
            <div className="kv"><div className="k"><Icon n="shield" s={15} />Payouts</div><div className="v">To {a.finance.role.toLowerCase()} ({a.finance.name})</div><div className="src">Settings</div></div>
            <div className="kv"><div className="k"><Icon n="heart" s={15} />Fundraising</div><div className="v">{money(a.raised_ly)} raised in the last 12 months</div><div className="src">Auto</div></div>
            <div className="kv"><div className="k"><Icon n="users" s={15} />Crew</div><div className="v">{a.crew.length ? `${a.crew.length} people or groups · ${a.crew_pct}% trained` : 'No crew recorded'}</div><div className="src">Training</div></div>
          </div>
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="card"><div className="card-h"><h3>Season history</h3></div>
          <div className="card-b" style={{ padding: 0 }}><table><thead><tr><th>Production</th><th>Tickets</th><th>Raised</th></tr></thead><tbody>
            {a.history.map(h => <tr key={h[0]}><td><div style={{ fontWeight: 500 }}>{h[0]}</div><div className="small muted">{h[1]}</div></td><td>{h[2].toLocaleString('en-US')}</td><td>{money(h[3])}</td></tr>)}
          </tbody></table></div></div>
        <div className="card" data-tour="notes"><div className="card-h"><h3>Notes</h3><span className="sub">Survive staff changes on both sides</span></div>
          <div className="card-b">
            <div className="list">
              {a.notes.map((n, i) => <div className="row" key={i} style={{ alignItems: 'flex-start' }}><Av name={n[0]} size={24} /><div><div className="small">{n[1]}</div><div className="s">{n[0]} · {n[2]}</div></div></div>)}
              {!a.notes.length && <div className="small muted">No notes yet.</div>}
            </div>
            <div className="note-in"><input placeholder="Add a note for whoever picks this up next" value={note} onChange={e => setNote(e.target.value)} onKeyDown={e => e.key === 'Enter' && note && (addNote(a.id, note), setNote(''))} /><button className="btn sm primary" disabled={!note} onClick={() => { addNote(a.id, note); setNote('') }}>Add</button></div>
          </div></div>
      </div>
    </div>
  )
}

function Training({ a }: { a: A }) {
  const { open } = useModal()
  const { log, toast } = useStore()
  return (
    <div className="grid g-main">
      <div className="card" data-tour="crew" style={{ overflow: 'auto' }}>
        <div className="card-h"><h3>Crew readiness</h3><span className="sub">{a.crew.length ? `${a.crew_pct}% of assigned lessons done` : 'No crew yet'}</span>
          <div className="r"><button className="btn sm" onClick={() => open(<PlayModal a={a} playId="crew_path" />, true)}><Icon n="ticket" s={14} /> Send crew path</button></div></div>
        {a.crew.length > 0 && <div className="m-list" style={{ padding: '12px 14px 2px' }}>
          {a.crew.map(c => (
            <div key={c.name} className="m-crew">
              <Av name={c.name} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 500 }}>{c.name}</div>
                <div className="small muted">{c.path} · {c.last_active === null ? 'never active' : c.last_active === 0 ? 'active today' : `active ${c.last_active}d ago`}</div>
                <div className="rb" style={{ marginTop: 6 }}><div className={'bar ' + (c.done === c.total ? 'green' : c.done === 0 ? 'red' : '')}><i style={{ width: Math.max(3, c.done / c.total * 100) + '%' }} /></div><b>{c.done}/{c.total}</b></div>
              </div>
              {c.done < c.total && <button className="btn sm" onClick={() => { log(a.id, `Nudged ${c.name} on ${c.path} path`); toast(`Reminder sent to ${c.name}`) }}>Nudge</button>}
            </div>
          ))}
        </div>}
        {a.crew.length ? (
          <table className="mt8 d-table"><thead><tr><th>Person</th><th>Path</th><th>Progress</th><th className="hide-m">Last active</th><th /></tr></thead><tbody>
            {a.crew.map(c => (
              <tr key={c.name}>
                <td><div style={{ display: 'flex', gap: 10, alignItems: 'center' }}><Av name={c.name} /><div><div style={{ fontWeight: 500 }}>{c.name}</div><div className="small muted">{c.role}</div></div></div></td>
                <td className="small">{c.path}</td>
                <td style={{ minWidth: 130 }}><div className="rb"><div className={'bar ' + (c.done === c.total ? 'green' : c.done === 0 ? 'red' : '')}><i style={{ width: Math.max(3, c.done / c.total * 100) + '%' }} /></div><b>{c.done}/{c.total}</b></div></td>
                <td className="hide-m small">{c.last_active === null ? <span className="down">Never</span> : c.last_active === 0 ? 'Today' : c.last_active + 'd ago'}</td>
                <td>{c.done < c.total && <button className="btn sm ghost" onClick={() => { log(a.id, `Nudged ${c.name} on ${c.path} path`); toast(`Reminder sent to ${c.name}`) }}>Nudge</button>}</td>
              </tr>
            ))}
          </tbody></table>
        ) : <Empty icon="users" title="No crew on this account" sub="Ask the lead who runs box office and the door on show night." />}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {a.break_days >= 60 && (
          <div className="callout info"><Icon n="refresh" s={18} /><div><b>Back after {a.break_days} days.</b> The product changed since their last show. Send the 6 minute refresher before T-21.
            <div className="acts"><button className="btn sm" onClick={() => open(<PlayModal a={a} playId="refresher" />, true)}>Send refresher</button></div></div></div>
        )}
        <div className="card"><div className="card-h"><h3>Training paths</h3><span className="sub">Assign by role</span></div>
          <div className="card-b"><div className="list">
            {[['Director', '4 lessons · 10 min'], ['Box office volunteer', '3 lessons · 9 min'], ['Treasurer', '3 lessons · 8 min'], ['Student stage manager', '4 lessons · 11 min']].map(([p, d]) => (
              <div className="row" key={p}><div><div className="t" style={{ fontSize: 13.5 }}>{p}</div><div className="s">{d}</div></div>
                <div className="r"><span className="small muted">{a.crew.filter(c => c.path === p).length} assigned</span><button className="btn sm ghost" onClick={() => { log(a.id, `Assigned ${p} path`); toast(`${p} path link copied for ${a.name}`) }}>Assign</button></div></div>
            ))}
          </div></div></div>
        <div className="card"><div className="card-h"><h3>Show-night kit</h3></div><div className="card-b small muted">
          Printable front-of-house card, a QR link to the 3 minute door video, and a practice show for the dress rehearsal.
          <div style={{ display: 'flex', gap: 8, marginTop: 10 }}><button className="btn sm" onClick={() => toast('Show-night card PDF ready')}>Card PDF</button><button className="btn sm" onClick={() => { log(a.id, 'Set up practice show for dress rehearsal'); toast('Practice show scheduled for T-3') }}>Practice show</button></div>
        </div></div>
      </div>
    </div>
  )
}

function ActivityTab({ a }: { a: A }) {
  const { activity } = useStore()
  const mine = activity(a.id).map(x => ({ when: new Date(x.at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }), who: x.who, text: x.text, kind: x.kind }))
  const seeded = [
    ...a.notes.map(n => ({ when: n[2], who: n[0], text: 'Note: ' + n[1], kind: 'note' })),
    { when: `${a.last_login === 0 ? 'Today' : a.last_login + ' days ago'}`, who: a.lead.name, text: 'Last login to OTS', kind: 'customer' },
    { when: 'Scored nightly', who: 'Scoring engine', text: `Health ${a.health} (${a.health_label}) · ${a.signals.length} open signals`, kind: 'system' },
  ]
  const all = [...mine, ...seeded]
  return (
    <div className="card" style={{ maxWidth: 760 }}><div className="card-b"><div className="list">
      {all.map((x, i) => (
        <div className="row" key={i} style={{ alignItems: 'flex-start' }}>
          <div style={{ width: 28, height: 28, borderRadius: 8, display: 'grid', placeItems: 'center', background: x.kind === 'play' ? 'var(--accent-bg)' : x.kind === 'note' ? 'var(--sand)' : x.kind === 'customer' ? 'var(--blue-bg)' : 'var(--green-bg)', color: x.kind === 'play' ? 'var(--accent-d)' : x.kind === 'customer' ? 'var(--blue)' : x.kind === 'system' ? 'var(--green)' : 'var(--ink2)', flex: 'none' }}>
            <Icon n={x.kind === 'play' ? 'mail' : x.kind === 'note' ? 'note' : x.kind === 'customer' ? 'users' : 'spark'} s={14} />
          </div>
          <div><div style={{ fontSize: 13.5 }}>{x.text}</div><div className="s">{x.who} · {x.when}</div></div>
        </div>
      ))}
    </div></div></div>
  )
}
