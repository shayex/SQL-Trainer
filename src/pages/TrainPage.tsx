import { COACHES, ENGINES, NAME_LENGTH, PAINTS, type Part } from '../../shared/train.ts'
import { LEVELS } from '../../shared/progress.ts'
import { Depot } from '../components/Poster.tsx'
import { useGame } from '../game.tsx'
import { useTrain, type TrainChoice } from '../train.ts'

const SECTIONS: { key: 'paint' | 'engine' | 'coach'; title: string; parts: readonly Part[] }[] = [
  { key: 'paint', title: 'Couleur', parts: PAINTS },
  { key: 'engine', title: 'Locomotive', parts: ENGINES },
  { key: 'coach', title: 'Voitures', parts: COACHES },
]

export function TrainPage() {
  const { level } = useGame()
  const { train, update } = useTrain()
  const chosen: TrainChoice = { ...train, paint: train.paint.id }
  const all = [...PAINTS, ...ENGINES, ...COACHES]
  const open = all.filter((part) => part.level <= level.number).length
  const next = LEVELS[level.number]
  return (
    <>
      <section className="band train-head">
        <h1>Ton train à toi</h1>
        <p className="lead">
          Il roule sur l’affiche d’accueil et t’attend à chaque bonne réponse. {open} pièces sur {all.length} sont à toi.
          {next && ` La suite arrive au niveau ${level.number + 1}, « ${next.title} », dans ${next.xp - level.xp} XP.`}
        </p>
      </section>
      <Depot train={train} />
      <section className="band train-options">
        <div>
          <label htmlFor="train-name"><h2>Nom</h2></label>
          <input id="train-name" type="text" value={train.name} maxLength={NAME_LENGTH} placeholder="Peint sur les voitures" autoComplete="off" onChange={(event) => update({ name: event.target.value })} />
        </div>
        {SECTIONS.map(({ key, title, parts }) => (
          <div key={key} role="group" aria-labelledby={`train-${key}`}>
            <h2 id={`train-${key}`}>{title}</h2>
            <div className="choices">
              {parts.map((part) => {
                const locked = part.level > level.number
                const paint = PAINTS.find((other) => other === part)
                return (
                  <button key={part.id} type="button" aria-pressed={chosen[key] === part.id} disabled={locked} onClick={() => update({ [key]: part.id })}>
                    {paint && <i style={{ background: `linear-gradient(90deg, ${paint.body} 62%, ${paint.band} 62%)` }} />}
                    <span>{part.name}{locked && <small>Niveau {part.level}</small>}</span>
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </section>
    </>
  )
}
