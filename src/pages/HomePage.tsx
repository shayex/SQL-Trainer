import { EXERCISES, LESSONS, LINES, type Lesson } from '../../shared/content/index.ts'
import { BADGES } from '../../shared/progress.ts'
import { Poster, SceneryControls, useScenery } from '../components/Poster.tsx'
import { Stamp } from '../components/Stamp.tsx'
import { TodayAction, TodayBoard } from '../components/Today.tsx'
import { useGame } from '../game.tsx'
import { lessonPath } from '../router.ts'
import { useTrain } from '../train.ts'

const isDone = (lesson: Lesson, done: Set<string>) => lesson.exercises.every((exercise) => done.has(exercise.id))

export function HomePage() {
  const { stats, badges } = useGame()
  const scenery = useScenery()
  const { train } = useTrain()
  const next = LESSONS.find(({ lesson }) => !isDone(lesson, stats.done))
  const started = stats.network > 0
  // Reprendre au premier exercice restant, sans repasser par un cours déjà entamé.
  const pending = next?.lesson.exercises.findIndex((exercise) => !stats.done.has(exercise.id)) ?? 0

  return (
    <>
      <section className={['hero', started && 'compact', scenery.paused && 'paused'].filter(Boolean).join(' ')} data-scene={scenery.current}>
        <Poster snow={scenery.snow} train={train} />
        <div className="hero-text">
          <h1>{!started ? 'Apprends le SQL, gare après gare' : next ? `Prochain arrêt : ${next.lesson.title.toLowerCase()}` : 'Terminus, tout le réseau est à toi'}</h1>
          <p>
            {!started
              ? `Des cours courts et ${EXERCISES.length} exercices à résoudre avec de vraies requêtes, directement dans ton navigateur.`
              : next
                ? `Ligne ${next.line.number}, ${next.line.title.toLowerCase()}. ${stats.network} sur ${EXERCISES.length} exercices réussis.`
                : 'Tous les exercices sont réussis. La voie libre t’attend pour continuer à explorer.'}
          </p>
          {next ? (
            <a className="button primary" href={lessonPath(next.lesson.id, pending)}>{started ? 'Reprendre le voyage' : 'Monter à bord'}</a>
          ) : (
            <a className="button primary" href="#/voie-libre">Aller sur la voie libre</a>
          )}
        </div>
        <SceneryControls scenery={scenery} />
      </section>

      <section className="band soft split" aria-labelledby="today-title">
        <div className="stack">
          <h2 id="today-title">Le train du jour</h2>
          <p className="lead">Un défi par jour, qui compte double. Et pour changer d’air : <a href="#/defis">trois enquêtes, un atelier de réparation et des résultats à deviner</a>.</p>
          <TodayAction />
        </div>
        <TodayBoard />
      </section>

      <section className="band network" aria-labelledby="network-title">
        <h2 id="network-title">Le réseau</h2>
        <p className="lead">Neuf lignes, de la première requête aux coulisses de la base. Toutes sont ouvertes : pars d’où tu veux.</p>
        {LINES.map((line) => {
          const total = line.lessons.reduce((sum, lesson) => sum + lesson.exercises.length, 0)
          const finished = line.lessons.reduce((sum, lesson) => sum + lesson.exercises.filter((e) => stats.done.has(e.id)).length, 0)
          return (
            <article className="line" key={line.id} style={{ '--line': line.color } as React.CSSProperties}>
              <header>
                <span className="line-number" aria-hidden="true">{line.number}</span>
                <div>
                  <h3><span className="sr-only">Ligne {line.number} : </span>{line.title}</h3>
                  <p>{line.description}</p>
                  <p className="count">{finished} / {total} exercices</p>
                </div>
              </header>
              <ol className="stations">
                {line.lessons.map((lesson) => {
                  const done = isDone(lesson, stats.done)
                  const isNext = lesson === next?.lesson
                  return (
                    <li key={lesson.id} className={done ? 'done' : isNext ? 'next' : undefined}>
                      <a href={lessonPath(lesson.id)}>
                        <b>{lesson.title}</b>
                        <span>{lesson.summary}</span>
                        {done && <span className="sr-only">Terminée</span>}
                        {isNext && <em>Prochain arrêt</em>}
                      </a>
                    </li>
                  )
                })}
              </ol>
            </article>
          )
        })}
      </section>

      <section className="band teal stamps-band split" aria-labelledby="stamps-title">
          <div>
            <h2 id="stamps-title">Chaque étape laisse un tampon</h2>
            <p className="lead">Chaque exercice réussi rapporte de l’XP, avec un bonus du premier coup. Les tampons récompensent les lignes terminées et la régularité.</p>
            <a className="button on-dark" href="#/carnet">Ouvrir mon carnet</a>
          </div>
          <div className="stamp-row">
            {BADGES.slice(0, 6).map((badge) => <Stamp key={badge.id} badge={badge} earned={badges.has(badge.id)} />)}
          </div>
      </section>
      <footer className="band footer">Les données du réseau (horaires, voyageurs, salaires) sont inventées pour les exercices.</footer>
    </>
  )
}
