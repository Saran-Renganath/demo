import { ReactNode, useEffect, useRef, useState } from 'react'
import { Icon } from '../lib/icons'
import { useStore } from '../lib/store'
import { Av, go, useModal } from './ui'
import { TeamsModal } from './TeamsModal'

const NAV = [
  { r: 'week', label: 'This Week', icon: 'home' },
  { r: 'book', label: 'Book', icon: 'grid' },
  { r: 'plays', label: 'Plays', icon: 'book' },
]

export function Mark({ s = 30 }: { s?: number }) {
  return (
    <svg width={s} height={s} viewBox="0 0 32 32" aria-hidden>
      <rect width="32" height="32" rx="9" fill="#92140C" />
      <circle cx="12.5" cy="16" r="6.2" fill="none" stroke="#FFF8F0" strokeWidth="2.2" />
      <circle cx="19.5" cy="16" r="6.2" fill="none" stroke="#FFF8F0" strokeWidth="2.2" opacity=".75" />
      <path d="M16 10.9a6.2 6.2 0 0 1 0 10.2a6.2 6.2 0 0 1 0-10.2z" fill="#FFF8F0" />
    </svg>
  )
}

export function Shell({ route, crumbs, children, onTour }: { route: string; crumbs: ReactNode; children: ReactNode; onTour: () => void }) {
  const { teams, toastMsg, csm } = useStore()
  const { open } = useModal()
  const [logo, setLogo] = useState<string | null>(null)
  const [notif, setNotif] = useState(false)
  const [q, setQ] = useState('')
  const inp = useRef<HTMLInputElement>(null)

  const due = teams.flatMap(t => t.commitments.filter(c => !c.done && c.due <= 3).map(c => ({ t, c }))).sort((a, b) => a.c.due - b.c.due)
  const needs = teams.filter(t => t.label === 'Needs you')

  useEffect(() => {
    const img = new Image()
    img.onload = () => img.naturalWidth >= 32 && setLogo(img.src)
    img.src = 'https://www.google.com/s2/favicons?sz=128&domain=ylopo.com'
  }, [])
  useEffect(() => {
    const f = () => setNotif(false)
    const k = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); inp.current?.focus() } }
    addEventListener('click', f); addEventListener('keydown', k)
    return () => { removeEventListener('click', f); removeEventListener('keydown', k) }
  }, [])

  const hits = q.length > 1 ? teams.filter(t => (t.name + t.leader.name + t.market + t.agents.map(a => a.name).join(' ')).toLowerCase().includes(q.toLowerCase())).slice(0, 6) : []

  return (
    <div className="app">
      <aside className="side">
        <div className="brand"><Mark /><div className="lbl"><div className="bn">Sit-Down</div><div className="bs">Concept</div></div></div>
        <div className="ws">
          <div className="ws-logo">{logo ? <img src={logo} alt="" /> : 'Y'}</div>
          <div className="lbl" style={{ minWidth: 0 }}><div className="ws-name">Ylopo</div><div className="ws-sub">Strategic Client Success</div></div>
        </div>
        <nav className="nav">
          {NAV.map(n => (
            <a key={n.r} href={'#/' + n.r} title={n.label} className={route === n.r || (route === 'team' && n.r === 'book') ? 'on' : ''}>
              <Icon n={n.icon} s={17} /><span className="lbl">{n.label}</span>
              {n.r === 'week' && due.length > 0 && <span className="pill">{due.length}</span>}
            </a>
          ))}
        </nav>
        {needs.length > 0 && <>
          <div className="nav-label">Needs you</div>
          <nav className="nav">
            {needs.slice(0, 5).map(t => (
              <a key={t.id} href={'#/team/' + t.id} title={t.name} className={location.hash.includes('/team/' + t.id) ? 'on' : ''}>
                <span className="sq" style={{ background: t.color }} />
                <span className="ell lbl">{t.name}</span>
              </a>
            ))}
          </nav>
        </>}
        <div className="side-foot">
          <button className="side-btn" onClick={() => open(<TeamsModal />, true)}><Icon n="upload" s={15} /><span className="lbl">Your teams</span></button>
          <button className="side-btn" onClick={onTour}><Icon n="play" s={13} /><span className="lbl">The 2 minute story</span></button>
          <div className="me"><Av name={csm} /><div className="lbl" style={{ minWidth: 0 }}><div className="ell" style={{ fontWeight: 600, fontSize: 13 }}>{csm}</div><div className="ell small" style={{ opacity: .6 }}>Strategic CSM</div></div></div>
        </div>
      </aside>

      <div className="main">
        <header className="top">
          <div className="crumbs">{crumbs}</div>
          <div className="search" style={{ position: 'relative' }}>
            <Icon n="search" s={15} w={2} />
            <input ref={inp} placeholder="Search teams, leaders, agents" value={q} onChange={e => setQ(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && hits[0]) { setQ(''); go('team/' + hits[0].id) } if (e.key === 'Escape') setQ('') }} />
            <span className="kbd">⌘K</span>
            {hits.length > 0 && (
              <div className="pop open" style={{ top: 40, left: 0, right: 'auto', width: 340 }}>
                {hits.map(t => <div key={t.id} className="pi click" onClick={() => { setQ(''); go('team/' + t.id) }}>
                  <span className="sq" style={{ background: t.color, marginTop: 5 }} />
                  <div><div style={{ fontWeight: 500 }}>{t.name}</div><div className="s">{t.leader.name} · {t.market}</div></div></div>)}
              </div>
            )}
          </div>
          <div style={{ position: 'relative' }}>
            <button className="icon-btn" aria-label="Promises due" onClick={e => { e.stopPropagation(); setNotif(v => !v) }}><Icon n="bell" s={18} />{due.length > 0 && <span className="dot" />}</button>
            <div className={'pop' + (notif ? ' open' : '')} onClick={e => e.stopPropagation()}>
              <div className="ph">Promises due<span className="small muted" style={{ marginLeft: 'auto', fontWeight: 400 }}>next 3 days</span></div>
              {due.length === 0 && <div className="pi"><span className="muted">Nothing due. Every promise is on track.</span></div>}
              {due.slice(0, 6).map(({ t, c }) => (
                <div className="pi click" key={c.id} onClick={() => { setNotif(false); go('team/' + t.id) }}>
                  <span className="sq" style={{ background: t.color, marginTop: 5 }} />
                  <div><div>{c.text}</div><div className="s">{t.name} · {c.due < 0 ? `${-c.due} days late` : c.due === 0 ? 'due today' : `due in ${c.due} day${c.due === 1 ? '' : 's'}`}</div></div>
                </div>
              ))}
            </div>
          </div>
          <button className="icon-btn" onClick={onTour} aria-label="Play the story"><Icon n="help" s={18} /></button>
        </header>
        <div className="mobile-nav">
          {NAV.map(n => <a key={n.r} href={'#/' + n.r} className={route === n.r || (route === 'team' && n.r === 'book') ? 'on' : ''}>{n.label}</a>)}
          <button onClick={() => open(<TeamsModal />, true)}>Your teams</button>
        </div>
        <main className="content">{children}</main>
        <div className="foot-note">Sit-Down is a concept by Saran Renganath for Ylopo's strategic client success team. Teams, agents and figures are sample data unless you add your own. Not made by or affiliated with Ylopo.</div>
      </div>
      <div className={'toast' + (toastMsg ? ' show' : '')}><Icon n="check" s={16} w={2.5} /><span>{toastMsg}</span></div>
    </div>
  )
}
