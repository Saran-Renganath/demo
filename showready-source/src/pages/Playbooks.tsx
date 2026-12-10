import { Icon } from '../lib/icons'
import { Play, PLAYS } from '../lib/plays'
import { useStore } from '../lib/store'
import { PORTFOLIO } from '../lib/types'
import { ModalHead, useModal } from '../components/ui'

function PlayDetail({ p }: { p: Play }) {
  const { get, accounts } = useStore()
  const { close } = useModal()
  const sample = accounts.find(a => a.signals.some(s => s.play === p.id)) || get('maple')!
  const e = p.email(sample, PORTFOLIO.csm.name)
  const live = accounts.filter(a => a.signals.some(s => s.play === p.id)).length
  return (
    <>
      <ModalHead eyebrow="Playbook" title={p.name} sub={p.goal}
        icon={<div style={{ width: 38, height: 38, borderRadius: 10, display: 'grid', placeItems: 'center', background: p.tone[0], color: p.tone[1], flex: 'none' }}><Icon n={p.icon} s={19} /></div>} />
      <div className="modal-b">
        <div className="grid g2" style={{ marginBottom: 14 }}>
          <div style={{ background: 'var(--sand)', borderRadius: 10, padding: 12 }}><div className="small muted">Trigger</div><div className="small" style={{ fontWeight: 500, marginTop: 2 }}>{p.trigger}</div></div>
          <div style={{ background: 'var(--sand)', borderRadius: 10, padding: 12 }}><div className="small muted">Success metric</div><div className="small" style={{ fontWeight: 500, marginTop: 2 }}>{p.metric}</div></div>
        </div>
        <div className="eyebrow">Steps</div>
        <div className="steps">{p.steps.map(s => <div key={s}>{s}</div>)}</div>
        <div className="eyebrow" style={{ marginBottom: 6 }}>Template, filled for {sample.name}</div>
        <div className="mail"><div className="mh"><span>To</span><div>{e.to}</div><span>Subject</span><div style={{ fontWeight: 500 }}>{e.subject}</div></div>
          <div style={{ padding: 14, whiteSpace: 'pre-wrap', fontSize: 13.5, lineHeight: 1.55 }}>{e.body}</div></div>
      </div>
      <div className="modal-f"><span className="small muted" style={{ marginRight: 'auto', alignSelf: 'center' }}>{live} accounts qualify right now</span>
        <a className="btn primary" href="#/radar" onClick={close}>See qualifying accounts</a></div>
    </>
  )
}

export function Playbooks() {
  const { open } = useModal()
  const { accounts } = useStore()
  return (
    <>
      <div className="page-head"><div><h1>Playbooks</h1><p>Repeatable plays for onboarding, champions, training and renewal. Each one has a trigger, steps, a template and a metric.</p></div></div>
      <div className="grid play-grid" data-tour="plays">
        {PLAYS.map(p => {
          const live = accounts.filter(a => a.signals.some(s => s.play === p.id)).length
          return (
            <div key={p.id} className="card pbk" onClick={() => open(<PlayDetail p={p} />, true)}>
              <div className="top2"><div className="ic" style={{ background: p.tone[0], color: p.tone[1] }}><Icon n={p.icon} s={18} /></div><h4>{p.name}</h4></div>
              <p><b style={{ color: 'var(--ink2)', fontWeight: 500 }}>When:</b> {p.trigger}</p>
              <div className="st"><span><b>{live}</b> qualify now</span><span>{p.steps.length} steps</span><span title="Illustrative">Sample: {p.sample.result}</span></div>
            </div>
          )
        })}
      </div>
      <p className="small muted mt">Results shown on each card are illustrative targets for a pilot, not OTS data.</p>
    </>
  )
}
