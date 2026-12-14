import { useState } from 'react'
import { Icon } from '../lib/icons'
import { playById } from '../lib/plays'
import { useStore } from '../lib/store'
import { Signal, Team, fmt, inDays } from '../lib/types'
import { ModalHead, useModal } from './ui'

export function PlayModal({ t, playId, signal }: { t: Team; playId: string; signal?: Signal }) {
  const p = playById(playId)
  const { runPlay, toast, csm } = useStore()
  const { close } = useModal()
  const draft = p.email(t, csm)
  const [subject, setSubject] = useState(draft.subject)
  const [body, setBody] = useState(draft.body)
  const [checked, setChecked] = useState<number[]>([])
  const follow = fmt(inDays(p.followUp), { weekday: 'short', month: 'short', day: 'numeric' })

  const finish = (copy: boolean) => {
    if (copy) navigator.clipboard?.writeText(`Subject: ${subject}\n\n${body}`)
    runPlay(t.id, p.id, p.name, p.followUp, `Check ${p.metric.toLowerCase()} after the ${p.name.toLowerCase()}`)
    close()
    toast(`${copy ? 'Message copied. ' : ''}Logged, with a follow-up on ${follow}`)
  }

  return (
    <>
      <ModalHead eyebrow={`Play · ${t.name}`} title={p.name} sub={p.goal}
        icon={<div className="pic" style={{ background: p.tone[0], color: p.tone[1] }}><Icon n={p.icon} s={19} /></div>} />
      <div className="modal-b">
        {signal && (
          <div className={'callout ' + (signal.severity === 'positive' ? 'ok' : signal.severity === 'high' ? 'risk' : 'warn')} style={{ padding: '10px 12px', marginBottom: 10 }}>
            <Icon n={signal.severity === 'positive' ? 'star' : 'flag'} s={18} />
            <div className="small"><b>Why now: {signal.title}.</b> {signal.detail}.</div>
          </div>
        )}
        <div className="why"><Icon n="spark" s={15} /><span><b>Why it works.</b> {p.why}</span></div>
        <div className="eyebrow" style={{ margin: '16px 0 6px' }}>Steps</div>
        <div className="stepl">
          {p.steps.map((s, i) => (
            <label key={i} className={'stepline' + (checked.includes(i) ? ' done' : '')} onClick={() => setChecked(c => c.includes(i) ? c.filter(x => x !== i) : [...c, i])}>
              <span className="chk"><Icon n="check" s={12} w={3} /></span><span>{s}</span>
            </label>
          ))}
        </div>
        <div className="eyebrow" style={{ margin: '16px 0 6px' }}>Message to {t.leader.name} · edit freely</div>
        <div className="mail">
          <div className="mh">
            <span>To</span><div>{draft.to}, {t.leader.role}</div>
            <span>Subject</span><input className="subj" value={subject} onChange={e => setSubject(e.target.value)} />
          </div>
          <textarea value={body} onChange={e => setBody(e.target.value)} />
        </div>
        <div className="small muted mt8"><Icon n="cal" s={13} style={{ verticalAlign: '-2px' }} /> Logging this adds a promise to yourself: check the result on {follow}.</div>
      </div>
      <div className="modal-f">
        <span className="small muted metric">Moves: {p.metric}</span>
        <button className="btn" onClick={() => finish(false)}>Log only</button>
        <button className="btn accent" onClick={() => finish(true)}><Icon n="mail" s={15} /> Copy message and log</button>
      </div>
    </>
  )
}

/** Every touch ends with a next step and a date. No exceptions. */
export function LogTouch({ t }: { t: Team }) {
  const { logTouch, toast } = useStore()
  const { close } = useModal()
  const [what, setWhat] = useState('')
  const [leader, setLeader] = useState(true)
  const [next, setNext] = useState('')
  const [due, setDue] = useState(inDays(7).toISOString().slice(0, 10))
  const ok = what.trim() && next.trim() && due
  return (
    <>
      <ModalHead eyebrow={t.name} title="Log a touch" sub="Every conversation ends with a next step and a date. That's the only rule." />
      <div className="modal-b">
        <div className="field"><label>What happened</label>
          <textarea className="paste prose" rows={3} value={what} onChange={e => setWhat(e.target.value)} placeholder={`For example: 20 minutes with ${t.leader.name.split(' ')[0]} on who answers the live transfers`} /></div>
        <label className="toggle-line" onClick={() => setLeader(v => !v)}>
          <span className={'switch' + (leader ? ' on' : '')} /><span>This was with {t.leader.name}, the {t.leader.role.toLowerCase()}</span>
        </label>
        <div className="form-grid mt">
          <div className="field wide2"><label>Next step (required)</label><input value={next} onChange={e => setNext(e.target.value)} placeholder="What you'll do, in one line" /></div>
          <div className="field"><label>By when (required)</label><input type="date" value={due} onChange={e => setDue(e.target.value)} /></div>
        </div>
      </div>
      <div className="modal-f">
        {!ok && <span className="small muted metric">Add a next step and a date to save</span>}
        <button className="btn" onClick={close}>Cancel</button>
        <button className="btn accent" disabled={!ok} onClick={() => { logTouch(t.id, what.trim(), leader, next.trim(), new Date(due + 'T12:00:00').toISOString()); close(); toast('Logged, and the next step is on your list') }}>
          <Icon n="check" s={15} /> Save touch
        </button>
      </div>
    </>
  )
}
