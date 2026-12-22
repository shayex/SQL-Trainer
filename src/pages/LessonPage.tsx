import { useEffect, useRef, useState } from 'react'
import { LESSONS, type Exercise, type Lesson, type Line } from '../../shared/content/index.ts'
import { maxXp } from '../../shared/progress.ts'
import { Stamp } from '../components/Stamp.tsx'
import { Text } from '../components/Text.tsx'
import { failureView, toView, Workbench, type View } from '../components/Workbench.tsx'
import { useGame, type Reward } from '../game.tsx'
import { lessonPath } from '../router.ts'
import { sqlClient } from '../sql/client.ts'
import { readWork, writeWork, type Work } from '../storage.ts'

interface Props {
  line: Line
  lesson: Lesson
  step: number
}

export function LessonPage({ line, lesson, step }: Props) {
  const { stats } = useGame()
  const exercise = lesson.exercises[step - 1]
  return (
    <div className="lesson" style={{ '--line': line.color } as React.CSSProperties}>
      <div className="lesson-head">
        <p><a href="#/">Réseau</a> <span aria-hidden="true">/</span> <span className="line-number small" aria-hidden="true">{line.number}</span> {line.title}</p>
        <h1>{lesson.title}</h1>
        <nav aria-label="Étapes de la leçon">
          <ol className="steps">
            <li className={step > 0 ? 'done' : undefined}><a href={lessonPath(lesson.id)} aria-current={step === 0 ? 'step' : undefined}>Cours</a></li>
            {lesson.exercises.map((item, i) => (
              <li key={item.id} className={stats.done.has(item.id) ? 'done' : undefined}>
                <a href={lessonPath(lesson.id, i + 1)} aria-current={step === i + 1 ? 'step' : undefined}>
                  Exercice {i + 1}{stats.done.has(item.id) && <span className="sr-only">, réussi</span>}
                </a>
              </li>
            ))}
          </ol>
        </nav>
      </div>
      {exercise ? <ExerciseStep lesson={lesson} exercise={exercise} step={step} /> : <CourseStep lesson={lesson} />}
    </div>
  )
}

function CourseStep({ lesson }: { lesson: Lesson }) {
  const firstExample = lesson.course.find((block) => typeof block === 'object' && 'sql' in block) as { sql: string } | undefined
  const [sql, setSql] = useState(firstExample?.sql ?? '')
  const [view, setView] = useState<View>({ kind: 'empty' })
  const [busy, setBusy] = useState(false)
  const bench = useRef<HTMLDivElement>(null)

  const run = async (query: string) => {
    setBusy(true)
    try {
      setView(toView(await sqlClient.run(query)))
    } catch (error) {
      setView(failureView(error))
    } finally {
      setBusy(false)
    }
  }

  const tryExample = (example: string) => {
    setSql(example)
    void run(example)
    // Sur petit écran, l'atelier est sous le cours.
    if (window.matchMedia('(max-width: 900px)').matches) bench.current?.scrollIntoView({ block: 'start' })
  }

  return (
    <div className="lesson-body">
      <article className="course">
        {lesson.course.map((block, i) => {
          if (typeof block === 'string') return <p key={i}><Text>{block}</Text></p>
          if ('h' in block) return <h2 key={i}>{block.h}</h2>
          if ('tip' in block) return <p key={i} className="tip"><Text>{block.tip}</Text></p>
          if ('list' in block) return <ul key={i}>{block.list.map((item, j) => <li key={j}><Text>{item}</Text></li>)}</ul>
          return (
            <div key={i} className="example">
              <pre tabIndex={0}><code>{block.sql}</code></pre>
              <button type="button" className="link" onClick={() => tryExample(block.sql)}>Essayer cet exemple</button>
            </div>
          )
        })}
        <a className="button primary" href={lessonPath(lesson.id, 1)}>Passer aux exercices</a>
      </article>
      <div className="bench" ref={bench}>
        <Workbench sql={sql} onSqlChange={setSql} view={view} onView={setView} busy={busy} onRun={() => run(sql)} />
      </div>
    </div>
  )
}

