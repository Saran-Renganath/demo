import { useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'
import { StoreProvider } from './lib/store'
import { ModalHost, useModal, useRoute } from './components/ui'
import { Shell } from './components/Shell'
import { Finale, TourOverlay, useTour, Welcome } from './components/Tour'
import { Today } from './pages/Today'
import { Portfolio } from './pages/Portfolio'
import { Account } from './pages/Account'
import { Radar } from './pages/Radar'
import { Playbooks } from './pages/Playbooks'
import { useStore } from './lib/store'

const TO = new URLSearchParams(location.search).get('to') || 'James'
const seen = () => { try { return !!localStorage.getItem('showready_welcomed') } catch { return false } }
const markSeen = () => { try { localStorage.setItem('showready_welcomed', '1') } catch { /* ignore */ } }

function App() {
  const [page, id, tab] = useRoute()
  const { get } = useStore()
  const { open, close } = useModal()
  const tour = useTour()
  const startTour = () => { close(); tour.start() }

  useEffect(() => { if (!seen()) { markSeen(); setTimeout(() => open(<Welcome to={TO} onTour={startTour} />), 300) } }, [])

  const label: Record<string, string> = { today: 'Today', portfolio: 'Portfolio', radar: 'Champion Radar', playbooks: 'Playbooks' }
  const crumbs = page === 'account'
    ? <><a href="#/portfolio">Portfolio</a><span>/</span><b>{get(id)?.name || 'Account'}</b></>
    : <><span>OTS Customer Success</span><span>/</span><b>{label[page] || 'Today'}</b></>

  return (
    <Shell route={page} crumbs={crumbs} onTour={startTour}>
      {page === 'portfolio' ? <Portfolio key={location.hash} />
        : page === 'account' ? <Account id={id} tab={tab} />
        : page === 'radar' ? <Radar />
        : page === 'playbooks' ? <Playbooks />
        : <Today />}
      <TourOverlay t={tour} onFinish={() => { go('today'); open(<Finale to={TO} />) }} />
    </Shell>
  )
}
const go = (p: string) => { location.hash = '#/' + p }

createRoot(document.getElementById('root')!).render(
  <StoreProvider><ModalHost><App /></ModalHost></StoreProvider>
)
