import { dayNumber, EXERCISES, LINES, resolveCompletion, type Exercise } from './content/index.ts'
import { CASES } from './content/cases.ts'
import { INVESTIGATION } from './content/investigation.ts'
import { QUESTIONS } from './content/reading.ts'
import { WORKSHOP } from './content/workshop.ts'

/** Ce que l'on sait d'un exercice réussi. L'XP et les badges s'en déduisent, ils ne sont jamais stockés. */
export interface Completion {
  /** Identifiant d'exercice, ou « jour:AAAA-MM-JJ:exercice » pour un défi du jour. */
  id: string
  /** Horodatage ISO. */
  at: string
  /** Jour local du joueur, AAAA-MM-JJ. */
  day: string
  firstTry: boolean
  hint: boolean
  solution: boolean
}

export interface Progress {
  completions: Completion[]
  /** Jours où au moins un exercice a été réussi, y compris en le refaisant. */
  days: string[]
}

export const EMPTY_PROGRESS: Progress = { completions: [], days: [] }

export const LINE_BONUS = 50
const BASE_XP = { 1: 10, 2: 20, 3: 30 } as const
const FIRST_TRY_BONUS = 5
/** Le train du jour compte double. */
export const DAILY_FACTOR = 2
/** « Devine le résultat » : du premier coup, ou après s'être trompé. */
export const QUESTION_XP = { first: 5, later: 2 }

export function maxXp(exercise: Exercise): number {
  return BASE_XP[exercise.difficulty] + FIRST_TRY_BONUS
}

export function xpFor(exercise: Exercise, flags: Pick<Completion, 'firstTry' | 'hint' | 'solution'>): number {
  const base = BASE_XP[exercise.difficulty]
  if (flags.solution) return base / 2
  return base + (flags.firstTry && !flags.hint ? FIRST_TRY_BONUS : 0)
}

export const LEVELS = [
  { xp: 0, title: 'Passager' },
  { xp: 60, title: 'Voyageur régulier' },
  { xp: 160, title: 'Contrôleur' },
  { xp: 320, title: 'Mécano' },
  { xp: 540, title: 'Conducteur' },
  { xp: 800, title: 'Aiguilleur' },
  { xp: 1050, title: 'Chef de gare' },
  { xp: 1300, title: 'Maître du réseau' },
  { xp: 1700, title: 'Légende du rail' },
]

export function levelFor(xp: number) {
  const index = LEVELS.findLastIndex((level) => xp >= level.xp)
  const current = LEVELS[index]
  const next = LEVELS[index + 1]
  return {
    number: index + 1,
    title: current.title,
    xp,
    next,
    /** Avancement vers le niveau suivant, de 0 à 1. */
    ratio: next ? (xp - current.xp) / (next.xp - current.xp) : 1,
  }
}

export interface Stats {
  xp: number
  /** Exercices durables réussis : lignes, atelier et enquêtes. */
  done: Set<string>
  /** Parmi eux, ceux des lignes. */
  network: number
  /** Questions de lecture réussies. */
  questions: Set<string>
  /** Jours où le train du jour a été réussi. */
  daily: Set<string>
  linesDone: string[]
  /** Réussites du premier coup, sans indice ni solution. */
  perfect: number
  bestDay: number
  bestStreak: number
}

export function computeStats(progress: Progress): Stats {
  const done = new Set<string>()
  const daily = new Set<string>()
  const questions = new Set<string>()
  const perDay = new Map<string, number>()
  let xp = 0
  let perfect = 0
  for (const completion of progress.completions) {
    const entry = resolveCompletion(completion.id)
    if (!entry) continue
    if (entry.type === 'question') {
      // Elles ne comptent ni comme exercices, ni pour les tampons de vitesse ou de sans-faute.
      if (!questions.has(completion.id)) xp += completion.firstTry ? QUESTION_XP.first : QUESTION_XP.later
      questions.add(completion.id)
      continue
    }
    const [seen, key] = entry.type === 'daily' ? [daily, entry.day] : [done, completion.id]
    if (seen.has(key)) continue
    seen.add(key)
    xp += xpFor(entry.exercise, completion) * (entry.type === 'daily' ? DAILY_FACTOR : 1)
    if (completion.firstTry && !completion.hint && !completion.solution) perfect++
    perDay.set(completion.day, (perDay.get(completion.day) ?? 0) + 1)
  }
  const linesDone = LINES.filter((line) => line.lessons.every((lesson) => lesson.exercises.every((exercise) => done.has(exercise.id)))).map((line) => line.id)
  xp += linesDone.length * LINE_BONUS
  const network = EXERCISES.filter((entry) => done.has(entry.exercise.id)).length
  return { xp, done, network, questions, daily, linesDone, perfect, bestDay: Math.max(0, ...perDay.values()), bestStreak: bestStreak(progress.days) }
}

function runs(days: string[]): { end: number; length: number }[] {
  const result: { end: number; length: number }[] = []
  for (const n of [...new Set(days)].map(dayNumber).sort((a, b) => a - b)) {
    const last = result.at(-1)
    if (last && n === last.end + 1) {
      last.end = n
      last.length++
    } else result.push({ end: n, length: 1 })
  }
  return result
}

function bestStreak(days: string[]): number {
  return Math.max(0, ...runs(days).map((run) => run.length))
}

/** Série en cours : elle tient encore si le dernier jour actif est hier. */
export function currentStreak(days: string[], today: string): number {
  const last = runs(days).at(-1)
  return last && dayNumber(today) - last.end <= 1 ? last.length : 0
}

export interface Badge {
  id: string
  title: string
  description: string
  /** Inscription courte au centre du tampon. */
  mark: string
  color: string
  earned: (stats: Stats) => boolean
}

