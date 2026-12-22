import { useEffect, useRef, useState } from 'react'
import { reducedMotion } from '../motion.ts'
import { sqlClient } from '../sql/client.ts'

const INDEX = 'CREATE INDEX billets_par_voyageur ON billets (voyageur_id);'

interface Data {
  /** Le voyageur de chaque billet, dans l'ordre de la table. */
  tickets: number[]
  travellers: number[]
  scan: string
  search: string
}

async function load(): Promise<Data> {
  const query = async (sql: string) => {
    const reply = await sqlClient.run(sql)
    if (!reply.ok) throw new Error(reply.error)
    return reply.outcome.results[0]
  }
  const plan = 'EXPLAIN QUERY PLAN SELECT * FROM billets WHERE voyageur_id = 7'
  const detail = async (sql: string) => {
    const result = await query(sql)
    return String(result.rows[0][result.columns.indexOf('detail')])
  }
  const tickets = (await query('SELECT voyageur_id FROM billets ORDER BY id')).rows.map((row) => Number(row[0]))
  return { tickets, travellers: [...new Set(tickets)].sort((a, b) => a - b), scan: await detail(plan), search: await detail(`${INDEX} ${plan}`) }
}

/** Une lecture : une case du tableau des billets, ou une case de l'index. */
interface Read {
  where: 'table' | 'index'
  at: number
  hit: boolean
}

function reads({ tickets, travellers }: Data, wanted: number, indexed: boolean): Read[] {
  const hits = tickets.flatMap((traveller, at) => (traveller === wanted ? [at] : []))
  if (!indexed) return tickets.map((traveller, at) => ({ where: 'table', at, hit: traveller === wanted }))
  const steps: Read[] = []
  let [low, high] = [0, travellers.length - 1]
  while (low <= high) {
    const at = (low + high) >> 1
    steps.push({ where: 'index', at, hit: travellers[at] === wanted })
    if (travellers[at] === wanted) break
    if (travellers[at] < wanted) low = at + 1
    else high = at - 1
  }
  return [...steps, ...hits.map((at): Read => ({ where: 'table', at, hit: true }))]
}

/** Compare une recherche avec et sans index, case par case. */
export function IndexDemo() {
  const [data, setData] = useState<Data | null>(null)
  const [failure, setFailure] = useState('')
  const [wanted, setWanted] = useState(7)
  const [indexed, setIndexed] = useState(false)
  const [path, setPath] = useState<Read[]>([])
  const [step, setStep] = useState(0)
  const [scores, setScores] = useState<{ without?: number; with?: number }>({})
  const alive = useRef(true)

  useEffect(() => {
    alive.current = true
    load().then(
      (loaded) => alive.current && setData(loaded),
      (error: unknown) => alive.current && setFailure(error instanceof Error ? error.message : String(error)),
    )
    return () => {
      alive.current = false
    }
  }, [])

  useEffect(() => {
    if (step >= path.length) return
    const timer = setTimeout(() => setStep((current) => current + 1), indexed ? 420 : 26)
    return () => clearTimeout(timer)
  }, [step, path, indexed])

  const search = (withIndex: boolean) => {
    if (!data) return
    const next = reads(data, wanted, withIndex)
    setPath(next)
    setStep(reducedMotion() ? next.length : 1)
    setScores((current) => ({ ...current, [withIndex ? 'with' : 'without']: next.length }))
  }
  const clear = () => {
    setPath([])
    setStep(0)
  }

  if (failure) return <p className="message error" role="alert">{failure}</p>
  const seen = path.slice(0, step)
  const finished = path.length > 0 && step >= path.length
  const state = (where: Read['where'], at: number) => {
    const read = seen.find((other) => other.where === where && other.at === at)
    // À la fin d'une lecture complète, seuls les billets trouvés restent marqués.
    return !read || (finished && !read.hit && where === 'table') ? undefined : read.hit ? 'hit' : 'seen'
  }
  // Tant que la recherche court, son compteur tourne ; l'autre garde son dernier total.
  const score = (withIndex: boolean) => (withIndex === indexed && path.length > 0 ? step : (withIndex ? scores.with : scores.without)) ?? '–'

  return (
    <section className="index-demo" aria-label="Animation : chercher avec et sans index">
      <pre tabIndex={0}><code>SELECT * FROM billets WHERE voyageur_id = {wanted};</code></pre>
      <div className="q-controls">
        <button type="button" className="button primary" disabled={!data} onClick={() => search(indexed)}>Chercher</button>
        <button type="button" className="button secondary" disabled={!data} aria-pressed={indexed} onClick={() => {
          clear()
          setIndexed(!indexed)
          if (!indexed) search(true)
        }}>{indexed ? 'Retirer l’index' : 'Créer l’index'}</button>
        <label>Voyageur{' '}
          <select value={wanted} disabled={!data} onChange={(event) => {
            clear()
            setScores({})
            setWanted(Number(event.target.value))
          }}>
            {(data?.travellers ?? [7]).map((id) => <option key={id}>{id}</option>)}
          </select>
        </label>
      </div>
      {data && indexed && (
        <div>
          <p>L’index, trié par numéro de voyageur</p>
          <div className="cells" aria-hidden="true">{data.travellers.map((id, at) => <i key={id} className={state('index', at)}>{id}</i>)}</div>
        </div>
      )}
      <div>
        <p>{data ? `Les ${data.tickets.length} billets de la table, avec leur numéro de voyageur` : 'Chargement des billets…'}</p>
        <div className="cells" aria-hidden="true">{(data?.tickets ?? Array<string>(90).fill('')).map((id, at) => <i key={at} className={state('table', at)}>{id}</i>)}</div>
      </div>
      <dl className="reads">
        <div><dd>{score(false)}</dd><dt>lectures sans index</dt></div>
        <div><dd>{score(true)}</dd><dt>lectures avec index</dt></div>
      </dl>
      {data && <p aria-live="polite">Le plan de SQLite : « <code>{indexed ? data.search : data.scan}</code> ». {indexed ? 'Il va droit au but.' : 'Il lit toute la table.'}</p>}
    </section>
  )
}
