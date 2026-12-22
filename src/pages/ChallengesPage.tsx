import { dailyCompletionId, dailyExercise } from '../../shared/content/index.ts'
import { CASES } from '../../shared/content/cases.ts'
import { CLUES, INVESTIGATION_TABLES, PASSENGERS } from '../../shared/content/investigation.ts'
import { ROUNDS } from '../../shared/content/reading.ts'
import { WORKSHOP } from '../../shared/content/workshop.ts'
import { DAILY_FACTOR } from '../../shared/progress.ts'
import { useEffect, useState, type ReactNode } from 'react'
import { ExercisePlayer } from '../components/ExercisePlayer.tsx'
import { Lineup, Portrait } from '../components/Portrait.tsx'
import { Text } from '../components/Text.tsx'
import { TodayAction, TodayBoard } from '../components/Today.tsx'
import { today, useGame } from '../game.tsx'

/** Nombre d'indices résolus à la suite depuis le début. */
const cluesSolved = (done: Set<string>) => {
  const pending = CLUES.findIndex((clue) => !done.has(clue.exercise.id))
  return pending < 0 ? CLUES.length : pending
}

export function ChallengesPage() {
  const { stats } = useGame()
  const solved = cluesSolved(stats.done)
  const repaired = WORKSHOP.filter((exercise) => stats.done.has(exercise.id)).length
  return (
    <>
      <section className="band teal split">
        <div className="stack">
          <h1>Le train du jour</h1>
          <p className="lead">Un défi différent chaque jour, le même pour tout le monde. Il compte double et prolonge ta série.</p>
          <TodayAction />
        </div>
        <TodayBoard />
      </section>
      <section className="band split">
        <div className="stack">
          <h2>L’affaire du train de nuit</h2>
          <p className="lead">Un parapluie rouge oublié à bord du Lune bleue, douze passagers, six indices. Chaque requête en innocente quelques-uns.</p>
          <p className="count">{solved} indice{solved > 1 ? 's' : ''} sur {CLUES.length}</p>
          <a className="button primary" href={`#/defis/enquete/${Math.min(solved + 1, CLUES.length)}`}>{solved === 0 ? 'Ouvrir l’enquête' : solved === CLUES.length ? 'Relire l’enquête' : 'Reprendre l’enquête'}</a>
        </div>
        <Lineup suspects={solved ? CLUES[solved - 1].suspects : PASSENGERS} />
      </section>
      <section className="band case-band">
        <h2>Deux affaires sans mode d’emploi</h2>
        <p className="lead">Pas d’étapes, pas de consigne : tu fouilles la base comme tu veux, tu écartes les innocents, et tu n’as que deux accusations.</p>
        <ul className="cases">
          {CASES.map(({ exercise, teaser }, i) => {
            const done = stats.done.has(exercise.id)
            return (
              <li key={exercise.id}>
                <h3>{exercise.title}</h3>
                <p>{teaser}</p>
                <div className="faces" aria-hidden="true">{PASSENGERS.slice(i * 6, i * 6 + 6).map((name) => <Portrait key={name} name={name} />)}</div>
                <a className="button on-dark" href={`#/defis/affaire/${i + 1}`} aria-label={`${done ? 'Rouvrir le dossier' : 'Ouvrir le dossier'} : ${exercise.title}`}>{done ? 'Rouvrir le dossier' : 'Ouvrir le dossier'}</a>
              </li>
            )
          })}
        </ul>
      </section>
      <section className="band">
        <h2>Devine le résultat</h2>
        <p className="lead">Lis la requête et choisis le bon tableau parmi trois. Pas de clavier : parfait sur un téléphone.</p>
        <ol className="rounds">
          {ROUNDS.map((round, i) => {
            const found = round.questions.filter((question) => stats.questions.has(question.id)).length
            return (
              <li key={round.title}>
                <a href={`#/defis/devine/${i + 1}`}>
                  <b>{round.title}</b>
                  <span>{round.description}</span>
                  <span className="meter" aria-hidden="true"><i style={{ width: `${(found / round.questions.length) * 100}%` }} /></span>
                  <span className="count">{found} sur {round.questions.length}</span>
                </a>
              </li>
            )
          })}
        </ol>
      </section>
      <section className="band soft">
        <h2>L’atelier de réparation</h2>
        <p className="lead">Douze requêtes en panne attendent sur les voies de garage. Trouve l’erreur et remets-les en service.</p>
        <p className="count">{repaired} sur {WORKSHOP.length} réparées</p>
        <ol className="repairs">
          {WORKSHOP.map((exercise, i) => {
            const done = stats.done.has(exercise.id)
            return (
              <li key={exercise.id} className={done ? 'done' : undefined}>
                <a href={`#/defis/atelier/${i + 1}`}>
                  <b>{exercise.title}</b>
                  <span>{['Facile', 'Moyen', 'Difficile'][exercise.difficulty - 1]}{done && ', réparée'}</span>
                </a>
              </li>
            )
          })}
        </ol>
      </section>
    </>
  )
}