const INK = '#0e4a55'

export const BADGES: Badge[] = [
  { id: 'depart', title: 'Premier départ', description: 'Réussir un premier exercice', mark: '1er', color: INK, earned: (s) => s.done.size >= 1 },
  { id: 'dix', title: 'Carnet de dix', description: 'Réussir 10 exercices', mark: '10', color: INK, earned: (s) => s.done.size >= 10 },
  { id: 'vingt-cinq', title: 'Grand voyageur', description: 'Réussir 25 exercices', mark: '25', color: INK, earned: (s) => s.done.size >= 25 },
  { id: 'tout', title: 'Réseau complet', description: 'Réussir tous les exercices du réseau', mark: '100%', color: INK, earned: (s) => s.network >= EXERCISES.length },
  { id: 'express', title: 'Train express', description: 'Réussir 8 nouveaux exercices le même jour', mark: '8/j', color: '#8a4b08', earned: (s) => s.bestDay >= 8 },
  { id: 'sans-faute', title: 'Pile à l’heure', description: 'Réussir 10 exercices du premier coup, sans aide', mark: '10×', color: '#8a4b08', earned: (s) => s.perfect >= 10 },
  { id: 'serie-3', title: 'Abonné', description: 'Pratiquer 3 jours de suite', mark: '3 j', color: '#8a4b08', earned: (s) => s.bestStreak >= 3 },
  { id: 'serie-7', title: 'Carte annuelle', description: 'Pratiquer 7 jours de suite', mark: '7 j', color: '#8a4b08', earned: (s) => s.bestStreak >= 7 },
  { id: 'jour-1', title: 'Premier du jour', description: 'Réussir un train du jour', mark: '×2', color: '#8a4b08', earned: (s) => s.daily.size >= 1 },
  { id: 'jour-10', title: 'Navetteur', description: 'Réussir 10 trains du jour', mark: '10 j', color: '#8a4b08', earned: (s) => s.daily.size >= 10 },
  { id: 'atelier', title: 'Chef d’atelier', description: 'Réparer toutes les requêtes de l’atelier', mark: 'OK', color: '#4a5560', earned: (s) => WORKSHOP.every((e) => s.done.has(e.id)) },
  { id: 'enquete', title: 'Fin limier', description: 'Résoudre l’affaire du train de nuit', mark: '?!', color: '#8b1e3f', earned: (s) => INVESTIGATION.every((e) => s.done.has(e.id)) },
  { id: 'affaires', title: 'Grand détective', description: 'Résoudre les affaires du faux contrôleur et de la Comète', mark: 'X', color: '#8b1e3f', earned: (s) => CASES.every((entry) => s.done.has(entry.exercise.id)) },
  { id: 'devine', title: 'Œil de lynx', description: 'Deviner les 20 résultats', mark: '20', color: '#1f5fae', earned: (s) => s.questions.size >= QUESTIONS.length },
  ...LINES.map((line) => ({
    id: `ligne-${line.id}`,
    title: `Terminus ligne ${line.number}`,
    description: `Terminer « ${line.title} »`,
    mark: `L${line.number}`,
    color: line.color,
    earned: (s: Stats) => s.linesDone.includes(line.id),
  })),
]

export function earnedBadges(progress: Progress): Set<string> {
  const stats = computeStats(progress)
  return new Set(BADGES.filter((badge) => badge.earned(stats)).map((badge) => badge.id))
}

/** Réunit deux progressions. Pour un même exercice, la première réussite l'emporte. */
export function mergeProgress(a: Progress, b: Progress): Progress {
  const byId = new Map<string, Completion>()
  for (const completion of [...a.completions, ...b.completions]) {
    const known = byId.get(completion.id)
    if (!known || completion.at < known.at) byId.set(completion.id, completion)
  }
  return {
    completions: [...byId.values()].sort((x, y) => x.at.localeCompare(y.at)),
    days: [...new Set([...a.days, ...b.days])].sort(),
  }
}

const DAY = /^\d{4}-\d{2}-\d{2}$/

/** Valide une progression venue de l'extérieur (réseau, localStorage). Les entrées invalides sont ignorées. */
export function parseProgress(input: unknown, now = new Date()): Progress {
  const source = (typeof input === 'object' && input !== null ? input : {}) as { completions?: unknown; days?: unknown }
  // Un fuseau en avance sur le serveur peut déjà être au lendemain.
  const latest = new Date(now.getTime() + 86_400_000).toISOString()
  const validDay = (day: unknown): day is string =>
    typeof day === 'string' && DAY.test(day) && !Number.isNaN(Date.parse(`${day}T00:00:00Z`)) && day <= latest.slice(0, 10)
  const completions: Completion[] = []
  for (const raw of Array.isArray(source.completions) ? source.completions.slice(0, 1000) : []) {
    const c = (raw ?? {}) as Record<string, unknown>
    if (typeof c.id !== 'string' || !validDay(c.day)) continue
    const entry = resolveCompletion(c.id)
    if (!entry || (entry.type === 'daily' && entry.day !== c.day)) continue
    const time = typeof c.at === 'string' ? Date.parse(c.at) : Number.NaN
    if (Number.isNaN(time)) continue
    const at = new Date(time).toISOString()
    if (at > latest) continue
    completions.push({ id: c.id, at, day: c.day, firstTry: c.firstTry === true, hint: c.hint === true, solution: c.solution === true })
  }
  const days = (Array.isArray(source.days) ? source.days.slice(0, 5000) : []).filter(validDay)
  return mergeProgress({ completions, days: [...days, ...completions.map((c) => c.day)] }, EMPTY_PROGRESS)
}
