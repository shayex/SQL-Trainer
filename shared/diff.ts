import type { SqlValue } from 'sql.js'
import type { ResultSet } from './engine.ts'

export type RowState = 'ok' | 'extra' | 'missing' | 'moved'

export interface Diff {
  columns: { name: string; state: 'ok' | 'wrong' }[]
  rows: { state: RowState; cells: SqlValue[]; /** Place attendue, à partir de 1, pour une ligne mal rangée. */ place?: number }[]
  /** Colonnes attendues et absentes du résultat. */
  missingColumns: string[]
}

/** Les écarts d'arrondi entre deux calculs équivalents ne doivent pas compter. */
export function normalize(value: SqlValue): unknown {
  if (typeof value === 'number') return Number(value.toPrecision(10))
  if (value instanceof Uint8Array) return Array.from(value)
  return value
}

export const rowKey = (row: SqlValue[]) => JSON.stringify(row.map(normalize))

/** Compare un résultat faux au résultat attendu, pour le montrer en couleurs. */
export function diffResults(actual: ResultSet, expected: ResultSet, ordered = false): Diff {
  const plain = (state: 'ok' | 'wrong') => actual.columns.map((name) => ({ name, state }))
  const columnKey = (set: ResultSet, i: number) => JSON.stringify(set.rows.map((row) => JSON.stringify(normalize(row[i]))).sort())

  if (actual.columns.length !== expected.columns.length) {
    // On apparie les colonnes par leur contenu ou leur nom ; le reste est en trop ou manque.
    const free = new Set(actual.columns.keys())
    const missingColumns = expected.columns.filter((name, e) => {
      const match = [...free].find((a) => columnKey(actual, a) === columnKey(expected, e)) ?? [...free].find((a) => actual.columns[a].toLowerCase() === name.toLowerCase())
      if (match === undefined) return true
      free.delete(match)
      return false
    })
    return { columns: actual.columns.map((name, i) => ({ name, state: free.has(i) ? 'wrong' : 'ok' })), rows: actual.rows.map((cells) => ({ state: 'ok', cells })), missingColumns }
  }

  // Les bonnes colonnes, mais interverties.
  const mine = actual.columns.map((_, i) => columnKey(actual, i))
  const wanted = expected.columns.map((_, i) => columnKey(expected, i))
  if (mine.join() !== wanted.join() && [...mine].sort().join() === [...wanted].sort().join()) {
    return { columns: actual.columns.map((name, i) => ({ name, state: mine[i] === wanted[i] ? 'ok' : 'wrong' })), rows: actual.rows.map((cells) => ({ state: 'ok', cells })), missingColumns: [] }
  }

  // Une colonne qui n'a aucune valeur en commun avec celle attendue est fausse en entier : inutile de marquer chaque ligne.
  const foreign = expected.columns.map((_, i) => {
    const values = new Set(expected.rows.map((row) => JSON.stringify(normalize(row[i]))))
    return actual.rows.length > 0 && expected.rows.length > 0 && !actual.rows.some((row) => values.has(JSON.stringify(normalize(row[i]))))
  })
  if (foreign.some(Boolean) && !foreign.every(Boolean)) {
    return { columns: actual.columns.map((name, i) => ({ name, state: foreign[i] ? 'wrong' : 'ok' })), rows: actual.rows.map((cells) => ({ state: 'ok', cells })), missingColumns: [] }
  }

  const left = new Map<string, number>()
  for (const row of expected.rows) left.set(rowKey(row), (left.get(rowKey(row)) ?? 0) + 1)
  const rows: Diff['rows'] = actual.rows.map((cells) => {
    const count = left.get(rowKey(cells)) ?? 0
    if (count === 0) return { state: 'extra', cells }
    left.set(rowKey(cells), count - 1)
    return { state: 'ok', cells }
  })
  for (const cells of expected.rows) {
    const count = left.get(rowKey(cells)) ?? 0
    if (count === 0) continue
    left.set(rowKey(cells), count - 1)
    rows.push({ state: 'missing', cells })
  }

  if (rows.every((row) => row.state === 'ok')) {
    if (ordered) {
      const order = expected.rows.map(rowKey)
      const used = new Set<number>()
      actual.rows.forEach((cells, i) => {
        const key = rowKey(cells)
        if (key === order[i]) return
        const place = order.findIndex((other, k) => other === key && !used.has(k) && rowKey(actual.rows[k]) !== other)
        used.add(place)
        rows[i] = { state: 'moved', cells, place: place + 1 }
      })
      if (rows.some((row) => row.state === 'moved')) return { columns: plain('ok'), rows, missingColumns: [] }
    }
    return { columns: actual.columns.map((name, i) => ({ name, state: name.toLowerCase() === expected.columns[i].toLowerCase() ? 'ok' : 'wrong' })), rows, missingColumns: [] }
  }
  return { columns: plain('ok'), rows, missingColumns: [] }
}
