import assert from 'node:assert/strict'
import { test } from 'node:test'
import { dailyCompletionId, EXERCISES, LASTING, LINES } from '../shared/content/index.ts'
import { BADGES, computeStats, currentStreak, earnedBadges, LEVELS, levelFor, mergeProgress, parseProgress, xpFor, type Completion } from '../shared/progress.ts'

const done = (id: string, extra: Partial<Completion> = {}): Completion => ({
  id, at: '2026-03-02T10:00:00.000Z', day: '2026-03-02', firstTry: false, hint: false, solution: false, ...extra,
})

test('XP : bonus du premier coup, moitié si la solution a été vue', () => {
  const { exercise } = EXERCISES[0]
  assert.equal(xpFor(exercise, { firstTry: true, hint: false, solution: false }), 15)
  assert.equal(xpFor(exercise, { firstTry: true, hint: true, solution: false }), 10)
  assert.equal(xpFor(exercise, { firstTry: true, hint: false, solution: true }), 5)
})

test('le dernier niveau est accessible sans aucun bonus du premier coup', () => {
  const { xp } = computeStats({ completions: [...LASTING.keys()].map((id) => done(id)), days: [] })
  assert.ok(xp >= LEVELS.at(-1)!.xp, `${xp} XP au maximum sans bonus`)
  assert.equal(levelFor(xp).ratio, 1)
})

test('terminer une ligne donne son badge et son bonus', () => {
  const ids = LINES[0].lessons.flatMap((l) => l.exercises.map((e) => e.id))
  const partial = { completions: ids.slice(1).map((id) => done(id)), days: [] }
  assert.ok(!earnedBadges(partial).has('ligne-premiers-pas'))
  const full = { completions: ids.map((id) => done(id)), days: [] }
  assert.ok(earnedBadges(full).has('ligne-premiers-pas'))
  assert.equal(computeStats(full).xp - computeStats(partial).xp, 10 + 50)
})

test('tous les badges peuvent être obtenus', () => {
  const days = Array.from({ length: 7 }, (_, i) => `2026-03-0${i + 1}`)
  const daily = Array.from({ length: 10 }, (_, i) => `2026-03-${10 + i}`).map((day) => done(dailyCompletionId(day), { day }))
  const progress = { completions: [...[...LASTING.keys()].map((id) => done(id, { firstTry: true })), ...daily], days }
  assert.equal(earnedBadges(progress).size, BADGES.length)
})

test('séries de jours', () => {
  const days = ['2026-02-27', '2026-02-28', '2026-03-01', '2026-03-05']
  assert.equal(computeStats({ completions: [], days }).bestStreak, 3)
  assert.equal(currentStreak(days, '2026-03-06'), 1)
  assert.equal(currentStreak(days, '2026-03-07'), 0)
  assert.equal(currentStreak([], '2026-03-07'), 0)
})

test('la fusion garde la première réussite', () => {
  const merged = mergeProgress(
    { completions: [done('select-1', { at: '2026-03-03T10:00:00.000Z' })], days: ['2026-03-03'] },
    { completions: [done('select-1', { firstTry: true }), done('select-2')], days: ['2026-03-02'] },
  )
  assert.equal(merged.completions.length, 2)
  assert.equal(merged.completions.find((c) => c.id === 'select-1')!.firstTry, true)
  assert.deepEqual(merged.days, ['2026-03-02', '2026-03-03'])
})

test('les données invalides sont ignorées', () => {
  const now = new Date('2026-03-10T12:00:00Z')
  const progress = parseProgress({
    completions: [done('select-1'), done('inconnu'), done('select-2', { day: 'hier' }), done('where-1', { at: '2030-01-01T00:00:00Z' }), null, 3],
    days: ['2026-03-02', '2099-01-01', 7, '2026-99-99'],
  }, now)
  assert.deepEqual(progress.completions.map((c) => c.id), ['select-1'])
  assert.deepEqual(progress.days, ['2026-03-02'])
  assert.deepEqual(parseProgress('n’importe quoi'), { completions: [], days: [] })
})

test('train du jour : XP doublée, une seule fois par jour, sans compter comme exercice du réseau', () => {
  const day = '2026-03-02'
  const id = dailyCompletionId(day)
  const other = id.endsWith('jour-soir') ? `jour:${day}:jour-notes` : `jour:${day}:jour-soir`
  const once = computeStats({ completions: [done(id)], days: [] })
  assert.ok([20, 40, 60].includes(once.xp))
  assert.equal(once.done.size, 0)
  assert.deepEqual([...once.daily], [day])
  assert.equal(computeStats({ completions: [done(id), done(other)], days: [] }).xp, once.xp)
})

test('un défi du jour mal formé est refusé', () => {
  const now = new Date('2026-03-10T12:00:00Z')
  const ids = ['jour:2026-03-02:jour-soir', 'jour:2026-03-05:jour-soir', 'jour:2026-03-02:select-1', 'jour-soir']
  const progress = parseProgress({ completions: ids.map((id) => done(id)) }, now)
  assert.deepEqual(progress.completions.map((c) => c.id), ['jour:2026-03-02:jour-soir'], 'le jour doit concorder et l’exercice venir de la liste des défis')
})

test('l’atelier et l’enquête ne changent pas les badges de lignes', () => {
  const progress = { completions: EXERCISES.map((e) => done(e.exercise.id)), days: [] }
  assert.ok(earnedBadges(progress).has('tout'))
  assert.equal(computeStats(progress).network, EXERCISES.length)
})
