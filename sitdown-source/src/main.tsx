import { useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'
import { StoreProvider, useStore } from './lib/store'
import { ModalHost, useModal, useRoute } from './components/ui'
import { Shell } from './components/Shell'
import { Finale, TourOverlay, useTour, Welcome } from './components/Tour'
import { Week } from './pages/Week'
import { Book } from './pages/Book'
import { Team } from './pages/Team'
import { Plays } from './pages/Plays'

const params = new URLSearchParams(location.search)
const TO = params.get('to')
const seen = () => { try { return !!localStorage.getItem('sitdown_welcomed') } catch { return false } }
const markSeen = () => { try { localStorage.setItem('sitdown_welcomed', '1') } catch { /* ignore */ } }

function App() {
  const [page, id, tab] = useRoute()
  const { get, saved, setHideSamples } = useStore()
  const { open, close } = useModal()
  const tour = useTour()
  const startTour = () => { close(); if (saved.hideSamples) setHideSamples(false); setTimeout(tour.start, 50) }

  useEffect(() => {
    if (params.get('tour') === '1') { setTimeout(startTour, 400); return }
    if (params.get('tour') !== '0' && !seen()) { markSeen(); setTimeout(() => open(<Welcome to={TO} onTour={startTour} />), 350) }
  }, [])

  const label: Record<string, string> = { week: 'This Week', book: 'Book', plays: 'Plays' }
  const crumbs = page === 'team'
    ? <><a href="#/book">Book</a><span>/</span><b>{get(id)?.name || 'Team'}</b></>
    : <><span>Strategic Client Success</span><span>/</span><b>{label[page] || 'This Week'}</b></>

  return (
    <Shell route={page} crumbs={crumbs} onTour={startTour}>
      {page === 'book' ? <Book key={location.hash} />
        : page === 'team' ? <Team id={id} tab={tab} />
        : page === 'plays' ? <Plays />
        : <Week />}
      <TourOverlay t={tour} onFinish={() => { location.hash = '#/week'; open(<Finale to={TO} />) }} />
    </Shell>
  )
}

createRoot(document.getElementById('root')!).render(
  <StoreProvider><ModalHost><App /></ModalHost></StoreProvider>
)
