import { line1 } from './line1.ts'
import { line2 } from './line2.ts'
import { line3 } from './line3.ts'
import { line4 } from './line4.ts'
import { line5 } from './line5.ts'
import { line6 } from './line6.ts'
import { line7 } from './line7.ts'
import { line8 } from './line8.ts'
import type { Exercise, Lesson, Line } from './types.ts'

export type { Block, Difficulty, Exercise, Lesson, Line } from './types.ts'

export const LINES: Line[] = [line1, line2, line3, line4, line5, line6, line7, line8]

export const LESSONS: { line: Line; lesson: Lesson }[] = LINES.flatMap((line) => line.lessons.map((lesson) => ({ line, lesson })))

export const EXERCISES: { line: Line; lesson: Lesson; exercise: Exercise }[] = LESSONS.flatMap(({ line, lesson }) =>
  lesson.exercises.map((exercise) => ({ line, lesson, exercise })),
)

export const EXERCISE_BY_ID = new Map(EXERCISES.map((entry) => [entry.exercise.id, entry]))
