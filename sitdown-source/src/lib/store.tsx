import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { BOOK, Commitment, Team, TeamInput, daysFrom, inDays } from './types'
import { score } from './score'

export type Activity = { at: string; who: string; text: string; kind: 'play' | 'touch' | 'promise' | 'system' }
export type SavedPromise = { id: string; text: string; dueIso: string }

type Saved = {
  csm: string
  own: TeamInput[]
  hideSamples: boolean
  promises: Record<string, SavedPromise[]>   // added by the CSM, per team
  closed: Record<string, string>             // promise id -> ISO time closed
  touches: Record<string, string>            // team id -> ISO time of last leader conversation logged here
  plays: Record<string, string>              // `${team}:${play}` -> ISO time run
  checks: Record<string, boolean>            // `${team}:${item}` manual readiness items
  activity: Record<string, Activity[]>
}

const KEY = 'sitdown_v1'
const EMPTY: Saved = { csm: BOOK.csm.name, own: [], hideSamples: false, promises: {}, closed: {}, touches: {}, plays: {}, checks: {}, activity: {} }
const load = (): Saved => {
  try { const v = localStorage.getItem(KEY); if (v) return { ...EMPTY, ...JSON.parse(v) } } catch { /* storage unavailable */ }
  return EMPTY
}

type Ctx = {
  saved: Saved
  teams: Team[]
  get: (id: string) => Team | undefined
  csm: string
  setCsm: (n: string) => void
  playRun: (team: string, play: string) => string | undefined
  runPlay: (team: string, play: string, label: string, followUp: number, promise: string) => void
  logTouch: (team: string, what: string, withLeader: boolean, next: string, dueIso: string) => void
  closePromise: (team: string, id: string, text: string) => void
  setCheck: (team: string, item: string, v: boolean) => void
  check: (team: string, item: string) => boolean
  activity: (team: string) => Activity[]
  addTeams: (t: TeamInput[]) => void
  removeOwn: (id: string) => void
  setHideSamples: (v: boolean) => void
  clearOwn: () => void
  reset: () => void
  toast: (m: string) => void
  toastMsg: string | null
}

const C = createContext<Ctx>(null as unknown as Ctx)
export const useStore = () => useContext(C)
const iso = () => new Date().toISOString()

/** Put what the CSM has recorded on top of the stored team, then score it. */
function apply(t: TeamInput, s: Saved): Team {
  const added: Commitment[] = (s.promises[t.id] || []).map(p => ({ id: p.id, text: p.text, due: daysFrom(p.dueIso), done: !!s.closed[p.id] }))
  const base = t.commitments.map(c => ({ ...c, done: c.done || !!s.closed[c.id] }))
  const touch = s.touches[t.id] ? Math.max(0, -daysFrom(s.touches[t.id])) : t.leader_touch
  return score({ ...t, commitments: [...added, ...base], leader_touch: touch })
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [saved, setSaved] = useState<Saved>(load)
  const [toastMsg, setToast] = useState<string | null>(null)
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(saved)) } catch { /* ignore */ } }, [saved])

  const teams = useMemo(() => {
    const src = [...(saved.hideSamples ? [] : BOOK.teams), ...saved.own]
    return src.map(t => apply(t, saved)).sort((a, b) => a.health - b.health)
  }, [saved])

  const toast = useCallback((m: string) => {
    setToast(m); window.clearTimeout((window as any).__t); (window as any).__t = window.setTimeout(() => setToast(null), 2800)
  }, [])

  const log = (s: Saved, team: string, text: string, kind: Activity['kind']): Saved =>
    ({ ...s, activity: { ...s.activity, [team]: [{ at: iso(), who: s.csm, text, kind }, ...(s.activity[team] || [])] } })

  const addPromise = (s: Saved, team: string, text: string, dueIso: string): Saved =>
    ({ ...s, promises: { ...s.promises, [team]: [{ id: `${team}-p${Date.now()}`, text, dueIso }, ...(s.promises[team] || [])] } })

  const value: Ctx = {
    saved, teams,
    get: id => teams.find(t => t.id === id),
    csm: saved.csm,
    setCsm: n => setSaved(s => ({ ...s, csm: n || BOOK.csm.name })),
    playRun: (team, play) => saved.plays[`${team}:${play}`],
    runPlay: (team, play, label, followUp, promise) => setSaved(s => {
      let n: Saved = { ...s, plays: { ...s.plays, [`${team}:${play}`]: iso() } }
      if (play === 'leader_sitdown' || play === 'value_review') n = { ...n, touches: { ...n.touches, [team]: iso() } }
      if (play === 'value_review') n = { ...n, checks: { ...n.checks, [`${team}:review_sent`]: true } }
      if (play === 'close_loop') {
        const t = teams.find(x => x.id === team)
        const late = t?.commitments.filter(c => !c.done && c.due < 0) || []
        n = { ...n, closed: { ...n.closed, ...Object.fromEntries(late.map(c => [c.id, iso()])) } }
      }
      n = log(n, team, `Ran play: ${label}`, 'play')
      return addPromise(n, team, promise, inDays(followUp).toISOString())
    }),
    logTouch: (team, what, withLeader, next, dueIso) => setSaved(s => {
      let n = withLeader ? { ...s, touches: { ...s.touches, [team]: iso() } } : s
      n = log(n, team, what, 'touch')
      n = log(n, team, `Next step: ${next}`, 'promise')
      return addPromise(n, team, next, dueIso)
    }),
    closePromise: (team, id, text) => setSaved(s => log({ ...s, closed: { ...s.closed, [id]: iso() } }, team, `Kept: ${text}`, 'promise')),
    setCheck: (team, item, v) => setSaved(s => ({ ...s, checks: { ...s.checks, [`${team}:${item}`]: v } })),
    check: (team, item) => !!saved.checks[`${team}:${item}`],
    activity: team => saved.activity[team] || [],
    addTeams: ts => setSaved(s => ({ ...s, own: [...s.own, ...ts] })),
    removeOwn: id => setSaved(s => ({ ...s, own: s.own.filter(t => t.id !== id) })),
    setHideSamples: v => setSaved(s => ({ ...s, hideSamples: v })),
    clearOwn: () => setSaved(s => ({ ...s, own: [] })),
    reset: () => setSaved(s => ({ ...EMPTY, csm: s.csm, own: s.own, hideSamples: s.hideSamples })),
    toast, toastMsg,
  }
  return <C.Provider value={value}>{children}</C.Provider>
}
