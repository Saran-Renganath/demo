import { useRef, useState } from 'react'
import { Icon } from '../lib/icons'
import { useStore } from '../lib/store'
import { score } from '../lib/score'
import { TeamInput, pct } from '../lib/types'
import { Health, ModalHead, useModal } from './ui'

export const COLS = ['team', 'leader', 'market', 'agents', 'arr', 'renewal_in_days', 'transfers', 'answered', 'appointments', 'sitdowns', 'closings', 'agents_with_sitdown', 'usual_sitdowns_per_agent', 'days_since_leader_call', 'plan', 'monthly_ad_spend'] as const
type Row = Record<(typeof COLS)[number], string>

const LABELS: Record<(typeof COLS)[number], string> = {
  team: 'Team name', leader: 'Team leader', market: 'Market', agents: 'Agents on the team', arr: 'Annual contract value ($)',
  renewal_in_days: 'Renews in (days)', transfers: 'AI live transfers, last 30 days', answered: 'Transfers answered',
  appointments: 'Appointments set', sitdowns: 'Sit-downs held', closings: 'Closings', agents_with_sitdown: 'Agents with a sit-down',
  usual_sitdowns_per_agent: 'Usual sit-downs per agent a month', days_since_leader_call: 'Days since you spoke with the leader',
  plan: 'Plan', monthly_ad_spend: 'Monthly ad spend ($)',
}
const EXAMPLE = 'Brookside Home Team,Jordan Lake,"Raleigh, NC",14,42000,75,120,104,80,52,8,14,3.2,9,Growing Team,5000\nOakmont Realty,Lena Brooks,"Columbus, OH",9,27000,40,70,38,30,17,2,6,2.4,25,Growing Team,3500'
const PALETTE = ['#2F5D8A', '#3F7A57', '#8A5A2B', '#5B4B8A', '#A14B2F', '#2D6E6E', '#7A3E5C', '#34506B']

export function parseCsv(text: string): string[][] {
  const out: string[][] = []; let row: string[] = []; let cell = ''; let q = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (q) { if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++ } else if (ch === '"') q = false; else cell += ch }
    else if (ch === '"') q = true
    else if (ch === ',') { row.push(cell.trim()); cell = '' }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cell.trim()); if (row.some(c => c)) out.push(row); row = []; cell = '' }
    else cell += ch
  }
  row.push(cell.trim()); if (row.some(c => c)) out.push(row)
  return out
}

const num = (s: string) => Number(String(s).replace(/[$,\s]/g, ''))
const PLANS = ['Solo', 'Growing Team', 'Complete'] as const
const toPlan = (s: string) => PLANS.find(p => p.toLowerCase().replace(/\s/g, '') === String(s || '').toLowerCase().replace(/\s/g, ''))

/** Turn one row of what the CSM knows into a team the engine can score. */
export function toInput(r: Row, i = 0): { team?: TeamInput; error?: string } {
  if (!r.team) return { error: 'Team name is missing' }
  const n = num(r.agents)
  if (!(n > 0)) return { error: `${r.team}: agents must be a number above 0` }
  const f = { transfers: num(r.transfers), answered: num(r.answered), appts: num(r.appointments), sitdowns: num(r.sitdowns), closings: num(r.closings) }
  for (const [k, v] of Object.entries(f)) if (!(v >= 0)) return { error: `${r.team}: ${k} must be a number` }
  if (f.answered > f.transfers) return { error: `${r.team}: answered can't be more than transfers` }
  const plan = toPlan(r.plan)
  if (r.plan && !plan) return { error: `${r.team}: plan must be Solo, Growing Team or Complete` }
  const ad = num(r.monthly_ad_spend)
  if (r.monthly_ad_spend && !(ad >= 0)) return { error: `${r.team}: monthly ad spend must be a number` }
  const usual = num(r.usual_sitdowns_per_agent) || f.sitdowns / n
  const spa = Math.round(f.sitdowns / n * 10) / 10
  return {
    team: {
      id: 'own-' + r.team.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Date.now().toString(36) + i,
      name: r.team, color: PALETTE[i % PALETTE.length], market: r.market || '',
      leader: { name: r.leader || 'Team leader', role: 'Team Leader' }, second_contact: null,
      agent_count: n, arr: num(r.arr) || 0, renewal_in: num(r.renewal_in_days) || 365, leader_touch: num(r.days_since_leader_call) || 0,
      avg_commission: 9000, history: [usual, usual, usual, usual, usual, spa],
      plan, ad_spend: ad > 0 ? ad : undefined,
      funnel: { conversations: Math.round(f.transfers * 4), ...f }, agents: [],
      active_agents: Math.min(n, num(r.agents_with_sitdown) || 0), commitments: [], best_moment: null, own: true,
    }
  }
}

