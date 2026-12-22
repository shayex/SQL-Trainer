import { useEffect, useState } from 'react'
import { CASES } from '../../shared/content/cases.ts'
import { PASSENGERS } from '../../shared/content/investigation.ts'
import { Arrival } from '../components/Arrival.tsx'
import { Portrait } from '../components/Portrait.tsx'
import { Text } from '../components/Text.tsx'
import { failureView, toView, Workbench, type View } from '../components/Workbench.tsx'
import { useGame, type Reward } from '../game.tsx'
import { sqlClient } from '../sql/client.ts'
import { readJson, writeJson } from '../storage.ts'

const ACCUSATIONS = 2

interface File {
  sql: string
  /** Suspects écartés par le joueur. */
  cleared: string[]
  /** Innocents accusés à tort. */
  accused: string[]
  hints: number
  solved: boolean
}

function readFile(id: string): File {
  const saved = (readJson(`case:${id}`) ?? {}) as Partial<File>
  const names = (value: unknown) => (Array.isArray(value) ? PASSENGERS.filter((name) => value.includes(name)) : [])
  return {
    sql: typeof saved.sql === 'string' ? saved.sql : '',
    cleared: names(saved.cleared),
    accused: names(saved.accused),
    hints: typeof saved.hints === 'number' ? saved.hints : 0,
    solved: saved.solved === true,
  }
}

/** Une affaire libre : on interroge la base comme on veut, puis on accuse. */
export function CasePage({ number }: { number: number }) {
  const { exercise, color, story, tables, culprit, alibis, ending, hints } = CASES[number - 1]
  const { complete } = useGame()
  const [file, setFile] = useState(() => readFile(exercise.id))
  const [view, setView] = useState<View>({ kind: 'empty' })
  const [busy, setBusy] = useState(false)
  const [selected, setSelected] = useState<string | null>(null)
  const [reward, setReward] = useState<Reward | null>(null)
  useEffect(() => writeJson(`case:${exercise.id}`, file), [exercise.id, file])
  const update = (change: Partial<File>) => setFile((current) => ({ ...current, ...change }))

  const left = ACCUSATIONS - file.accused.length
  const lost = !file.solved && left <= 0
  const over = file.solved || lost
  const out = (name: string) => (over ? name !== culprit : file.cleared.includes(name) || file.accused.includes(name))

  const run = async () => {
    setBusy(true)
    try {
      setView(toView(await sqlClient.run(file.sql, exercise.world)))
    } catch (error) {
      setView(failureView(error))
    } finally {
      setBusy(false)
    }
  }

  const accuse = (name: string) => {
    setSelected(null)
    const right = name === culprit
    const accused = right ? file.accused : [...file.accused, name]
    update({ accused, solved: right })
    if (right || accused.length >= ACCUSATIONS) {
      setReward(complete(exercise.id, { firstTry: accused.length === 0, hint: file.hints > 0, solution: !right }))
    }
  }

  const restart = () => {
    setReward(null)
    setSelected(null)
    update({ cleared: [], accused: [], hints: 0, solved: false })
  }

  const wrong = file.accused.at(-1)
  const next = number < CASES.length ? { href: `#/defis/affaire/${number + 1}`, label: 'Affaire suivante' } : { href: '#/defis', label: 'Retour aux défis' }
  return (
    <div className="lesson" style={{ '--line': color } as React.CSSProperties}>
      <div className="lesson-head">
        <p><a href="#/defis">Défis</a> <span aria-hidden="true">/</span> Affaire {number} sur {CASES.length}</p>
        <h1>{exercise.title}</h1>
        <div className="head-gap" />
      </div>
      <div className="lesson-body">
        <article className="course">
          {story.map((paragraph) => <p key={paragraph}><Text>{paragraph}</Text></p>)}
          <div className="case-suspects">
            <h2>{over ? 'Affaire classée' : 'Les suspects'}</h2>
            {!over && <p className="meta">Interroge la base à ta façon, puis choisis un portrait. Il te reste {left > 1 ? `${left} accusations` : 'une seule accusation'}.</p>}
            <ul className="lineup">
              {PASSENGERS.map((name) => (
                <li key={name} className={over && name === culprit ? 'found' : out(name) ? 'cleared' : undefined}>
                  <button type="button" disabled={over} aria-pressed={selected === name} onClick={() => setSelected(selected === name ? null : name)}>
                    <Portrait name={name} />
                    <span>{name}</span>
                    {out(name) && <span className="sr-only">, hors de cause</span>}
                  </button>
                </li>
              ))}
            </ul>
            <div aria-live="polite">
              {wrong && !file.solved && <p className="message wrong"><b>Ce n’est pas {wrong}.</b> <Text>{alibis[wrong]}</Text></p>}
              {over && !reward && <p className="message good"><Text>{ending}</Text></p>}
            </div>
            {selected && !over && (
              <div className="case-actions" role="group" aria-label={selected}>
                {!file.accused.includes(selected) && (
                  <button type="button" className="button secondary" onClick={() => {
                    update({ cleared: file.cleared.includes(selected) ? file.cleared.filter((name) => name !== selected) : [...file.cleared, selected] })
                    setSelected(null)
                  }}>{file.cleared.includes(selected) ? 'Remettre sur la liste' : `Écarter ${selected}`}</button>
                )}
                {!file.accused.includes(selected) && <button type="button" className="button primary" onClick={() => accuse(selected)}>Accuser {selected}</button>}
                {file.accused.includes(selected) && <p>{selected} a un alibi.</p>}
              </div>
            )}
          </div>
          {reward && <Arrival title={file.solved ? 'Affaire classée !' : 'Le coupable t’a échappé.'} finding={ending} reward={reward} rail={{ stops: CASES.length, to: number }} next={next} />}
          <div className="help">
            {hints.slice(0, file.hints).map((hint) => <p key={hint} className="tip"><Text>{hint}</Text></p>)}
            {!over && file.hints < hints.length && (
              <button type="button" className="link" onClick={() => update({ hints: file.hints + 1 })}>{file.hints === 0 ? 'Demander un indice (retire le bonus du premier coup)' : 'Un autre indice'}</button>
            )}
            {over && (
              <>
                <details>
                  <summary>Une requête qui mène au coupable</summary>
                  <pre tabIndex={0}><code>{exercise.solution}</code></pre>
                </details>
                <button type="button" className="link" onClick={restart}>Reprendre l’enquête à zéro</button>
              </>
            )}
          </div>
        </article>
        <div className="bench">
          <Workbench sql={file.sql} onSqlChange={(sql) => update({ sql })} view={view} onView={setView} busy={busy} onRun={run} tables={tables} preview={(sql) => sqlClient.run(sql, exercise.world)} />
        </div>
      </div>
    </div>
  )
}
