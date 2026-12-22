const PREFIX = 'sqltrainer:'

export function readJson(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(PREFIX + key) ?? 'null')
  } catch {
    return null
  }
}

/** Sans effet si le stockage est refusé (navigation privée stricte) ou plein : le site reste utilisable. */
export function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value))
  } catch {
    // Rien à faire : la progression vit en mémoire jusqu'à la fermeture de l'onglet.
  }
}

/** Travail en cours sur un exercice : brouillon et aides déjà utilisées. */
export interface Work {
  sql: string
  failed: boolean
  hint: boolean
  solution: boolean
}

export function readWork(exerciseId: string): Work | null {
  const work = readJson(`work:${exerciseId}`) as Partial<Work> | null
  if (typeof work?.sql !== 'string') return null
  return { sql: work.sql, failed: work.failed === true, hint: work.hint === true, solution: work.solution === true }
}

export const writeWork = (exerciseId: string, work: Work) => writeJson(`work:${exerciseId}`, work)