function rowsFrom(text: string): Row[] {
  const g = parseCsv(text.trim()); if (!g.length) return []
  const head = g[0].map(h => h.toLowerCase().replace(/\s+/g, '_'))
  const hasHead = head.includes('team')
  const keys = hasHead ? head : [...COLS]
  return (hasHead ? g.slice(1) : g).map(cells => Object.fromEntries(COLS.map(k => [k, cells[keys.indexOf(k)] ?? ''])) as Row)
}

export function TeamsModal({ start = 'add' }: { start?: 'add' | 'bulk' | 'manage' }) {
  const [tab, setTab] = useState(start)
  return (
    <>
      <ModalHead eyebrow="Your teams" title="Bring your own book" sub="Add the teams you look after. Everything stays in this browser, nothing is sent anywhere." />
      <div className="modal-b" style={{ paddingTop: 12 }}>
        <div className="tabs">
          <button className={tab === 'add' ? 'on' : ''} onClick={() => setTab('add')}>Add one</button>
          <button className={tab === 'bulk' ? 'on' : ''} onClick={() => setTab('bulk')}>Bulk upload</button>
          <button className={tab === 'manage' ? 'on' : ''} onClick={() => setTab('manage')}>Manage</button>
        </div>
        {tab === 'add' ? <AddOne /> : tab === 'bulk' ? <Bulk /> : <Manage />}
      </div>
    </>
  )
}

