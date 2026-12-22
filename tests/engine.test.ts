import assert from 'node:assert/strict'
import { before, test } from 'node:test'
import initSqlJs from 'sql.js'
import { CATALOG } from '../shared/content/index.ts'
import { Engine } from '../shared/engine.ts'

let engine: Engine
before(async () => {
  engine = new Engine(await initSqlJs())
})

const check = (id: string, sql: string) => engine.check(sql, CATALOG.get(id)!)
const message = (id: string, sql: string) => {
  const reply = check(id, sql)
  assert.notEqual(reply.status, 'correct')
  return reply.status === 'correct' ? '' : reply.message
}

test('les diagnostics sont précis', () => {
  assert.match(message('colonnes-1', 'SELECT prenom FROM voyageurs'), /1 colonne, on en attend 2/)
  assert.match(message('colonnes-1', 'SELECT nom, prenom FROM voyageurs'), /pas dans le bon ordre/)
  assert.match(message('where-1', 'SELECT * FROM trains'), /10 lignes au lieu de 3/)
  assert.match(message('order-by-1', 'SELECT nom, prenom FROM voyageurs ORDER BY nom DESC'), /ordre demandé/)
  assert.match(message('colonnes-2', 'SELECT nom, salaire * 12 FROM personnel'), /salaire_annuel/)
  assert.match(message('agregats-1', 'SELECT 26'), /autre jeu de données/)
  assert.match(message('select-1', "INSERT INTO trains VALUES (99,'x','x',1,1,1)"), /attend un `SELECT`/)
  assert.match(message('select-1', ''), /attend un `SELECT`/)
  assert.match(message('update-delete-1', 'UPDATE personnel SET salaire = salaire + 100'), /table/)
  assert.match(message('create-table-1', 'CREATE TABLE objets_trouves (id INTEGER PRIMARY KEY, description TEXT)'), /état attendu/)
  assert.match(message('create-table-1', "CREATE TABLE objets_trouves (id INTEGER, description TEXT NOT NULL, gare_id INTEGER); INSERT INTO objets_trouves VALUES (1,'Parapluie rouge',3)"), /structure/)
})

test('les solutions équivalentes sont acceptées', () => {
  assert.equal(check('distinct-1', 'select type from trains group by type').status, 'correct')
  assert.equal(check('left-join-1', 'SELECT prenom, nom FROM voyageurs WHERE id NOT IN (SELECT voyageur_id FROM billets)').status, 'correct')
  assert.equal(check('colonnes-3', 'SELECT id, duree_min * 1.0 / 60 AS duree_h FROM trajets').status, 'correct')
  assert.equal(check('create-table-1', "create table objets_trouves (id int primary key, description text not null, gare_id int); insert into objets_trouves values (1,'Parapluie rouge',3)").status, 'correct')
})

test('un mot-clé imposé ne peut pas être caché dans un commentaire', () => {
  assert.match(message('exists-1', '-- exists\nSELECT prenom, nom FROM voyageurs WHERE id IN (SELECT voyageur_id FROM billets WHERE classe = 1)'), /EXISTS/)
  assert.equal(check('cte-1', '-- ma réponse\n' + CATALOG.get('cte-1')!.solution).status, 'correct')
})

test('les erreurs SQLite sont traduites', () => {
  const error = (sql: string) => {
    const reply = engine.run(sql)
    return reply.ok ? 'pas d’erreur' : reply.error
  }
  assert.match(error('SELECT * FROM train'), /table `train` n’existe pas/)
  assert.match(error('SELECT prenon FROM voyageurs'), /colonne `prenon`/)
  assert.match(error('SELECT nom prenom, FROM voyageurs'), /syntaxe près de `FROM`/)
  assert.match(error("SELECT * FROM trains WHERE type = 'TGV"), /apostrophe/)
  assert.match(error('SELECT id FROM trajets JOIN trains ON trains.id = train_id'), /Plusieurs tables/)
  assert.match(error('SELECT nom FROM trains WHERE places > AVG(places)'), /HAVING/)
  assert.match(error('SELECT nom FROM trains WHERE RANK() OVER (ORDER BY id) = 1'), /CTE/)
  assert.match(error('SELECT ville FROM gares UNION SELECT id, nom FROM trains'), /même nombre de colonnes/)
  assert.match(error('DELETE FROM voyageurs'), /clé étrangère/)
  assert.match(error('SELECT (1'), /incomplète/)
  assert.match(error('SELECT *'), /FROM/)
})

test('chaque exécution repart d’une base neuve, sauf dans le bac à sable', () => {
  engine.run('DELETE FROM billets')
  const count = (reply: ReturnType<Engine['run']>) => (reply.ok ? reply.outcome.results[0].rows[0][0] : null)
  assert.equal(count(engine.run('SELECT COUNT(*) FROM billets')), 90)
  const reply = engine.runSandbox('DELETE FROM billets')
  assert.equal(reply.ok && reply.outcome.modified, 90)
  assert.equal(count(engine.runSandbox('SELECT COUNT(*) FROM billets')), 0)
  engine.resetSandbox()
  assert.equal(count(engine.runSandbox('SELECT COUNT(*) FROM billets')), 90)
})

test('un résultat immense est coupé', () => {
  const reply = engine.run('WITH RECURSIVE n(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM n) SELECT x FROM n')
  assert.ok(reply.ok && reply.outcome.results[0].truncated)
  assert.equal(reply.ok && reply.outcome.results[0].rows.length, 2000)
})

test('une réponse fausse est accompagnée d’une comparaison, sauf sur le jeu de données caché', () => {
  const exercise = CATALOG.get('where-1')!
  const wrong = engine.check('SELECT * FROM trains LIMIT 0', { ...exercise, solution: 'SELECT * FROM trains' })
  assert.ok(wrong.status === 'wrong' && wrong.diff?.rows.every((row) => row.state === 'missing'))
  const hidden = engine.check('SELECT 90', { ...exercise, solution: 'SELECT COUNT(*) FROM billets', requires: undefined })
  assert.ok(hidden.status === 'wrong' && hidden.diff === undefined && hidden.expected === undefined)
})

test('les modifications annulées ne sont pas comptées', () => {
  const modified = (sql: string) => {
    const reply = engine.run(sql)
    assert.ok(reply.ok)
    return reply.outcome.modified
  }
  const erase = 'DELETE FROM billets WHERE id <= 3;'
  assert.equal(modified(`BEGIN; ${erase} ROLLBACK;`), 0)
  assert.equal(modified(`UPDATE trains SET places = 1 WHERE id = 1; BEGIN; ${erase} ROLLBACK;`), 1)
  assert.equal(modified(`BEGIN; ${erase} COMMIT;`), 3)
  const again = engine.run('BEGIN; BEGIN;')
  assert.ok(!again.ok && again.error.includes('déjà ouverte'))
})
