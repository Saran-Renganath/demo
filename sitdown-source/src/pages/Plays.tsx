import { Icon } from '../lib/icons'
import { PLAYS, Play } from '../lib/plays'
import { useStore } from '../lib/store'
import { Health, ModalHead, TeamCell, useModal } from '../components/ui'
import { PlayModal } from '../components/PlayModal'

export function Plays() {
  const { teams } = useStore()
  const { open } = useModal()
  const live = (p: Play) => teams.filter(t => t.signals.some(s => s.play === p.id))
  return (
    <>
      <div className="page-head">
        <div><h1>Plays</h1><p>{PLAYS.length} plays: five that keep teams, two that grow them. Each starts from a signal, sends one message and moves one number.</p></div>
      </div>
      <div className="grid play-grid" data-tour="plays">
        {PLAYS.map(p => {
          const ts = live(p)
          return (
            <div key={p.id} className="card pbk" onClick={() => open(<PlayDetail p={p} />, true)}>
              <div className="top2"><div className="pic" style={{ background: p.tone[0], color: p.tone[1] }}><Icon n={p.icon} s={18} /></div><h4>{p.name}</h4>
                {ts.length > 0 && <span className="badge b-accent nodot" style={{ marginLeft: 'auto' }}>{ts.length} now</span>}</div>
              <p><b>When:</b> {p.trigger}.</p>
              <p className="pwhy">{p.why}</p>
              <div className="st"><span>Moves <b>{p.metric.toLowerCase()}</b></span></div>
              <div className="st" style={{ borderTop: 'none', paddingTop: 0, marginTop: 0 }}><span>Sample result: <b>{p.sample.result}</b></span></div>
            </div>
          )
        })}
      </div>
    </>
  )
}

function PlayDetail({ p }: { p: Play }) {
  const { teams } = useStore()
  const { open } = useModal()
  const ts = teams.filter(t => t.signals.some(s => s.play === p.id))
  return (
    <>
      <ModalHead eyebrow="Play" title={p.name} sub={p.goal} icon={<div className="pic" style={{ background: p.tone[0], color: p.tone[1] }}><Icon n={p.icon} s={19} /></div>} />
      <div className="modal-b">
        <div className="why"><Icon n="spark" s={15} /><span><b>Why it works.</b> {p.why}</span></div>
        <div className="eyebrow" style={{ margin: '16px 0 6px' }}>Trigger</div><p>{p.trigger}.</p>
        <div className="eyebrow" style={{ margin: '16px 0 6px' }}>Steps</div>
        <div className="steps">{p.steps.map(s => <div key={s}>{s}</div>)}</div>
        <div className="eyebrow" style={{ margin: '6px 0 6px' }}>Teams this applies to right now</div>
        {ts.length === 0 && <p className="small muted">None this week.</p>}
        <div className="list">
          {ts.map(t => (
            <div className="row" key={t.id}>
              <TeamCell t={t} />
              <div className="r"><Health l={t.label} n={t.health} /><button className="btn sm accent" onClick={() => open(<PlayModal t={t} playId={p.id} signal={t.signals.find(s => s.play === p.id)} />, true)}>Run</button></div>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}
