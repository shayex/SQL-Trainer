import assert from 'node:assert/strict'
import type { AddressInfo } from 'node:net'
import { test, type TestContext } from 'node:test'
import { createApp, type AppOptions } from '../server/app.ts'
import { openStore } from '../server/db.ts'

async function start(t: TestContext, options: Partial<AppOptions> = {}) {
  const store = openStore(':memory:')
  const server = createApp({ store, secureCookies: false, ...options }).listen(0)
  await new Promise((resolve) => server.once('listening', resolve))
  t.after(() => {
    server.close()
    server.closeAllConnections()
    store.close()
  })
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`
  return async (path: string, body?: unknown, cookie = '') => {
    const response = await fetch(base + path, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { cookie, ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    const setCookie = response.headers.get('set-cookie') ?? ''
    return { status: response.status, body: (await response.json()) as any, setCookie, cookie: setCookie.split(';')[0] }
  }
}

const account = { username: 'Amélie', password: 'correct-horse' }
const completion = { id: 'select-1', at: '2026-03-02T10:00:00.000Z', day: '2026-03-02', firstTry: true, hint: false, solution: false }

test('inscription, session, déconnexion, reconnexion', async (t) => {
  const call = await start(t)
  assert.deepEqual((await call('/me')).body, { user: null })
  const created = await call('/register', account)
  assert.equal(created.status, 200)
  assert.match(created.setCookie, /HttpOnly/)
  assert.match(created.setCookie, /SameSite=Lax/)
  assert.equal((await call('/me', undefined, created.cookie)).body.user.username, 'Amélie')
  await call('/logout', {}, created.cookie)
  assert.equal((await call('/me', undefined, created.cookie)).body.user, null)
  assert.equal((await call('/login', { ...account, username: 'amélie' })).status, 200)
})

test('refus : doublon, format, mauvais mot de passe, compte inconnu', async (t) => {
  const call = await start(t)
  await call('/register', account)
  assert.equal((await call('/register', { ...account, username: 'AMÉLIE' })).status, 409)
  assert.equal((await call('/register', { username: 'a', password: 'correct-horse' })).status, 400)
  assert.equal((await call('/register', { username: 'Bruno', password: 'court' })).status, 400)
  assert.equal((await call('/register', { username: { $ne: 1 }, password: [] })).status, 400)
  const wrong = await call('/login', { ...account, password: 'mauvais-mdp' })
  const unknown = await call('/login', { username: 'Personne', password: 'mauvais-mdp' })
  assert.equal(wrong.status, 401)
  assert.deepEqual(wrong.body, unknown.body)
})

test('la progression est propre à chaque compte, fusionnée et validée', async (t) => {
  const call = await start(t)
  const { cookie } = await call('/register', account)
  const other = await call('/register', { username: 'Bruno', password: 'correct-horse' })
  const body = { completions: [completion, { ...completion, id: 'inconnu' }], days: ['2026-03-02'] }
  const saved = await call('/progress', body, cookie)
  assert.deepEqual(saved.body.progress, { completions: [completion], days: ['2026-03-02'] })
  await call('/progress', { completions: [{ ...completion, at: '2026-04-01T10:00:00.000Z', day: '2026-04-01', firstTry: false }] }, cookie)
  const { progress } = (await call('/me', undefined, cookie)).body
  assert.deepEqual(progress.completions, [completion], 'la première réussite est conservée')
  assert.deepEqual(progress.days, ['2026-03-02', '2026-04-01'])
  assert.deepEqual((await call('/me', undefined, other.cookie)).body.progress.completions, [])
  assert.equal((await call('/progress', body)).status, 401)
})

test('les tentatives de connexion sont limitées', async (t) => {
  const call = await start(t, { authLimit: 2 })
  await call('/login', account)
  await call('/login', account)
  assert.equal((await call('/login', account)).status, 429)
})

test('un envoi qui n’est pas du JSON est refusé', async (t) => {
  const store = openStore(':memory:')
  const server = createApp({ store, secureCookies: true }).listen(0)
  await new Promise((resolve) => server.once('listening', resolve))
  t.after(() => (server.close(), server.closeAllConnections(), store.close()))
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/logout`
  assert.equal((await fetch(url, { method: 'POST', body: new URLSearchParams({ a: '1' }) })).status, 415)
  assert.equal((await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{oups' })).status, 400)
})
