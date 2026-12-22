import initSqlJs from 'sql.js'
import wasmUrl from 'sql.js/dist/sql-wasm-browser.wasm?url'
import { CATALOG, type World } from '../../shared/content/index.ts'
import { Engine, type CheckReply, type RunReply } from '../../shared/engine.ts'

export type Job = { type: 'run'; sql: string; world?: World } | { type: 'sandbox'; sql: string } | { type: 'reset' } | { type: 'check'; sql: string; exerciseId: string }
export type JobReply = RunReply | CheckReply | null
export type WorkerMessage = { ready: boolean } | { id: number; reply: JobReply } | { id: number; failure: string }

const scope = self as unknown as {
  postMessage(message: WorkerMessage): void
  onmessage: ((event: MessageEvent<{ id: number; job: Job }>) => void) | null
}

const engine = initSqlJs({ locateFile: () => wasmUrl }).then((SQL) => new Engine(SQL))
engine.then(
  () => scope.postMessage({ ready: true }),
  () => scope.postMessage({ ready: false }),
)

function handle(engine: Engine, job: Job): JobReply {
  switch (job.type) {
    case 'run':
      return engine.run(job.sql, job.world)
    case 'sandbox':
      return engine.runSandbox(job.sql)
    case 'reset':
      engine.resetSandbox()
      return null
    case 'check':
      return engine.check(job.sql, CATALOG.get(job.exerciseId)!)
  }
}

scope.onmessage = async ({ data: { id, job } }) => {
  try {
    scope.postMessage({ id, reply: handle(await engine, job) })
  } catch (error) {
    scope.postMessage({ id, failure: String(error) })
  }
}
