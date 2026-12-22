import assert from 'node:assert/strict'
import { before, test } from 'node:test'
import initSqlJs from 'sql.js'
import { TABLES } from '../shared/content/database.ts'
import { EXERCISES, LESSONS } from '../shared/content/index.ts'
import { compare, Engine } from '../shared/engine.ts'

let engine: Engine
before(async () => {
  engine = new Engine(await initSqlJs())
})

test('les identifiants sont uniques', () => {
  for (const ids of [LESSONS.map((l) => l.lesson.id), EXERCISES.map((e) => e.exercise.id)]) {
    assert.equal(new Set(ids).size, ids.length)
  }
})

test('chaque exemple de cours s’exécute et montre un résultat', () => {
  for (const { lesson } of LESSONS) {
    for (const block of lesson.course) {
      if (typeof block === 'string' || !('sql' in block)) continue
      const reply = engine.run(block.sql)
      assert.ok(reply.ok, `${lesson.id} : ${!reply.ok && reply.error}`)
      assert.ok(reply.outcome.results.at(-1)!.rows.length > 0, `${lesson.id} : exemple vide\n${block.sql}`)
    }
  }
})

test('chaque solution est acceptée, et renvoie des lignes sur les deux jeux de données', () => {
  for (const { exercise } of EXERCISES) {
    const reply = engine.check(exercise.solution, exercise)
    assert.equal(reply.status, 'correct', `${exercise.id} : ${JSON.stringify(reply).slice(0, 300)}`)
    for (const dataset of ['base', 'variant'] as const) {
      const db = engine.open(dataset)
      const result = exercise.inspect ? (db.run(exercise.solution), db.exec(exercise.inspect)) : db.exec(exercise.solution)
      assert.ok(result.at(-1)?.values.length, `${exercise.id} : vide sur ${dataset}`)
      db.close()
    }
  }
})

test('aucune solution ne dépend de l’ordre interne des lignes (ex æquo dans un tri ou un LIMIT)', () => {
  for (const { exercise } of EXERCISES) {
    if (exercise.inspect) continue
    for (const dataset of ['base', 'variant'] as const) {
      const sets = [false, true].map((reverse) => {
        const db = engine.open(dataset)
        if (reverse) db.run('PRAGMA reverse_unordered_selects = ON')
        const { columns, values } = db.exec(exercise.solution).at(-1)!
        db.close()
        return { columns, rows: values, truncated: false }
      })
      assert.equal(compare(sets[1], sets[0], exercise), null, `${exercise.id} sur ${dataset}`)
    }
  }
})

test('le résultat figé d’une solution est refusé grâce au second jeu de données', () => {
  const literal = (value: unknown) => (value === null ? 'NULL' : typeof value === 'number' ? String(value) : `'${String(value).replaceAll("'", "''")}'`)
  const accepted: string[] = []
  for (const { exercise } of EXERCISES) {
    if (exercise.inspect) continue
    const db = engine.open()
    const { columns, values } = db.exec(exercise.solution)[0]
    db.close()
    const hardcoded = values.map((row) => `SELECT ${row.map((v, i) => `${literal(v)} AS "${columns[i]}"`).join(', ')}`).join(' UNION ALL ')
    if (engine.check(hardcoded, exercise).status !== 'wrong') accepted.push(exercise.id)
  }
  assert.deepEqual(accepted, [])
})

test('le schéma affiché correspond à la base', () => {
  const db = engine.open()
  for (const table of TABLES) {
    const columns = db.exec(`SELECT name, type FROM pragma_table_info('${table.name}')`)[0].values
    assert.deepEqual(columns, table.columns.map((c) => [c.name, c.type]))
  }
  db.close()
})
