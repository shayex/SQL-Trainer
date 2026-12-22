import { EXERCISES, LINES } from '../../shared/content/index.ts'
import { INVESTIGATION } from '../../shared/content/investigation.ts'
import { WORKSHOP } from '../../shared/content/workshop.ts'
import { BADGES } from '../../shared/progress.ts'
import { Stamp } from '../components/Stamp.tsx'
import { useGame } from '../game.tsx'

const JOURNEYS = [
  ...LINES.map((line) => ({ mark: String(line.number), title: line.title, color: line.color, ids: line.lessons.flatMap((lesson) => lesson.exercises.map((exercise) => exercise.id)) })),
  { mark: 'A', title: 'Atelier de réparation', color: '#4a5560', ids: WORKSHOP.map((exercise) => exercise.id) },
  { mark: 'E', title: 'Enquête', color: '#8b1e3f', ids: INVESTIGATION.map((exercise) => exercise.id) },
]

export function ProfilePage() {
  const { account, username, stats, level, streak, badges } = useGame()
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
      <section className="band">
        <h2>Tampons <small>{badges.size} sur {BADGES.length}</small></h2>
        <div className="stamp-grid">{BADGES.map((badge) => <Stamp key={badge.id} badge={badge} earned={badges.has(badge.id)} />)}</div>
      </section>
      <section className="band">
        <h2>Avancement</h2>
        <ul className="line-progress">
          {JOURNEYS.map(({ mark, title, color, ids }) => {
            const done = ids.filter((id) => stats.done.has(id)).length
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