function Frame({ color, title, trail, nav, children }: { color: string; title: string; trail: string; nav?: ReactNode; children: ReactNode }) {
  return (
    <div className="lesson" style={{ '--line': color } as React.CSSProperties}>
      <div className="lesson-head">
        <p><a href="#/defis">Défis</a> <span aria-hidden="true">/</span> {trail}</p>
        <h1>{title}</h1>
        {nav ?? <div className="head-gap" />}
      </div>
      {children}
    </div>
  )
}

export function DailyPage() {
  // Le jour reste celui de l'ouverture, même si minuit passe pendant l'exercice.
  const [day] = useState(today)
  return (
    <Frame color="#8a4b08" trail="Train du jour" title="Le train du jour">
      <ExercisePlayer exercise={dailyExercise(day)} completionId={dailyCompletionId(day)} xpFactor={DAILY_FACTOR} rail={{ stops: 1, to: 1 }} next={{ href: '#/defis', label: 'Voir les autres défis' }} />
    </Frame>
  )
}

export function RepairPage({ number }: { number: number }) {
  const next = number < WORKSHOP.length ? { href: `#/defis/atelier/${number + 1}`, label: 'Requête suivante' } : { href: '#/defis', label: 'Retour aux défis' }
  return (
    <Frame color="#4a5560" trail={`Atelier, requête ${number} sur ${WORKSHOP.length}`} title="Répare la requête">
      <ExercisePlayer exercise={WORKSHOP[number - 1]} rail={{ stops: WORKSHOP.length, to: number }} next={next} />
    </Frame>
  )
}

export function InvestigationPage({ number }: { number: number }) {
  const { stats, account } = useGame()
  const solved = cluesSolved(stats.done)
  const current = Math.min(number, solved + 1, CLUES.length)
  // Un lien direct ne saute pas d'indice. L'adresse est corrigée, sinon réussir l'indice affiché ferait aussitôt passer au suivant.
  useEffect(() => {
    if (account !== 'loading' && current !== number) location.replace(`#/defis/enquete/${current}`)
  }, [account, current, number])
  const clue = CLUES[current - 1]
  const known = stats.done.has(clue.exercise.id) ? clue.suspects : (CLUES[current - 2]?.suspects ?? PASSENGERS)
  const next = current < CLUES.length ? { href: `#/defis/enquete/${current + 1}`, label: 'Indice suivant' } : { href: '#/defis', label: 'Affaire classée' }
  return (
    <Frame
      color="#8b1e3f"
      trail="Enquête"
      title="L’affaire du train de nuit"
      nav={
        <nav aria-label="Indices">
          <ol className="steps">
            {CLUES.map((item, i) => {
              const open = i <= solved
              return (
                <li key={item.exercise.id} className={stats.done.has(item.exercise.id) ? 'done' : undefined}>
                  {open ? <a href={`#/defis/enquete/${i + 1}`} aria-current={current === i + 1 ? 'step' : undefined}>Indice {i + 1}</a> : <span className="locked">Indice {i + 1}<span className="sr-only">, verrouillé</span></span>}
                </li>
              )
            })}
          </ol>
        </nav>
      }
    >
      <ExercisePlayer
        key={clue.exercise.id}
        exercise={clue.exercise}
        tables={INVESTIGATION_TABLES}
        rail={{ stops: CLUES.length, to: current }}
        next={next}
        finding={clue.finding}
        intro={<p className="story"><Text>{clue.story}</Text></p>}
        aside={<Lineup suspects={known} />}
      />
    </Frame>
  )
}
