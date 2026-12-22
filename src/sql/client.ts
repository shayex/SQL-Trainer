import type { World } from '../../shared/content/index.ts'
import type { CheckReply, RunReply } from '../../shared/engine.ts'
import type { Job, JobReply, WorkerMessage } from './worker.ts'
import SqlWorker from './worker.ts?worker'

const TIME_LIMIT = 5000

/**
 * SQLite tourne dans un worker : une requête sans fin ne bloque pas la page. Passé le délai,
 * on arrête le worker et le suivant repart d'une base neuve.
 */
class SqlClient {
  private worker: Worker | null = null
  private ready: Promise<void> | null = null
  private nextId = 1
  private queue: Promise<unknown> = Promise.resolve()

  /** Charge le moteur à l'avance. */
  warmUp(): void {
    this.start().catch(() => {})
  }

  run(sql: string, world?: World) {
    return this.send({ type: 'run', sql, world }) as Promise<RunReply>
  }
  sandbox(sql: string) {
    return this.send({ type: 'sandbox', sql }) as Promise<RunReply>
  }
  reset() {
    return this.send({ type: 'reset' })
  }
  check(sql: string, exerciseId: string) {
    return this.send({ type: 'check', sql, exerciseId }) as Promise<CheckReply>
  }

  private start(): Promise<void> {
    if (this.ready) return this.ready
    const worker = new SqlWorker()
    this.worker = worker
    this.ready = new Promise<void>((resolve, reject) => {
      const fail = () => {
        if (this.worker === worker) this.stop()
        reject(new Error('Le moteur SQL n’a pas pu démarrer. Vérifie ta connexion et réessaie.'))
      }
      worker.onerror = fail
      worker.addEventListener('message', ({ data }: MessageEvent<WorkerMessage>) => {
        if ('ready' in data) data.ready ? resolve() : fail()
      })
    })
    return this.ready
  }

  private stop() {
    this.worker?.terminate()
    this.worker = null
    this.ready = null
  }

  /** Une requête à la fois, pour que le délai ne concerne que celle en cours. */
  private send(job: Job): Promise<JobReply> {
    const result = this.queue.then(() => this.execute(job))
    this.queue = result.catch(() => {})
    return result
  }

  private async execute(job: Job): Promise<JobReply> {
    await this.start()
    const worker = this.worker!
    const id = this.nextId++
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.stop()
        this.warmUp()
        const lost = job.type === 'sandbox' ? ' La base est repartie de zéro.' : ''
        reject(new Error(`Ta requête dure trop longtemps, je l’ai arrêtée. Il manque sûrement une condition de jointure ou d’arrêt.${lost}`))
      }, TIME_LIMIT)
      const receive = ({ data }: MessageEvent<WorkerMessage>) => {
        if (!('id' in data) || data.id !== id) return
        clearTimeout(timer)
        worker.removeEventListener('message', receive)
        if ('failure' in data) reject(new Error(data.failure))
        else resolve(data.reply)
      }
      worker.addEventListener('message', receive)
      worker.postMessage({ id, job })
    })
  }
}

export const sqlClient = new SqlClient()
