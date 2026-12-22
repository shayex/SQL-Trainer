import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createApp } from './app.ts'
import { openStore } from './db.ts'

const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url))
const production = process.env.NODE_ENV === 'production'
const port = Number(process.env.PORT ?? 3000)
const dist = path('../dist')

if (production && !existsSync(dist)) {
  console.error('Le dossier dist/ est absent. Lance d’abord : npm run build')
  process.exit(1)
}

const store = openStore(process.env.DB_PATH ?? path('../data/sql-trainer.db'))
const app = createApp({
  store,
  secureCookies: process.env.COOKIE_SECURE === 'true',
  trustProxy: Number(process.env.TRUST_PROXY ?? 0),
  staticDir: production ? dist : undefined,
})

const server = app.listen(port, (error?: Error) => {
  if (error) throw error
  console.log(production ? `SQL Trainer : http://localhost:${port}` : `API prête sur le port ${port}`)
})

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    server.close(() => {
      store.close()
      process.exit(0)
    })
    server.closeIdleConnections()
  })
}
