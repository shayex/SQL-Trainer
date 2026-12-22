import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { SqlValue } from 'sql.js'
import { diffResults } from '../shared/diff.ts'
import { locate } from '../shared/map.ts'

const set = (columns: string[], ...rows: SqlValue[][]) => ({ columns, rows, truncated: false })
const states = (diff: ReturnType<typeof diffResults>) => diff.rows.map((row) => row.state)
const wrong = (diff: ReturnType<typeof diffResults>) => diff.columns.filter((c) => c.state === 'wrong').map((c) => c.name)

test('lignes en trop, manquantes et doublons', () => {
  const diff = diffResults(set(['a'], [1], [2], [2], [9]), set(['a'], [2], [1], [3]))
  assert.deepEqual(diff.rows.map((row) => [row.state, row.cells[0]]), [['ok', 1], ['ok', 2], ['extra', 2], ['extra', 9], ['missing', 3]])
  assert.deepEqual(states(diffResults(set(['a']), set(['a'], [1]))), ['missing'])
})

test('un écart d’arrondi invisible ne compte pas', () => {
  assert.deepEqual(states(diffResults(set(['a'], [0.1 + 0.2], [1]), set(['a'], [0.3], [2]))), ['ok', 'extra', 'missing'])
})

test('mauvaise colonne, colonne en trop ou manquante, mauvais nom', () => {
  const swapped = diffResults(set(['prenom', 'ville'], ['Léa', 'Paris'], ['Paul', 'Lyon']), set(['prenom', 'age'], ['Léa', 31], ['Paul', 58]))
  assert.deepEqual([wrong(swapped), states(swapped)], [['ville'], ['ok', 'ok']])
  assert.deepEqual(wrong(diffResults(set(['ville', 'prenom', 'age'], ['Paris', 'Léa', 31]), set(['prenom', 'ville', 'age'], ['Léa', 'Paris', 31]))), ['ville', 'prenom'])
  const extra = diffResults(set(['id', 'nom'], [1, 'a']), set(['nom'], ['a']))
  assert.deepEqual([wrong(extra), extra.missingColumns], [['id'], []])
  assert.deepEqual(diffResults(set(['nom'], ['a']), set(['nom', 'quais'], ['a', 4])).missingColumns, ['quais'])
  assert.deepEqual(wrong(diffResults(set(['COUNT(*)'], [4]), set(['total'], [4]))), ['COUNT(*)'])
})

test('lignes mal rangées : on indique la place attendue', () => {
  const diff = diffResults(set(['a'], [1], [3], [2]), set(['a'], [1], [2], [3]), true)
  assert.deepEqual(diff.rows.map((row) => row.place), [undefined, 3, 2])
  assert.deepEqual(states(diffResults(set(['a'], [2], [1]), set(['a'], [1], [2]))), ['ok', 'ok'], 'sans ordre imposé, rien à signaler')
  const ties = diffResults(set(['a'], [2], [2], [1]), set(['a'], [1], [2], [2]), true)
  assert.deepEqual(ties.rows.map((row) => row.place), [3, undefined, 1])
})

test('la carte reconnaît les gares, les villes et les trajets', () => {
  const quays = locate(set(['nom', 'quais'], ['Gare de Lyon', 22], ['Part-Dieu', 12], ['Mistral', 3]))
  assert.deepEqual([quays.lit.map((l) => [l.label, l.value]), quays.measure], [[['Gare de Lyon', 22], ['Lyon', 12]], 'quais'])
  const people = locate(set(['prenom', 'ville', 'age'], ['Amina', 'Lyon', 34], ['Karim', 'Lyon', 41], ['Yann', 'Brest', 47]))
  assert.deepEqual([people.lit.map((l) => [l.label, l.value]), people.measure], [[['Lyon', 2], ['Brest', 1]], 'lignes'])
  assert.equal(locate(set(['depart_id', 'arrivee_id'], [1, 3], [3, 99])).trips.length, 1)
  assert.deepEqual(locate(set(['depart', 'arrivee'], ['Rennes', 'Brest'])).trips.map((t) => [t.from.id, t.to.id]), [[10, 12]])
  assert.deepEqual(locate(set(['train_id', 'n'], [1, 2])).lit, [])
})
