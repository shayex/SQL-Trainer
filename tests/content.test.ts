import assert from 'node:assert/strict'
import { before, test } from 'node:test'
import initSqlJs from 'sql.js'
import { TABLES } from '../shared/content/database.ts'
import { ANIMATIONS } from '../shared/animations.ts'
import { CATALOG, dailyExercise, LESSONS, type World } from '../shared/content/index.ts'
import { CASES } from '../shared/content/cases.ts'
import { DAILY } from '../shared/content/daily.ts'
import { CLUES, INVESTIGATION_TABLES, PASSENGERS } from '../shared/content/investigation.ts'
import { MEMO } from '../shared/content/memo.ts'
import { QUESTIONS } from '../shared/content/reading.ts'
import { STATIONS } from '../shared/content/stations.ts'
import { WORKSHOP } from '../shared/content/workshop.ts'
import { compare, Engine } from '../shared/engine.ts'

const ALL = [...CATALOG.values()]
const datasets = (world: World = 'reseau') => (world === 'reseau' ? (['base', 'variant'] as const) : [world])

let engine: Engine
before(async () => {
  engine = new Engine(await initSqlJs())
})

test('les identifiants sont uniques', () => {
  for (const ids of [LESSONS.map((l) => l.lesson.id), [...LESSONS.flatMap((l) => l.lesson.exercises), ...WORKSHOP, ...DAILY, ...CLUES.map((c) => c.exercise), ...CASES.map((c) => c.exercise), ...QUESTIONS].map((e) => e.id)]) {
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
  for (const exercise of ALL) {
    const reply = engine.check(exercise.solution, exercise)
    assert.equal(reply.status, 'correct', `${exercise.id} : ${JSON.stringify(reply).slice(0, 300)}`)
    for (const dataset of datasets(exercise.world)) {
      const db = engine.open(dataset)
      const result = exercise.inspect ? (db.run(exercise.solution), db.exec(exercise.inspect)) : db.exec(exercise.solution)
      assert.ok(result.at(-1)?.values.length, `${exercise.id} : vide sur ${dataset}`)
      db.close()
    }
  }
})

test('aucune solution ne dépend de l’ordre interne des lignes (ex æquo dans un tri ou un LIMIT)', () => {
  for (const exercise of ALL) {
    if (exercise.inspect) continue
    for (const dataset of datasets(exercise.world)) {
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
  for (const exercise of ALL) {
    if (exercise.inspect || exercise.world) continue
    const db = engine.open()
    const { columns, values } = db.exec(exercise.solution)[0]
    db.close()
    const hardcoded = values.map((row) => `SELECT ${row.map((v, i) => `${literal(v)} AS "${columns[i]}"`).join(', ')}`).join(' UNION ALL ')
    if (engine.check(hardcoded, exercise).status !== 'wrong') accepted.push(exercise.id)
  }
  assert.deepEqual(accepted, [])
})

test('le schéma affiché correspond à la base', () => {
  for (const [dataset, tables] of [['base', TABLES], ['enquete', INVESTIGATION_TABLES], ...CASES.map((c) => [c.exercise.world as Exclude<World, 'reseau'>, c.tables] as const)] as const) {
    const db = engine.open(dataset)
    for (const table of tables) {
      const columns = db.exec(`SELECT name, type FROM pragma_table_info('${table.name}')`)[0].values
      assert.deepEqual(columns, table.columns.map((c) => [c.name, c.type]))
    }
    db.close()
  }
})

test('atelier : chaque requête de départ est vraiment en panne', () => {
  for (const exercise of WORKSHOP) assert.notEqual(engine.check(exercise.starter!, exercise).status, 'correct', exercise.id)
})

test('enquête : chaque indice réduit la liste, et les requêtes désignent les bons suspects', () => {
  let previous = PASSENGERS
  for (const { exercise, suspects } of CLUES) {
    assert.ok(suspects.every((name) => previous.includes(name)), exercise.id)
    const reply = engine.run(exercise.solution, 'enquete')
    assert.ok(reply.ok)
    const { columns, rows } = reply.outcome.results[0]
    if (columns[0] === 'prenom') assert.deepEqual(rows.map((row) => row[0]).sort(), [...suspects].sort(), exercise.id)
    if (exercise.starter) assert.equal(engine.check(exercise.starter, exercise).status, 'wrong', exercise.id)
    previous = suspects
  }
  assert.equal(previous.length, 1)
})

test('train du jour : un défi par jour, tous joués à tour de rôle, titres lisibles sur le tableau', () => {
  const start = Date.parse('2026-12-22T00:00:00Z')
  const cycle = DAILY.map((_, i) => dailyExercise(new Date(start + i * 86_400_000).toISOString().slice(0, 10)).id)
  assert.equal(new Set(cycle).size, DAILY.length)
  for (const exercise of DAILY) assert.ok(exercise.title.length <= 16, exercise.title)
})

test('aide-mémoire : les exemples s’exécutent et les leçons existent', () => {
  for (const entry of MEMO.flatMap((group) => group.entries)) {
    const reply = engine.run(entry.example)
    assert.ok(reply.ok, `${entry.keyword} : ${!reply.ok && reply.error}`)
    assert.ok(LESSONS.some((l) => l.lesson.id === entry.lesson), entry.keyword)
  }
})

test('requêtes animées : la dernière image montre le vrai résultat', async () => {
  const SQL = await initSqlJs()
  for (const [id, animation] of Object.entries(ANIMATIONS)) {
    const db = new SQL.Database()
    db.exec(animation.setup)
    const expected = db.exec(animation.sql)[0].values.map((row) => row.map((v) => (v === null ? 'NULL' : String(v))))
    db.close()
    const shown = animation.frames.at(-1)!.rows.filter((row) => row.tone === 'result').sort((a, b) => a.slot - b.slot).map((row) => row.cells)
    if (id === 'order-by') assert.deepEqual(shown, expected, id)
    else assert.deepEqual(shown.map(String).sort(), expected.map(String).sort(), id)
    for (const frame of animation.frames) {
      assert.equal(new Set(frame.rows.map((row) => row.id)).size, frame.rows.length, `${id} : identifiants en double`)
    }
  }
})

test('affaires : la solution désigne le coupable et lui seul, tous les autres ont un alibi', () => {
  for (const { exercise, culprit, alibis, hints } of CASES) {
    const reply = engine.run(exercise.solution, exercise.world)
    assert.ok(reply.ok)
    assert.deepEqual(reply.outcome.results[0].rows, [[culprit]], exercise.id)
    assert.deepEqual([...Object.keys(alibis), culprit].sort(), [...PASSENGERS].sort(), exercise.id)
    assert.ok(hints.length > 0)
  }
})

test('devine le résultat : trois tableaux différents, lisibles d’un coup d’œil', () => {
  for (const question of QUESTIONS) {
    const shown = [question.sql, ...question.decoys].map((sql) => {
      const reply = engine.run(sql)
      assert.ok(reply.ok, `${question.id} : ${!reply.ok && reply.error}`)
      const { columns, rows } = reply.outcome.results[0]
      assert.ok(rows.length > 0 && rows.length <= 7, `${question.id} : ${rows.length} lignes`)
      return JSON.stringify([columns, rows.map(String).sort()])
    })
    assert.equal(new Set(shown).size, 3, question.id)
  }
})

test('carte : les gares dessinées sont celles de la base', () => {
  const db = engine.open()
  assert.deepEqual(db.exec('SELECT id, nom, ville FROM gares ORDER BY id')[0].values, STATIONS.map((s) => [s.id, s.nom, s.ville]))
  db.close()
})
