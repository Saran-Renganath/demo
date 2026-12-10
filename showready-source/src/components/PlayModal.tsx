import { useState } from 'react'
import { Icon } from '../lib/icons'
import { playById } from '../lib/plays'
import { useStore } from '../lib/store'
import { Account, PORTFOLIO, Signal } from '../lib/types'
import { ModalHead, useModal } from './ui'

export function PlayModal({ a, playId, signal }: { a: Account; playId: string; signal?: Signal }) {
  const p = playById(playId)
  const { runPlay, toast } = useStore()
  const { close } = useModal()
  const draft = p.email(a, PORTFOLIO.csm.name)
  const [subject, setSubject] = useState(draft.subject)
  const [body, setBody] = useState(draft.body)
  const [checked, setChecked] = useState<number[]>([])

  const finish = (sent: boolean) => {
    runPlay(a.id, p.id, p.name)
    close()
    toast(sent ? `Email sent and logged to ${a.name}` : `Play logged to ${a.name}`)
  }

  return (
    <>
      <ModalHead eyebrow={`Play · ${a.name}`} title={p.name} sub={p.goal}
        icon={<div className="ic" style={{ width: 38, height: 38, borderRadius: 10, display: 'grid', placeItems: 'center', background: p.tone[0], color: p.tone[1], flex: 'none' }}><Icon n={p.icon} s={19} /></div>} />
      <div className="modal-b">
        {signal && (
          <div className={'callout ' + (signal.severity === 'high' ? 'risk' : 'warn')} style={{ padding: '10px 12px', marginBottom: 14 }}>
            <Icon n="warn" s={18} />
            <div className="small"><b>Why now: {signal.title}.</b> {signal.detail}.</div>
          </div>
        )}
        <div className="eyebrow" style={{ marginBottom: 6 }}>Steps</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 16 }}>
          {p.steps.map((s, i) => (
            <label key={i} className="stepline">
              <span className="chk" style={checked.includes(i) ? { background: 'var(--green)', borderColor: 'var(--green)' } : undefined}
                onClick={() => setChecked(c => c.includes(i) ? c.filter(x => x !== i) : [...c, i])}>
                <Icon n="check" s={12} w={3} style={{ color: '#fff', opacity: checked.includes(i) ? 1 : 0 }} />
              </span>
              <span style={checked.includes(i) ? { color: 'var(--muted)', textDecoration: 'line-through' } : undefined}>{s}</span>
            </label>
          ))}
        </div>
        <div className="eyebrow" style={{ marginBottom: 6 }}>Message preview · what the customer receives</div>
        <div className="mail">
          <div className="mh">
            <span>To</span><div>{draft.to}</div>
            <span>Subject</span><textarea className="subj" rows={1} value={subject} ref={el => { if (el) { el.style.height = '0'; el.style.height = el.scrollHeight + 'px' } }}
              onChange={e => { setSubject(e.target.value); e.target.style.height = '0'; e.target.style.height = e.target.scrollHeight + 'px' }} />
          </div>
          <textarea value={body} onChange={e => setBody(e.target.value)} />
        </div>
      </div>
      <div className="modal-f">
        <span className="small muted" style={{ marginRight: 'auto', alignSelf: 'center' }}>Success metric: {p.metric}</span>
        <button className="btn" onClick={() => finish(false)}>Log without email</button>
        <button className="btn accent" onClick={() => finish(true)}><Icon n="mail" s={15} /> Send and log</button>
      </div>
    </>
  )
}
