import type { Database, SqlJsStatic, SqlValue } from 'sql.js'
import { BASE_SQL, VARIANT_SQL } from './content/database.ts'
import { INVESTIGATION_SQL } from './content/investigation.ts'
import { CASES } from './content/cases.ts'
import type { Exercise, World } from './content/types.ts'
import { diffResults, rowKey, type Diff } from './diff.ts'

export interface ResultSet {
  columns: string[]
  rows: SqlValue[][]
  /** Le résultat a été coupé à MAX_ROWS lignes. */
  truncated: boolean
}

export interface RunOutcome {
  results: ResultSet[]
  /** Nombre de lignes touchées par INSERT, UPDATE et DELETE. */
  modified: number
}

export type RunReply = { ok: true; outcome: RunOutcome } | { ok: false; error: string }

export type CheckReply =
  | { status: 'correct'; outcome: RunOutcome }
  | { status: 'wrong'; message: string; outcome: RunOutcome; expected?: ResultSet; diff?: Diff }
  | { status: 'error'; message: string }

const MAX_ROWS = 2000

type Dataset = 'base' | 'variant' | Exclude<World, 'reseau'>

/** Le premier jeu de données est celui que voit l'élève. */
const DATASETS: Record<World, Dataset[]> = { reseau: ['base', 'variant'], enquete: ['enquete'], controleur: ['controleur'], sabotage: ['sabotage'] }

const setupOf = (world: World) => CASES.find((entry) => entry.exercise.world === world)!.setup

const SETUP: Record<Dataset, () => string> = {
  base: () => BASE_SQL,
  variant: () => BASE_SQL + VARIANT_SQL,
  enquete: () => INVESTIGATION_SQL,
  controleur: () => setupOf('controleur'),
  sabotage: () => setupOf('sabotage'),
}

export class Engine {
  private readonly SQL: SqlJsStatic
  /** Bases prêtes à copier, construites à la première demande. */
  private readonly images = new Map<Dataset, Uint8Array>()
  private sandbox: Database | null = null

  constructor(SQL: SqlJsStatic) {
    this.SQL = SQL
  }

  private image(dataset: Dataset): Uint8Array {
    const known = this.images.get(dataset)
    if (known) return known
    const db = new this.SQL.Database()
    db.exec(SETUP[dataset]())
    const image = db.export()
    db.close()
    this.images.set(dataset, image)
    return image
  }

  open(dataset: Dataset = 'base'): Database {
    const db = new this.SQL.Database(this.image(dataset))
    db.run('PRAGMA foreign_keys = ON')
    return db
  }

  /** Exécute sur une base neuve. */
  run(sql: string, world: World = 'reseau'): RunReply {
    return this.withDb(DATASETS[world][0], (db) => attempt(db, sql))
  }

  /** Exécute dans le bac à sable, dont la base survit d'une requête à l'autre. */
  runSandbox(sql: string): RunReply {
    this.sandbox ??= this.open()
    return attempt(this.sandbox, sql)
  }

  resetSandbox(): void {
    this.sandbox?.close()
    this.sandbox = null
  }

  check(sql: string, exercise: Exercise): CheckReply {
    const datasets = DATASETS[exercise.world ?? 'reseau']
    const first = this.run(sql, exercise.world)
    if (!first.ok) return { status: 'error', message: first.error }
    const outcome = first.outcome

    for (const dataset of datasets) {
      const expected = this.answer(dataset, exercise.solution, exercise)
      const actual = this.answer(dataset, sql, exercise)
      const hidden = dataset === 'variant'
      if (!expected.ok) throw new Error(`Solution invalide pour ${exercise.id} : ${expected.error}`)
      if (!actual.ok) {
        // L'inspection échoue quand la table demandée n'existe pas ou n'a pas les bonnes colonnes.
        return { status: 'wrong', message: exercise.mismatch ?? `Ce n’est pas encore l’état attendu. ${actual.error}`, outcome }
      }
      if (!actual.result) {
        return {
          status: 'wrong',
          message: 'Ta requête ne renvoie aucun tableau. Cet exercice attend un `SELECT`.',
          outcome,
        }
      }
      const problem = compare(actual.result, expected.result!, exercise)
      if (problem) {
        return {
          status: 'wrong',
          message: hidden
            ? 'Le résultat est bon sur ces données, mais pas sur un autre jeu de données. Vérifie ta condition et évite les valeurs écrites en dur.'
            : problem,
          outcome,
          ...(!hidden && !exercise.inspect && { expected: expected.result!, diff: diffResults(actual.result, expected.result!, exercise.ordered) }),
        }
      }
    }

    const code = stripComments(sql)
    for (const rule of exercise.requires ?? []) {
      if (!rule.pattern.test(code)) return { status: 'wrong', message: rule.message, outcome }
    }
    return { status: 'correct', outcome }
  }