type Verdict = { kind: 'success'; reward: Reward } | { kind: 'wrong'; message: string } | null

function ExerciseStep({ lesson, exercise, step }: { lesson: Lesson; exercise: Exercise; step: number }) {
  const { stats, complete } = useGame()
  const [work, setWork] = useState<Work>(() => readWork(exercise.id) ?? { sql: exercise.starter ?? '', failed: false, hint: false, solution: false })
  const [view, setView] = useState<View>({ kind: 'empty' })
  const [verdict, setVerdict] = useState<Verdict>(null)
  const [busy, setBusy] = useState(false)
  const done = stats.done.has(exercise.id)

  useEffect(() => writeWork(exercise.id, work), [exercise.id, work])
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

  const run = () => act(async () => setView(toView(await sqlClient.run(work.sql))))

  const validate = () =>
    act(async () => {
      const reply = await sqlClient.check(work.sql, exercise.id)
      if (reply.status === 'correct') {
        setView({ kind: 'outcome', outcome: reply.outcome })
        setVerdict({ kind: 'success', reward: complete(exercise.id, { firstTry: !work.failed, hint: work.hint, solution: work.solution }) })
        return
      }
      update({ failed: true })
      if (reply.status === 'error') setView({ kind: 'error', message: reply.message })
      else {
        setView({ kind: 'outcome', outcome: reply.outcome, expected: reply.expected })
        setVerdict({ kind: 'wrong', message: reply.message })
      }
    })

  return (
    <div className="lesson-body">
      <article className="course">
        <h2>{exercise.title}</h2>
        <p className="prompt"><Text>{exercise.prompt}</Text></p>
        <p className="meta">
          {['Facile', 'Moyen', 'Difficile'][exercise.difficulty - 1]}, {done ? 'déjà réussi' : `jusqu’à ${maxXp(exercise)} XP`}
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
          <a href={lessonPath(lesson.id)}>Relire le cours</a>
        </div>
      </article>
      <div className="bench">
        <Workbench
          sql={work.sql}
          onSqlChange={(sql) => update({ sql })}
          view={view}
          onView={setView}
          busy={busy}
          onRun={run}
          actions={<button type="button" className="button primary" onClick={validate} disabled={busy || !work.sql.trim()}>Valider</button>}
          feedback={
            verdict?.kind === 'success' ? (
              <Success reward={verdict.reward} lesson={lesson} step={step} />
            ) : verdict?.kind === 'wrong' ? (
              <p className="message wrong"><Text>{verdict.message}</Text></p>
            ) : null
          }
        />
      </div>
    </div>
  )
}

function Success({ reward, lesson, step }: { reward: Reward; lesson: Lesson; step: number }) {
  const following = LESSONS[LESSONS.findIndex((entry) => entry.lesson === lesson) + 1]
  const next =
    step < lesson.exercises.length
      ? { href: lessonPath(lesson.id, step + 1), label: 'Exercice suivant' }
      : following
        ? { href: lessonPath(following.lesson.id), label: `Gare suivante : ${following.lesson.title.toLowerCase()}` }
        : { href: '#/carnet', label: 'Voir mon carnet' }
  return (
    <div className="ticket">
      <div className="ticket-main">
        <b>Bonne réponse !</b>
        {reward.levelUp && <span>Nouveau niveau : {reward.levelUp}</span>}
        {reward.xp === 0 && <span>Exercice déjà compté, mais l’entraînement paie.</span>}
        <a className="button" href={next.href}>{next.label}</a>
      </div>
      {reward.xp > 0 && <div className="ticket-stub"><b>+{reward.xp}</b> XP</div>}
      {reward.badges.length > 0 && (
        <div className="ticket-badges">{reward.badges.map((badge) => <Stamp key={badge.id} badge={badge} earned />)}</div>
      )}
    </div>
  )
}
