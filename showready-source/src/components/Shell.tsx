import { ReactNode, useEffect, useState } from 'react'
import { Icon } from '../lib/icons'
import { useStore } from '../lib/store'
import { PORTFOLIO } from '../lib/types'
import { Av, go } from './ui'

const NAV = [
  { r: 'today', label: 'Today', icon: 'home' },
  { r: 'portfolio', label: 'Portfolio', icon: 'grid' },
  { r: 'radar', label: 'Champion Radar', icon: 'radar' },
  { r: 'playbooks', label: 'Playbooks', icon: 'book' },
]

export function Shell({ route, crumbs, children, onTour }: { route: string; crumbs: ReactNode; children: ReactNode; onTour: () => void }) {
  const { accounts, toastMsg, get } = useStore()
  const [logo, setLogo] = useState<string | null>(null)
  const [notif, setNotif] = useState(false)
  const [q, setQ] = useState('')
  const high = accounts.reduce((n, a) => n + a.signals.filter(s => s.severity === 'high').length, 0)

  useEffect(() => {
    const img = new Image()
    img.onload = () => img.naturalWidth >= 32 && setLogo(img.src)
    img.src = 'https://www.google.com/s2/favicons?sz=128&domain=onthestage.com'
  }, [])
  useEffect(() => { const f = () => setNotif(false); addEventListener('click', f); return () => removeEventListener('click', f) }, [])

  const hits = q.length > 1 ? accounts.filter(a => (a.name + a.show + a.lead.name).toLowerCase().includes(q.toLowerCase())).slice(0, 5) : []
  const feed = [get('pineridge'), get('stagnes'), get('riverbend')].filter(Boolean)

  return (
    <div className="app">
      <aside className="side">
        <div className="ws">
          <div className="ws-logo" style={logo ? { background: '#fff' } : undefined}>{logo ? <img src={logo} alt="" /> : 'OTS'}</div>
          <div><div className="ws-name">Showready</div><div className="ws-sub">OTS Customer Success</div></div>
        </div>
        <div className="nav-label">Workspace</div>
        <nav className="nav">
          {NAV.map(n => (
            <a key={n.r} href={'#/' + n.r} className={route === n.r || (route === 'account' && n.r === 'portfolio') ? 'on' : ''}>
              <Icon n={n.icon} s={17} />{n.label}
              {n.r === 'radar' && <span className="pill">{high}</span>}
            </a>
          ))}
        </nav>
        <div className="nav-label">Pinned accounts</div>
        <nav className="nav">
          {accounts.filter(a => a.health_label !== 'Healthy').slice(0, 4).map(a => (
            <a key={a.id} href={'#/account/' + a.id} className={location.hash.includes('/account/' + a.id) ? 'on' : ''}>
              <span style={{ width: 8, height: 8, borderRadius: 3, background: a.color, flex: 'none' }} />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.name}</span>
            </a>
          ))}
        </nav>
        <div className="side-foot">
          <button className="tour-btn" onClick={onTour}><Icon n="play" s={14} /> Take the 2 minute tour</button>
          <div className="me"><Av name={PORTFOLIO.csm.name} /><div><div style={{ fontWeight: 600, fontSize: 13 }}>{PORTFOLIO.csm.name}</div><div className="small muted">Customer Success Manager</div></div></div>
        </div>
      </aside>

      <div className="main">
        <header className="top">
          <div className="crumbs">{crumbs}</div>
          <div className="search" style={{ position: 'relative' }}>
            <Icon n="search" s={15} w={2} />
            <input placeholder="Search accounts, shows, contacts" value={q} onChange={e => setQ(e.target.value)} />
            <span className="kbd">⌘K</span>
            {hits.length > 0 && (
              <div className="pop open" style={{ top: 40, left: 0, right: 'auto', width: 320 }}>
                {hits.map(a => <div key={a.id} className="pi" style={{ cursor: 'pointer' }} onClick={() => { setQ(''); go('account/' + a.id) }}>
                  <div><div style={{ fontWeight: 500 }}>{a.name}</div><div className="s">{a.show} · {a.lead.name}</div></div></div>)}
              </div>
            )}
          </div>
          <div style={{ position: 'relative' }}>
            <button className="icon-btn" onClick={e => { e.stopPropagation(); setNotif(v => !v) }}><Icon n="bell" s={18} /><span className="dot" /></button>
            <div className={'pop' + (notif ? ' open' : '')}>
              <div className="ph">Alerts<span className="small muted" style={{ marginLeft: 'auto', fontWeight: 400 }}>from the scoring engine</span></div>
              {feed.map(a => a && a.signals[0] && (
                <div className="pi" key={a.id} style={{ cursor: 'pointer' }} onClick={() => go('account/' + a.id)}>
                  <div style={{ width: 8, height: 8, borderRadius: 3, background: a.color, marginTop: 6, flex: 'none' }} />
                  <div><div>{a.name}: {a.signals[0].title}</div><div className="s">{a.signals[0].detail}</div></div>
                </div>
              ))}
            </div>
          </div>
          <button className="icon-btn" onClick={onTour} title="Tour"><Icon n="help" s={18} /></button>
        </header>
        <div className="mobile-nav">
          {NAV.map(n => <a key={n.r} href={'#/' + n.r} className={route === n.r ? 'on' : ''}>{n.label}</a>)}
        </div>
        <main className="content">{children}</main>
        <div className="foot-note">Showready is a concept by Saran Renganath for the On The Stage customer success team. Accounts and figures are sample data. Not made by or affiliated with On The Stage.</div>
      </div>
      <div className={'toast' + (toastMsg ? ' show' : '')}><Icon n="check" s={16} w={2.5} /><span>{toastMsg}</span></div>
    </div>
  )
}
