import { createContext, useCallback, useContext, useEffect, useMemo, useState, ReactNode } from 'react'
import { Account, PORTFOLIO, Person } from './types'

export type Activity = { at: string; who: string; text: string; kind: 'play' | 'note' | 'system' | 'customer' }

type Saved = {
  plays: Record<string, string>              // `${accountId}:${playId}` -> ISO time run
  understudies: Record<string, Person>       // recorded by the CSM
  notes: Record<string, [string, string, string][]>
  activity: Record<string, Activity[]>
}

const KEY = 'showready_v1'
const load = (): Saved => {
  try { const v = localStorage.getItem(KEY); if (v) return JSON.parse(v) } catch { /* storage unavailable */ }
  return { plays: {}, understudies: {}, notes: {}, activity: {} }
}

type Ctx = {
  accounts: Account[]
  get: (id: string) => Account | undefined
  playRun: (acct: string, play: string) => string | undefined
  runPlay: (acct: string, play: string, label: string) => void
  setUnderstudy: (acct: string, p: Person) => void
  addNote: (acct: string, text: string) => void
  log: (acct: string, text: string, kind?: Activity['kind']) => void
  activity: (acct: string) => Activity[]
  toast: (m: string) => void
  toastMsg: string | null
  reset: () => void
}

const C = createContext<Ctx>(null as unknown as Ctx)
export const useStore = () => useContext(C)

/** Apply what the CSM has recorded on top of the engine's scored output. */
function applyOverrides(a: Account, s: Saved): Account {
  const us = s.understudies[a.id]
  const notes = [...(s.notes[a.id] || []), ...a.notes]
  if (!us || a.understudy) return { ...a, notes }
  const signals = a.signals.filter(x => x.type !== 'no_understudy')
  const health = Math.min(100, a.health + 14)
  const health_label = health >= 75 ? 'Healthy' : health >= 50 ? 'Watch' : 'At risk'
  return { ...a, understudy: us, signals, health, health_label, notes }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [saved, setSaved] = useState<Saved>(load)
  const [toastMsg, setToast] = useState<string | null>(null)
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(saved)) } catch { /* ignore */ } }, [saved])

  const accounts = useMemo(
    () => PORTFOLIO.accounts.map(a => applyOverrides(a, saved)).sort((x, y) => x.health - y.health),
    [saved])

  const toast = useCallback((m: string) => {
    setToast(m); window.clearTimeout((window as any).__t); (window as any).__t = window.setTimeout(() => setToast(null), 2600)
  }, [])

  const log = useCallback((acct: string, text: string, kind: Activity['kind'] = 'system') => {
    setSaved(s => ({ ...s, activity: { ...s.activity, [acct]: [{ at: new Date().toISOString(), who: PORTFOLIO.csm.name, text, kind }, ...(s.activity[acct] || [])] } }))
  }, [])

  const value: Ctx = {
    accounts,
    get: id => accounts.find(a => a.id === id),
    playRun: (acct, play) => saved.plays[`${acct}:${play}`],
    runPlay: (acct, play, label) => {
      setSaved(s => ({ ...s, plays: { ...s.plays, [`${acct}:${play}`]: new Date().toISOString() } }))
      log(acct, `Ran play: ${label}`, 'play')
    },
    setUnderstudy: (acct, p) => {
      setSaved(s => ({ ...s, understudies: { ...s.understudies, [acct]: p } }))
      log(acct, `Recorded ${p.name} (${p.role}) as understudy`, 'customer')
    },
    addNote: (acct, text) => {
      const d = new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
      setSaved(s => ({ ...s, notes: { ...s.notes, [acct]: [[PORTFOLIO.csm.name, text, d], ...(s.notes[acct] || [])] } }))
      log(acct, 'Added a Prompt Book note', 'note')
    },
    log,
    activity: acct => saved.activity[acct] || [],
    toast, toastMsg,
    reset: () => setSaved({ plays: {}, understudies: {}, notes: {}, activity: {} }),
  }
  return <C.Provider value={value}>{children}</C.Provider>
}