  private answer(dataset: Dataset, sql: string, exercise: Exercise): { ok: true; result?: ResultSet } | { ok: false; error: string } {
    return this.withDb(dataset, (db) => {
      const reply = attempt(db, sql)
      if (!reply.ok) return reply
      if (!exercise.inspect) return { ok: true, result: reply.outcome.results.at(-1) }
      const state = attempt(db, exercise.inspect)
      return state.ok ? { ok: true, result: state.outcome.results[0] } : state
    })
  }

  private withDb<T>(dataset: Dataset, use: (db: Database) => T): T {
    const db = this.open(dataset)
    try {
      return use(db)
    } finally {
      db.close()
    }
  }
}

function attempt(db: Database, sql: string): RunReply {
  try {
    return { ok: true, outcome: execute(db, sql) }
  } catch (error) {
    return { ok: false, error: explainError(error instanceof Error ? error.message : String(error)) }
  }
}

function execute(db: Database, sql: string): RunOutcome {
  const results: ResultSet[] = []
  const changes = () => Number(db.exec('SELECT total_changes()')[0].values[0][0])
  let before = changes()
  let begun = before
  for (const statement of db.iterateStatements(sql)) {
    const columns = statement.getColumnNames()
    const rows: SqlValue[][] = []
    let truncated = false
    while (statement.step()) {
      if (rows.length === MAX_ROWS) {
        truncated = true
        break
      }
      rows.push(statement.get())
    }
    if (columns.length > 0) results.push({ columns, rows, truncated })
    // SQLite continue de compter les lignes modifiées puis annulées : on les retire.
    const code = stripComments(statement.getSQL()).trim()
    if (/^begin\b/i.test(code)) begun = changes()
    else if (/^rollback\b/i.test(code) && !/\bto\b/i.test(code)) before += changes() - begun
  }
  return { results, modified: changes() - before }
}

/** Renvoie null si les résultats concordent, sinon une explication pour l'élève. */
export function compare(actual: ResultSet, expected: ResultSet, exercise: Pick<Exercise, 'ordered' | 'named' | 'inspect' | 'mismatch'>): string | null {
  const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? 's' : ''}`

  if (exercise.inspect) {
    if (exercise.mismatch) return sameRows(actual.rows, expected.rows, false) ? null : exercise.mismatch
    if (actual.rows.length !== expected.rows.length) {
      return `Après ta requête, la table contient ${plural(actual.rows.length, 'ligne')}, on en attend ${expected.rows.length}.`
    }
    return sameRows(actual.rows, expected.rows, false) ? null : 'Le contenu ou la structure de la table n’est pas encore celui attendu. Relis bien les valeurs demandées.'
  }
  if (actual.columns.length !== expected.columns.length) {
    return `Ta requête renvoie ${plural(actual.columns.length, 'colonne')}, on en attend ${expected.columns.length}.`
  }
  if (actual.rows.length !== expected.rows.length) {
    return `Les colonnes sont bonnes en nombre, mais tu obtiens ${plural(actual.rows.length, 'ligne')} au lieu de ${expected.rows.length}.`
  }
  if (!sameRows(actual.rows, expected.rows, false)) {
    const lower = (names: string[]) => names.map((name) => name.toLowerCase())
    const sameNames = lower(actual.columns).sort().join() === lower(expected.columns).sort().join()
    if (sameNames && lower(actual.columns).join() !== lower(expected.columns).join()) {
      return `Ce sont les bonnes colonnes, mais pas dans le bon ordre. On attend : ${expected.columns.map((c) => `\`${c}\``).join(', ')}.`
    }
    return 'Le bon nombre de lignes et de colonnes, mais certaines valeurs diffèrent. Compare ton résultat avec le résultat attendu.'
  }
  if (exercise.ordered && !sameRows(actual.rows, expected.rows, true)) {
    return 'Les bonnes lignes, mais pas dans l’ordre demandé. Vérifie ton `ORDER BY`.'
  }
  if (exercise.named) {
    const index = expected.columns.findIndex((name, i) => name.toLowerCase() !== actual.columns[i].toLowerCase())
    if (index >= 0) return `Les valeurs sont justes. Il reste à nommer la colonne ${index + 1} \`${expected.columns[index]}\` avec \`AS\`.`
  }
  return null
}

