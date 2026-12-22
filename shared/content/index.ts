import { line1 } from './line1.ts'
import { line2 } from './line2.ts'
import { line3 } from './line3.ts'
import { line4 } from './line4.ts'
import { line5 } from './line5.ts'
import { line6 } from './line6.ts'
import { line7 } from './line7.ts'
import { line8 } from './line8.ts'
import { line9 } from './line9.ts'
import { CASES } from './cases.ts'
import { DAILY } from './daily.ts'
import { INVESTIGATION } from './investigation.ts'
import { QUESTIONS } from './reading.ts'
import { WORKSHOP } from './workshop.ts'
import type { Exercise, Lesson, Line } from './types.ts'

export type { Block, Difficulty, Exercise, Lesson, Line, World } from './types.ts'

export const LINES: Line[] = [line1, line2, line3, line4, line5, line6, line7, line8, line9]

export const LESSONS: { line: Line; lesson: Lesson }[] = LINES.flatMap((line) => line.lessons.map((lesson) => ({ line, lesson })))

export const EXERCISES: { line: Line; lesson: Lesson; exercise: Exercise }[] = LESSONS.flatMap(({ line, lesson }) =>
  lesson.exercises.map((exercise) => ({ line, lesson, exercise })),
)

const byId = (exercises: Exercise[]) => new Map(exercises.map((exercise) => [exercise.id, exercise]))

/** Exercices réussis une fois pour toutes : lignes, atelier et enquêtes. */
export const LASTING = byId([...EXERCISES.map((entry) => entry.exercise), ...WORKSHOP, ...INVESTIGATION, ...CASES.map((entry) => entry.exercise)])

const QUESTION_IDS = new Set(QUESTIONS.map((question) => question.id))

const DAILY_BY_ID = byId(DAILY)

/** Tous les exercices, pour la correction. */
export const CATALOG = new Map([...LASTING, ...DAILY_BY_ID])

export const dayNumber = (day: string) => Math.round(Date.parse(`${day}T00:00:00Z`) / 86_400_000)

/** Le défi d'un jour donné, le même pour tout le monde. */
export const dailyExercise = (day: string): Exercise => DAILY[((dayNumber(day) % DAILY.length) + DAILY.length) % DAILY.length]

export const dailyCompletionId = (day: string, exercise = dailyExercise(day)) => `jour:${day}:${exercise.id}`

export type Resolved = { type: 'exercise'; exercise: Exercise } | { type: 'daily'; exercise: Exercise; day: string } | { type: 'question' }

/**
 * Retrouve l'exercice d'une réussite. Un défi du jour s'écrit « jour:AAAA-MM-JJ:exercice » : on garde
 * l'exercice joué, pour que l'XP passée ne change pas quand la liste des défis s'allonge.
 */
export function resolveCompletion(completionId: string): Resolved | null {
  const daily = /^jour:(\d{4}-\d{2}-\d{2}):(.+)$/.exec(completionId)
  if (daily) {
    const exercise = DAILY_BY_ID.get(daily[2])
    return exercise ? { type: 'daily', exercise, day: daily[1] } : null
  }
  if (QUESTION_IDS.has(completionId)) return { type: 'question' }
  const exercise = LASTING.get(completionId)
  return exercise ? { type: 'exercise', exercise } : null
}
