import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { resolveCompletion } from '../shared/content/index.ts'
import { BADGES, computeStats, currentStreak, earnedBadges, EMPTY_PROGRESS, levelFor, mergeProgress, parseProgress, type Badge, type Completion, type Progress, type Stats } from '../shared/progress.ts'
import { unlockedBetween } from '../shared/train.ts'
import { api, ApiError, type Session } from './api.ts'
import { readJson, writeJson } from './storage.ts'

const GUEST = 'guest'
const storageKey = (owner: string) => `progress:${owner}`
const load = (owner: string) => parseProgress(readJson(storageKey(owner)))

export function today(): string {
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

/** Ce que rapporte une réussite. */
export interface Reward {
  xp: number
  badges: Badge[]
  /** Titre du nouveau niveau, si on vient d'en changer. */
  levelUp: string | null
  /** Pièces de train débloquées par ce niveau. */
  unlocked: string[]
}

export type AccountState = 'loading' | 'guest' | 'user' | 'unavailable'

interface Game {
  account: AccountState
  username: string | null
  progress: Progress
  stats: Stats
  level: ReturnType<typeof levelFor>
  streak: number
  badges: Set<string>
  /** Des réussites n'ont pas encore atteint le serveur. */
  unsaved: boolean
  complete: (completionId: string, flags: Pick<Completion, 'firstTry' | 'hint' | 'solution'>) => Reward
  signIn: (mode: 'login' | 'register', username: string, password: string) => Promise<void>
  signOut: () => Promise<void>
}

const GameContext = createContext<Game | null>(null)

export function useGame(): Game {
  const game = useContext(GameContext)
  if (!game) throw new Error('useGame doit être utilisé dans GameProvider')
  return game
}

export function GameProvider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<AccountState>('loading')
  const [username, setUsername] = useState<string | null>(null)
  const [progress, setProgress] = useState<Progress>(() => load(GUEST))
  const [unsaved, setUnsaved] = useState(false)
  // Lus par des fonctions asynchrones, qui ont besoin de la valeur du moment.
  const current = useRef({ owner: GUEST, progress })

  /** La copie locale est toujours écrite : elle rattrape un envoi raté au prochain passage. */
  const show = useCallback((owner: string, next: Progress) => {
    current.current = { owner, progress: next }
    writeJson(storageKey(owner), next)
    setProgress(next)
  }, [])

  const push = useCallback(
    async (owner: string, partial: Progress) => {
      try {
        const saved = await api.save(partial)
        if (current.current.owner !== owner) return
        show(owner, mergeProgress(saved.progress, current.current.progress))
        setUnsaved(false)
      } catch (error) {
        if (current.current.owner !== owner) return
        setUnsaved(true)
        if (error instanceof ApiError && error.status === 401) {
          // La copie locale du compte reste en place et sera envoyée à la reconnexion.
          setAccount('guest')
          setUsername(null)
          setUnsaved(false)
          show(GUEST, load(GUEST))
        }
      }
    },
    [show],
  )

  const enter = useCallback(
    async (session: Session, extra: Progress) => {
      const owner = session.user.username
      const local = mergeProgress(load(owner), extra)
      show(owner, mergeProgress(session.progress, local))
      setUsername(owner)
      setAccount('user')
      const known = new Set(session.progress.completions.map((c) => c.id))
      const days = new Set(session.progress.days)
      if (local.completions.some((c) => !known.has(c.id)) || local.days.some((day) => !days.has(day))) await push(owner, local)
    },
    [push, show],
  )

  useEffect(() => {
    let cancelled = false
    api.me().then(
      (session) => {
        if (cancelled) return
        if (session.user) void enter(session, EMPTY_PROGRESS)
        else setAccount('guest')
      },
      () => !cancelled && setAccount('unavailable'),
    )
    return () => {
      cancelled = true
    }
  }, [enter])

  useEffect(() => {
    if (!unsaved) return
    const retry = () => void push(current.current.owner, current.current.progress)
    const timer = setInterval(retry, 30_000)
    window.addEventListener('online', retry)
    return () => {
      clearInterval(timer)
      window.removeEventListener('online', retry)
    }
  }, [unsaved, push])

  const complete = useCallback<Game['complete']>(
    (completionId, flags) => {
      const { owner, progress: before } = current.current
      const day = today()
      const entry = resolveCompletion(completionId)
      const isNew = entry !== null && !before.completions.some((c) => c.id === completionId)
      const addition: Progress = {
        completions: isNew ? [{ id: completionId, at: new Date().toISOString(), day: entry.type === 'daily' ? entry.day : day, ...flags }] : [],
        days: [day],
      }
      const after = mergeProgress(before, addition)
      show(owner, after)
      if (owner !== GUEST) void push(owner, addition)

      const xpBefore = computeStats(before).xp
      const xpAfter = computeStats(after).xp
      const had = earnedBadges(before)
      const has = earnedBadges(after)
      const level = levelFor(xpAfter)
      const previous = levelFor(xpBefore).number
      return {
        xp: xpAfter - xpBefore,
        badges: BADGES.filter((badge) => has.has(badge.id) && !had.has(badge.id)),
        levelUp: level.number > previous ? level.title : null,
        unlocked: unlockedBetween(previous, level.number),
      }
    },
    [push, show],
  )

  const signIn = useCallback<Game['signIn']>(
    async (mode, name, password) => {
      const session = await api[mode](name, password)
      // Ce qui a été réussi sans compte rejoint le compte.
      const guest = load(GUEST)
      writeJson(storageKey(GUEST), EMPTY_PROGRESS)
      await enter(session, guest)
    },
    [enter],
  )

  const signOut = useCallback(async () => {
    await api.logout()
    setAccount('guest')
    setUsername(null)
    setUnsaved(false)
    show(GUEST, load(GUEST))
  }, [show])

  const game = useMemo<Game>(() => {
    const stats = computeStats(progress)
    return {
      account, username, progress, stats, unsaved, complete, signIn, signOut,
      level: levelFor(stats.xp),
      streak: currentStreak(progress.days, today()),
      badges: earnedBadges(progress),
    }
  }, [account, username, progress, unsaved, complete, signIn, signOut])

  return <GameContext value={game}>{children}</GameContext>
}
