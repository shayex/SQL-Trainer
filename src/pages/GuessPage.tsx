import { useCallback, useEffect, useRef, useState } from 'react'
import { ROUNDS, type Question } from '../../shared/content/reading.ts'
import type { ResultSet } from '../../shared/engine.ts'
import { Arrival } from '../components/Arrival.tsx'
import { Cell } from '../components/ResultTable.tsx'
import { Text } from '../components/Text.tsx'
import { useGame, type Reward } from '../game.tsx'
import { sqlClient } from '../sql/client.ts'

interface Option {
  result: ResultSet
  right: boolean
}

/** Exécute les trois requêtes et mélange leurs tableaux. */
async function prepare(question: Question): Promise<Option[]> {
  const options = await Promise.all(
    [question.sql, ...question.decoys].map(async (sql, i) => {
      const reply = await sqlClient.run(sql)
      if (!reply.ok) throw new Error(reply.error)
      return { result: reply.outcome.results[0], right: i === 0 }
    }),
  )
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[options[i], options[j]] = [options[j], options[i]]
  }
  return options
}

const NOTHING: Reward = { xp: 0, badges: [], levelUp: null, unlocked: [] }

export function GuessPage({ number }: { number: number }) {
  const round = ROUNDS[number - 1]
  const { complete } = useGame()
  /** Les questions à venir : une question ratée revient à la fin. */
  const [queue, setQueue] = useState(round.questions)
  const [missed, setMissed] = useState<ReadonlySet<string>>(new Set())
  const [passed, setPassed] = useState<ReadonlySet<string>>(new Set())
  const [options, setOptions] = useState<Option[] | null>(null)
  const [failure, setFailure] = useState('')
  const [pick, setPick] = useState<number | null>(null)
  const [reward, setReward] = useState(NOTHING)
  const nextButton = useRef<HTMLButtonElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const question = queue[0] as Question | undefined

  const deal = useCallback(() => {
    if (!question) return
    let current = true
    setOptions(null)
    setFailure('')
    prepare(question).then(
      (ready) => current && setOptions(ready),
      (error: unknown) => current && setFailure(error instanceof Error ? error.message : String(error)),
    )
    return () => {
      current = false
    }
    // La file change à chaque tour : une même question reposée est de nouveau mélangée.
  }, [queue])
  useEffect(deal, [deal])
  // La réponse donnée, le clavier passe au bouton suivant.
  useEffect(() => {
    if (pick !== null) nextButton.current?.focus({ preventScroll: true })
  }, [pick])

  const answer = (index: number) => {
    if (!options || !question || pick !== null) return
    setPick(index)
    if (!options[index].right) {
      setMissed(new Set([...missed, question.id]))
      return
    }
    setPassed(new Set([...passed, question.id]))
    const gain = complete(question.id, { firstTry: !missed.has(question.id), hint: false, solution: false })
    setReward((total) => ({ xp: total.xp + gain.xp, badges: [...total.badges, ...gain.badges], levelUp: gain.levelUp ?? total.levelUp, unlocked: [...total.unlocked, ...gain.unlocked] }))
  }

  const advance = () => {
    if (!options || !question || pick === null) return
    setQueue(options[pick].right ? queue.slice(1) : [...queue.slice(1), question])
    setPick(null)
    // Les tableaux de la question précédente ne doivent pas rester sous la nouvelle.
    setOptions(null)
    heading.current?.focus({ preventScroll: true })
  }

  const success = pick !== null && options?.[pick].right
  const first = round.questions.length - missed.size
  const next = number < ROUNDS.length ? { href: `#/defis/devine/${number + 1}`, label: `Série suivante : ${ROUNDS[number].title.toLowerCase()}` } : { href: '#/defis', label: 'Retour aux défis' }
  return (
    <div className="lesson guess" style={{ '--line': '#1f5fae' } as React.CSSProperties}>
      <div className="lesson-head">
        <p><a href="#/defis">Défis</a> <span aria-hidden="true">/</span> Série {number}, {round.title.toLowerCase()}</p>
        <h1>Devine le résultat</h1>
      </div>
      <p className="dots" role="img" aria-label={`${passed.size} sur ${round.questions.length} trouvées`}>
        {round.questions.map((item) => <i key={item.id} className={passed.has(item.id) ? 'right' : missed.has(item.id) ? 'wrong' : undefined} />)}
      </p>
      {question ? (
        <>
          <pre tabIndex={0}><code>{question.sql}</code></pre>
          <h2 ref={heading} tabIndex={-1}>Quel tableau obtient-on ?</h2>
          {failure ? (
            <p className="message error" role="alert">{failure} <button type="button" className="link" onClick={() => deal()}>Réessayer</button></p>
          ) : options ? (
            <div className="options">
              {options.map(({ result, right }, i) => (
                <button key={i} type="button" disabled={pick !== null} className={pick === null ? undefined : right ? 'right' : i === pick ? 'wrong' : 'other'} onClick={() => answer(i)}>
                  <span className="option-head">{result.columns.map((name, c) => <span key={c}>{name}</span>)}</span>
                  {result.rows.map((row, r) => <span key={r}>{row.map((value, c) => <span key={c}><Cell value={value} /></span>)}</span>)}
                  {pick !== null && right && <span className="sr-only">Bonne réponse</span>}
                </button>
              ))}
            </div>
          ) : (
            <p className="hint-line">Préparation des tableaux…</p>
          )}
          <div className="guess-feedback" aria-live="polite">
            {pick !== null && (
              <>
                <p className={`message ${success ? 'good' : 'wrong'}`}><b>{success ? 'Bien vu !' : 'Raté, elle reviendra à la fin.'}</b> <Text>{question.why}</Text></p>
                <button ref={nextButton} type="button" className="button primary" onClick={advance}>{queue.length === 1 && success ? 'Voir mon score' : 'Question suivante'}</button>
              </>
            )}
          </div>
        </>
      ) : (
        <Arrival title="Série terminée !" finding={`${first} sur ${round.questions.length} du premier coup.`} reward={reward} rail={{ stops: ROUNDS.length, to: number }} next={next} />
      )}
    </div>
  )
}
