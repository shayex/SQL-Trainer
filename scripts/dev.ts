/** Lance l'API (rechargée à chaque modification) et Vite ensemble. */
import { spawn } from 'node:child_process'
import { createServer } from 'vite'

const api = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', '--watch', 'server/index.ts'], {
  stdio: 'inherit',
  env: { ...process.env, PORT: '3000' },
})
const vite = await createServer()
await vite.listen()
vite.printUrls()

const stop = async () => {
  api.kill()
  await vite.close()
  process.exit(0)
}
process.once('SIGINT', stop)
process.once('SIGTERM', stop)
