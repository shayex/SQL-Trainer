import { useRef, useState } from 'react'
import { LESSONS, type Lesson, type Line } from '../../shared/content/index.ts'
import { ExercisePlayer } from '../components/ExercisePlayer.tsx'
import { IndexDemo } from '../components/IndexDemo.tsx'
import { QueryPlayer } from '../components/QueryPlayer.tsx'
import { Text } from '../components/Text.tsx'
import { failureView, toView, Workbench, type View } from '../components/Workbench.tsx'
import { useGame } from '../game.tsx'
import { lessonPath } from '../router.ts'
import { sqlClient } from '../sql/client.ts'

interface Props {
  line: Line
  lesson: Lesson
  step: number
}

export function LessonPage({ line, lesson, step }: Props) {
  const { stats } = useGame()
  const exercise = lesson.exercises[step - 1]
  const following = LESSONS[LESSONS.findIndex((entry) => entry.lesson === lesson) + 1]
  const next =
    step < lesson.exercises.length
      ? { href: lessonPath(lesson.id, step + 1), label: 'Exercice suivant' }
      : following
        ? { href: lessonPath(following.lesson.id), label: `Gare suivante : ${following.lesson.title.toLowerCase()}` }
        : { href: '#/carnet', label: 'Voir mon carnet' }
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
      {exercise ? (
        <ExercisePlayer exercise={exercise} next={next} rail={{ stops: lesson.exercises.length, to: step }} help={{ href: lessonPath(lesson.id), label: 'Relire le cours' }} />
      ) : (
        <CourseStep lesson={lesson} />
      )}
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
          if ('animation' in block) return <QueryPlayer key={i} id={block.animation} />
          if ('demo' in block) return <IndexDemo key={i} />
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
