import { useEffect, useState, type ReactNode } from 'react'
import type { Exercise } from '../../shared/content/index.ts'
import type { TableInfo } from '../../shared/content/database.ts'
import { maxXp } from '../../shared/progress.ts'
import { useGame, type Reward } from '../game.tsx'
import { sqlClient } from '../sql/client.ts'
import { readWork, writeWork, type Work } from '../storage.ts'
import { Arrival, type Rail } from './Arrival.tsx'
import { Text } from './Text.tsx'
import { failureView, toView, Workbench, type View } from './Workbench.tsx'

interface Props {
  exercise: Exercise
  /** Identifiant enregistré dans la progression, s'il diffère de celui de l'exercice. */
  completionId?: string
  xpFactor?: number
  next: { href: string; label: string }
  rail: Rail
  help?: { href: string; label: string }
  tables?: TableInfo[]
  /** Texte placé avant l'énoncé. */
  intro?: ReactNode
  /** Contenu placé sous les aides. */
  aside?: ReactNode
  /** Phrase affichée à la réussite. */
  finding?: string
}

type Verdict = { kind: 'success'; reward: Reward } | { kind: 'wrong'; message: string } | null

export function ExercisePlayer({ exercise, completionId = exercise.id, xpFactor = 1, next, rail, help, tables, intro, aside, finding }: Props) {
  const { progress, complete } = useGame()
  const starter = exercise.starter ?? ''
  const [work, setWork] = useState<Work>(() => readWork(completionId) ?? { sql: starter, failed: false, hint: false, solution: false })
  const [view, setView] = useState<View>({ kind: 'empty' })
  const [verdict, setVerdict] = useState<Verdict>(null)
  const [busy, setBusy] = useState(false)
  const done = progress.completions.some((completion) => completion.id === completionId)

  useEffect(() => writeWork(completionId, work), [completionId, work])
  const update = (change: Partial<Work>) => setWork((current) => ({ ...current, ...change }))

  const act = async (action: () => Promise<void>) => {
    setBusy(true)
    setVerdict(null)
    try {
      await action()
    } catch (error) {
      setView(failureView(error))
    } finally {
      setBusy(false)
    }
  }

  const run = () => act(async () => setView(toView(await sqlClient.run(work.sql, exercise.world))))

  const validate = () =>
    act(async () => {
      const reply = await sqlClient.check(work.sql, exercise.id)
      if (reply.status === 'correct') {
        setView({ kind: 'outcome', outcome: reply.outcome })
        setVerdict({ kind: 'success', reward: complete(completionId, { firstTry: !work.failed, hint: work.hint, solution: work.solution }) })
        return
      }
      update({ failed: true })
      if (reply.status === 'error') setView({ kind: 'error', message: reply.message })
      else {
        setView({ kind: 'outcome', outcome: reply.outcome, expected: reply.expected, diff: reply.diff })
        setVerdict({ kind: 'wrong', message: reply.message })
      }
    })

  return (
    <div className="lesson-body">
      <article className="course">
        {intro}
        <h2>{exercise.title}</h2>
        <p className="prompt"><Text>{exercise.prompt}</Text></p>
        <p className="meta">
          {['Facile', 'Moyen', 'Difficile'][exercise.difficulty - 1]}, {done ? 'déjà réussi' : `jusqu’à ${maxXp(exercise) * xpFactor} XP`}
        </p>

        <div className="help">
          {work.hint ? (
            <p className="tip"><Text>{exercise.hint}</Text></p>
          ) : (
            <button type="button" className="link" onClick={() => update({ hint: true })}>Voir un indice{!done && ' (retire le bonus du premier coup)'}</button>
          )}
          {work.solution || done ? (
            <details open={work.solution && !done}>
              <summary>Une solution possible</summary>
              <pre tabIndex={0}><code>{exercise.solution}</code></pre>
            </details>
          ) : (
            work.failed && <button type="button" className="link" onClick={() => update({ solution: true })}>Voir la solution (divise l’XP par deux)</button>
          )}
          {starter && work.sql !== starter && (
            <button type="button" className="link" onClick={() => update({ sql: starter })}>Revenir à la requête de départ</button>
          )}
          {help && <a href={help.href}>{help.label}</a>}
        </div>
        {aside}
      </article>
      <div className="bench">
        <Workbench
          sql={work.sql}
          onSqlChange={(sql) => update({ sql })}
          view={view}
          onView={setView}
          busy={busy}
          onRun={run}
          tables={tables}
          preview={(sql) => sqlClient.run(sql, exercise.world)}
          actions={<button type="button" className="button primary" onClick={validate} disabled={busy || !work.sql.trim()}>Valider</button>}
          feedback={
            verdict?.kind === 'success' ? (
              <Arrival reward={verdict.reward} next={next} rail={rail} finding={finding} />
            ) : verdict?.kind === 'wrong' ? (
              <p className="message wrong"><Text>{verdict.message}</Text></p>
            ) : null
          }
        />
      </div>
    </div>
  )
}
