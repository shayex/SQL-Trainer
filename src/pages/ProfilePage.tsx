import { EXERCISES, LINES } from '../../shared/content/index.ts'
import { CASES } from '../../shared/content/cases.ts'
import { INVESTIGATION } from '../../shared/content/investigation.ts'
import { QUESTIONS } from '../../shared/content/reading.ts'
import { WORKSHOP } from '../../shared/content/workshop.ts'
import { BADGES } from '../../shared/progress.ts'
import { Depot } from '../components/Poster.tsx'
import { Stamp } from '../components/Stamp.tsx'
import { useGame } from '../game.tsx'
import { useTrain } from '../train.ts'

const JOURNEYS = [
  ...LINES.map((line) => ({ mark: String(line.number), title: line.title, color: line.color, ids: line.lessons.flatMap((lesson) => lesson.exercises.map((exercise) => exercise.id)) })),
  { mark: 'A', title: 'Atelier de réparation', color: '#4a5560', ids: WORKSHOP.map((exercise) => exercise.id) },
  { mark: 'E', title: 'Enquêtes', color: '#8b1e3f', ids: [...INVESTIGATION, ...CASES.map((entry) => entry.exercise)].map((exercise) => exercise.id) },
  { mark: 'D', title: 'Devine le résultat', color: '#1f5fae', ids: QUESTIONS.map((question) => question.id) },
]

export function ProfilePage() {
  const { account, username, stats, level, streak, badges } = useGame()
  const { train } = useTrain()
  const figures = [
    { value: `${stats.network} / ${EXERCISES.length}`, label: 'exercices des lignes' },
    { value: stats.perfect, label: 'du premier coup, sans aide' },
    { value: streak, label: streak > 1 ? 'jours de suite' : 'jour de suite' },
    { value: stats.bestStreak, label: 'record de jours de suite' },
    { value: stats.daily.size, label: stats.daily.size > 1 ? 'trains du jour réussis' : 'train du jour réussi' },
  ]
  return (
    <>
      <section className="band rank">
        <h1>{username ? `Le carnet de ${username}` : 'Mon carnet'}</h1>
        <div className="rank-row">
          <p className="rank-level"><b>{level.number}</b><span>{level.title}</span></p>
          <div className="rank-bar">
            <p><b>{stats.xp} XP</b> {level.next ? `Encore ${level.next.xp - stats.xp} XP avant « ${level.next.title} »` : 'Niveau maximum atteint'}</p>
            <div className="meter"><i style={{ width: `${level.ratio * 100}%` }} /></div>
          </div>
        </div>
        <dl className="figures">
          {figures.map((figure) => <div key={figure.label}><dt>{figure.label}</dt><dd>{figure.value}</dd></div>)}
        </dl>
        {(account === 'guest' || account === 'unavailable') && (
          <p className="guest">
            Ta progression est enregistrée dans ce navigateur seulement.
            {account === 'guest' && <> <a href="#/compte">Crée un compte</a> pour la retrouver partout.</>}
          </p>
        )}
      </section>
      <section aria-labelledby="train-title">
        <Depot train={train} />
        <div className="band depot-caption">
          <h2 id="train-title">{train.name || 'Ton train à toi'}</h2>
          <a className="button primary" href="#/train">Personnaliser mon train</a>
        </div>
      </section>
      <section className="band">
        <h2>Tampons <small>{badges.size} sur {BADGES.length}</small></h2>
        <div className="stamp-grid">{BADGES.map((badge) => <Stamp key={badge.id} badge={badge} earned={badges.has(badge.id)} />)}</div>
      </section>
      <section className="band">
        <h2>Avancement</h2>
        <ul className="line-progress">
          {JOURNEYS.map(({ mark, title, color, ids }) => {
            const done = ids.filter((id) => stats.done.has(id) || stats.questions.has(id)).length
            return (
              <li key={mark} style={{ '--line': color } as React.CSSProperties}>
                <span className="line-number small" aria-hidden="true">{mark}</span>
                <span>{title}</span>
                <span className="meter"><i style={{ width: `${(done / ids.length) * 100}%` }} /></span>
                <span className="count">{done} / {ids.length}</span>
              </li>
            )
          })}
        </ul>
      </section>
    </>
  )
}
