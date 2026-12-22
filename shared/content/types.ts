import type { AnimationId } from '../animations.ts'

/**
 * Bloc de cours. Une chaîne est un paragraphe ; `code` et **gras** y sont interprétés.
 */
export type Block = string | { h: string } | { sql: string } | { tip: string } | { list: string[] } | { animation: AnimationId } | { demo: 'index' }

export type Difficulty = 1 | 2 | 3

export type World = 'reseau' | 'enquete' | 'controleur' | 'sabotage'

export interface Exercise {
  /** Identifiant stable : il est enregistré dans la progression des joueurs, ne pas le renommer. */
  id: string
  title: string
  /** Énoncé, avec `code` et **gras**. */
  prompt: string
  difficulty: Difficulty
  hint: string
  solution: string
  /** Texte placé dans l'éditeur à l'ouverture. */
  starter?: string
  /** L'ordre des lignes compte. */
  ordered?: boolean
  /** Les noms de colonnes comptent (exercices sur les alias). */
  named?: boolean
  /** Exercices qui modifient la base : requête comparant l'état final à celui de la solution. */
  inspect?: string
  /** Avec `inspect` : ce que l'on dit quand l'état final n'est pas le bon. */
  mismatch?: string
  /** Base utilisée. Par défaut, celle du réseau. */
  world?: World
  /** Mots-clés imposés quand la notion pourrait être contournée. */
  requires?: { pattern: RegExp; message: string }[]
}

export interface Lesson {
  id: string
  title: string
  summary: string
  course: Block[]
  exercises: Exercise[]
}

export interface Line {
  id: string
  number: number
  title: string
  color: string
  description: string
  lessons: Lesson[]
}
