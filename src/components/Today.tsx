import { dailyExercise, dayNumber } from '../../shared/content/index.ts'
import { maxXp, DAILY_FACTOR } from '../../shared/progress.ts'
import { today, useGame } from '../game.tsx'
import { FlapBoard } from './FlapBoard.tsx'

const DAYS = ['lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.', 'dim.']

const dayFrom = (n: number) => new Date(n * 86_400_000).toISOString().slice(0, 10)
const longDate = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', timeZone: 'UTC' })

/** Le tableau de gare du train du jour, avec la semaine en cours. */
export function TodayBoard() {
  const { stats } = useGame()
  const day = today()
  const exercise = dailyExercise(day)
  // Le 1er janvier 1970 était un jeudi : le décalage de 3 met lundi à 0.
  const weekday = (dayNumber(day) + 3) % 7
  const monday = dayNumber(day) - weekday
  return (
    <div className="board">
      <FlapBoard lines={[longDate(day), exercise.title, `${maxXp(exercise) * DAILY_FACTOR} XP`]} />
      <ol className="week" aria-label="Trains du jour réussis cette semaine">
        {DAYS.map((name, i) => {
          const done = stats.daily.has(dayFrom(monday + i))
          return (
            <li key={name} className={[done && 'done', i === weekday && 'today'].filter(Boolean).join(' ')} aria-current={i === weekday ? 'date' : undefined}>
              <span aria-hidden="true">{done ? '✓' : i === weekday ? '×2' : ''}</span>
              {name}
              {done && <span className="sr-only"> réussi</span>}
            </li>
          )
        })}
      </ol>
    </div>
  )
}

export function TodayAction() {
  const { stats } = useGame()
  return stats.daily.has(today()) ? (
    <p className="today-done">Réussi ! Le prochain train part demain. <a href="#/defis/jour">Revoir le défi</a></p>
  ) : (
    <a className="button primary" href="#/defis/jour">Prendre le train du jour</a>
  )
}