function sameRows(a: SqlValue[][], b: SqlValue[][], ordered: boolean): boolean {
  if (a.length !== b.length) return false
  const left = a.map(rowKey)
  const right = b.map(rowKey)
  if (!ordered) {
    left.sort()
    right.sort()
  }
  return left.every((key, i) => key === right[i])
}

export function stripComments(sql: string): string {
  return sql.replace(/'(?:[^']|'')*'|--[^\n]*|\/\*[\s\S]*?\*\//g, (match) => (match.startsWith("'") ? "''" : ' '))
}

/** Traduit les erreurs SQLite les plus courantes. */
export function explainError(message: string): string {
  const rules: [RegExp, (...groups: string[]) => string][] = [
    [/^no such table: (.+)$/, (name) => `La table \`${name}\` n’existe pas. Vérifie son nom dans l’onglet Tables.`],
    [/^no such column: (.+)$/, (name) => `La colonne \`${name}\` n’existe pas ici. Vérifie son orthographe. Si c’est un texte, entoure-le d’apostrophes.`],
    [/^no such function: (.+)$/, (name) => `La fonction \`${name}\` n’existe pas dans SQLite.`],
    [/^ambiguous column name: (.+)$/, (name) => `Plusieurs tables ont une colonne \`${name}\`. Précise laquelle, par exemple \`trajets.${name.split('.').at(-1)}\`.`],
    [/^near "(.+)": syntax error$/s, (token) => `Erreur de syntaxe près de \`${token}\`. Regarde aussi juste avant : une virgule ou un mot-clé manque souvent.`],
    [/^incomplete input$/, () => 'La requête est incomplète : il manque la fin, peut-être une parenthèse ou une condition.'],
    [/^unrecognized token: "(.+)"$/s, (token) => `Je ne comprends pas \`${token}\`. Une apostrophe est peut-être restée ouverte.`],
    [/^misuse of (?:aggregate(?: function)?|aggregate:)[: ]*(.*)$/, (name) => `L’agrégat \`${name || 'utilisé'}\` n’est pas permis à cet endroit. Pour filtrer un groupe, utilise \`HAVING\`.`],
    [/^misuse of window function (.*)$/, (name) => `La fonction de fenêtre \`${name}\` n’est pas permise à cet endroit. Passe par une CTE (\`WITH\`) pour la filtrer.`],
    [/^SELECTs to the left and right of (.+) do not have the same number/, (op) => `Les deux requêtes reliées par \`${op}\` doivent avoir le même nombre de colonnes.`],
    [/^UNIQUE constraint failed: (.+)$/, (name) => `Cette valeur existe déjà dans \`${name}\`, qui doit rester unique.`],
    [/^NOT NULL constraint failed: (.+)$/, (name) => `La colonne \`${name}\` est obligatoire : donne-lui une valeur.`],
    [/^FOREIGN KEY constraint failed$/, () => 'Une clé étrangère bloque l’opération : la ligne visée est utilisée par une autre table, ou la référence n’existe pas.'],
    [/^index (.+) already exists$/, (name) => `L’index \`${name}\` existe déjà.`],
    [/^no such index: (.+)$/, (name) => `L’index \`${name}\` n’existe pas.`],
    [/^cannot start a transaction within a transaction$/, () => 'Une transaction est déjà ouverte. Termine-la avec `COMMIT` ou `ROLLBACK` avant d’en ouvrir une autre.'],
    [/^cannot (?:commit|rollback) - no transaction is active$/, () => 'Aucune transaction n’est ouverte. Il manque sûrement `BEGIN` au début.'],
    [/^table (.+) already exists$/, (name) => `La table \`${name}\` existe déjà.`],
    [/^table (.+) has (\d+) columns but (\d+) values were supplied$/, (name, a, b) => `La table \`${name}\` a ${a} colonnes, mais tu donnes ${b} valeurs.`],
    [/^(\d+) values for (\d+) columns$/, (a, b) => `Tu donnes ${a} valeurs pour ${b} colonnes.`],
    [/^no tables specified$/, () => 'Il manque `FROM` et le nom d’une table.'],
  ]
  for (const [pattern, explain] of rules) {
    const match = pattern.exec(message)
    if (match) return explain(...match.slice(1))
  }
  return `SQLite répond : ${message}`
}