function AddOne() {
  const { addTeams, toast } = useStore()
  const { close } = useModal()
  const [r, setR] = useState<Row>(Object.fromEntries(COLS.map(k => [k, ''])) as Row)
  const [err, setErr] = useState('')
  const res = toInput(r)
  const preview = res.team && r.transfers ? score(res.team) : null
  const save = () => {
    if (!res.team) return setErr(res.error || 'Check the fields')
    addTeams([res.team]); close(); toast(`${res.team.name} added to your book`); location.hash = '#/team/' + res.team.id
  }
  return (
    <>
      <div className="form-grid">
        {COLS.map(k => (
          <div className={'field' + (k === 'team' ? ' wide' : '')} key={k}>
            <label>{LABELS[k]}</label>
            {k === 'plan'
              ? <select value={r.plan} onChange={e => { setErr(''); setR({ ...r, plan: e.target.value }) }}>
                  <option value="">Not sure</option>{PLANS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              : <input value={r[k]} inputMode={['team', 'leader', 'market'].includes(k) ? 'text' : 'decimal'}
                  placeholder={k === 'team' ? 'For example, Brookside Home Team' : k === 'monthly_ad_spend' ? 'Optional' : ''} onChange={e => { setErr(''); setR({ ...r, [k]: e.target.value }) }} />}
          </div>
        ))}
      </div>
      {preview && <div className="callout info" style={{ marginTop: 4 }}><Icon n="info" s={18} /><div className="small">Scored as you type: <Health l={preview.label} n={preview.health} /> · {preview.funnel.transfers ? `pickup ${pct(preview.pickup)}` : 'no live transfers'} · {preview.spa.toFixed(1)} sit-downs per agent</div></div>}
      {err && <div className="callout risk mt8"><Icon n="warn" s={18} /><div className="small">{err}</div></div>}
      <div className="modal-actions"><button className="btn accent" onClick={save}><Icon n="plus" s={15} /> Add team</button></div>
    </>
  )
}

function Bulk() {
  const { addTeams, toast } = useStore()
  const { close } = useModal()
  const [text, setText] = useState('')
  const file = useRef<HTMLInputElement>(null)
  const rows = rowsFrom(text)
  const parsed = rows.map((r, i) => toInput(r, i))
  const good = parsed.filter(p => p.team).map(p => p.team!)
  const bad = parsed.filter(p => p.error)
  const template = () => {
    const blob = new Blob([COLS.join(',') + '\n' + EXAMPLE + '\n'], { type: 'text/csv' })
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'sit-down-teams-template.csv'; a.click()
  }
  return (
    <>
      <div className="drop" onClick={() => file.current?.click()} onDragOver={e => e.preventDefault()}
        onDrop={e => { e.preventDefault(); const f = e.dataTransfer.files[0]; f && f.text().then(setText) }}>
        <Icon n="upload" s={26} />
        <div style={{ fontWeight: 600, marginTop: 6 }}>Drop a CSV here, or click to choose one</div>
        <div className="small muted">One row per team. A header row is optional.</div>
        <input ref={file} type="file" accept=".csv,text/csv" hidden onChange={e => { const f = e.target.files?.[0]; f && f.text().then(setText) }} />
      </div>
      <div className="field mt">
        <label>Or paste rows</label>
        <textarea className="paste" rows={4} value={text} onChange={e => setText(e.target.value)} placeholder={COLS.join(',')} />
      </div>
      <div className="row-btns">
        <button className="btn sm" onClick={template}><Icon n="download" s={14} /> Template</button>
        <button className="btn sm" onClick={() => setText(COLS.join(',') + '\n' + EXAMPLE)}>Paste two example rows</button>
      </div>
      {rows.length > 0 && (
        <div className="card mt" style={{ overflow: 'auto' }}>
          <table className="tight">
            <thead><tr><th>Team</th><th>Agents</th><th>Pickup</th><th>Sit-downs per agent</th><th>Health</th></tr></thead>
            <tbody>{good.map(t => { const s = score(t); return <tr key={t.id}><td>{t.name}</td><td>{t.agent_count}</td><td>{pct(s.pickup)}</td><td>{s.spa.toFixed(1)}</td><td><Health l={s.label} n={s.health} /></td></tr> })}</tbody>
          </table>
        </div>
      )}
      {bad.length > 0 && <div className="callout warn mt8"><Icon n="warn" s={18} /><div className="small">{bad.map(b => <div key={b.error}>{b.error}</div>)}</div></div>}
      <div className="modal-actions">
        <button className="btn accent" disabled={!good.length} onClick={() => { addTeams(good); close(); toast(`${good.length} team${good.length === 1 ? '' : 's'} added to your book`); location.hash = '#/book' }}>
          <Icon n="plus" s={15} /> Add {good.length || ''} team{good.length === 1 ? '' : 's'}
        </button>
      </div>
    </>
  )
}

function Manage() {
  const { saved, setCsm, setHideSamples, removeOwn, clearOwn, reset, toast } = useStore()
  const [name, setName] = useState(saved.csm)
  const csv = () => [COLS.join(','), ...saved.own.map(t => [t.name, t.leader.name, `"${t.market}"`, t.agent_count, t.arr, t.renewal_in, t.funnel.transfers, t.funnel.answered, t.funnel.appts, t.funnel.sitdowns, t.funnel.closings, t.active_agents ?? 0, t.history[0], t.leader_touch, t.plan || '', t.ad_spend || ''].join(','))].join('\n')
  return (
    <>
      <div className="field"><label>Your name</label>
        <div style={{ display: 'flex', gap: 8 }}><input style={{ flex: 1 }} value={name} onChange={e => setName(e.target.value)} />
          <button className="btn" onClick={() => { setCsm(name.trim()); toast('Name saved') }}>Save</button></div></div>
      <div className="kv"><div className="k"><Icon n="grid" s={15} /> Sample teams</div><div className="v">{saved.hideSamples ? 'Hidden' : '12 sample teams showing'}</div>
        <button className="btn sm" onClick={() => setHideSamples(!saved.hideSamples)}>{saved.hideSamples ? 'Bring them back' : 'Hide them'}</button></div>
      <div className="kv"><div className="k"><Icon n="users" s={15} /> Your teams</div><div className="v">{saved.own.length || 'None yet'}</div>
        <div style={{ display: 'flex', gap: 6 }}>
          {saved.own.length > 0 && <button className="btn sm" onClick={() => { navigator.clipboard?.writeText(csv()); toast('Your teams copied as CSV') }}><Icon n="download" s={14} /> Copy CSV</button>}
          {saved.own.length > 0 && <button className="btn sm" onClick={() => { clearOwn(); toast('Your teams removed') }}>Remove all</button>}
        </div></div>
      {saved.own.map(t => (
        <div className="kv" key={t.id}><div className="k"><span className="sq" style={{ background: t.color }} /> {t.name}</div><div className="v small muted">{t.agent_count} agents</div>
          <button className="btn sm ghost" onClick={() => removeOwn(t.id)} aria-label={'Remove ' + t.name}><Icon n="trash" s={14} /></button></div>
      ))}
      <div className="kv"><div className="k"><Icon n="refresh" s={15} /> Plays, promises and notes</div><div className="v small muted">Logged in this browser</div>
        <button className="btn sm" onClick={() => { reset(); toast('Activity cleared') }}>Clear</button></div>
    </>
  )
}
