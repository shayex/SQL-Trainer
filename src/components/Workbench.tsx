import { useEffect, useId, useMemo, useState, type KeyboardEvent, type ReactNode } from 'react'
import { TABLES, type TableInfo } from '../../shared/content/database.ts'
import type { Diff } from '../../shared/diff.ts'
import type { ResultSet, RunOutcome, RunReply } from '../../shared/engine.ts'
import { locate } from '../../shared/map.ts'
import { sqlClient } from '../sql/client.ts'
import { DiffTable } from './DiffTable.tsx'
import { Editor } from './Editor.tsx'
import { Memo } from './Memo.tsx'
import { NetworkMap } from './NetworkMap.tsx'
import { ResultTable } from './ResultTable.tsx'
import { Text } from './Text.tsx'

export type View =
  | { kind: 'empty' }
  | { kind: 'error'; message: string }
  | { kind: 'outcome'; outcome: RunOutcome; expected?: ResultSet; diff?: Diff }

export const toView = (reply: RunReply): View => (reply.ok ? { kind: 'outcome', outcome: reply.outcome } : { kind: 'error', message: reply.error })
export const failureView = (error: unknown): View => ({ kind: 'error', message: error instanceof Error ? error.message : String(error) })

interface Props {
  sql: string
  onSqlChange: (sql: string) => void
  view: View
  onView: (view: View) => void
  busy: boolean
  onRun: () => void
  /** Boutons à côté de « Exécuter ». */
  actions?: ReactNode
  /** Message affiché entre l'éditeur et le résultat. */
  feedback?: ReactNode
  tables?: TableInfo[]
  /** Requête d'aperçu d'une table : sur la base neuve ou dans le bac à sable. */
  preview?: (sql: string) => Promise<RunReply>
  /** Onglet Carte. Par défaut, seulement sur la base du réseau. */
  map?: boolean
}

const TABS = { result: 'Résultat', map: 'Carte', tables: 'Tables', memo: 'Mémo' }
type Tab = keyof typeof TABS

const SIDES = { diff: 'Comparaison', mine: 'Ton résultat', expected: 'Résultat attendu' }
type Side = keyof typeof SIDES

/** Le tableau à montrer sur la carte. */
export const lastResult = (view: View) => (view.kind === 'outcome' ? view.outcome.results.at(-1) : undefined)

const isMac = /Mac|iPhone|iPad/.test(navigator.userAgent)

export function Workbench({ sql, onSqlChange, view, onView, busy, onRun, actions, feedback, tables = TABLES, preview = (query) => sqlClient.run(query), map = tables === TABLES }: Props) {
  const [tab, setTab] = useState<Tab>('result')
  const [side, setSide] = useState<Side>('diff')
  const id = useId()

  useEffect(() => sqlClient.warmUp(), [])
  // Un nouveau résultat ramène sur l'onglet Résultat.
  useEffect(() => {
    setSide(view.kind === 'outcome' && view.diff ? 'diff' : 'mine')
    if (view.kind !== 'empty') setTab('result')
  }, [view])

  const result = lastResult(view)
  const lit = useMemo(() => (map && result ? locate(result).lit.length : 0), [map, result])
  const names = (Object.keys(TABS) as Tab[]).filter((name) => name !== 'map' || map)

  const peek = async (table: string) => {
    try {
      onView(toView(await preview(`SELECT * FROM ${table}`)))
    } catch (error) {
      onView(failureView(error))
    }
  }

  const moveTab = (event: KeyboardEvent) => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    if (!step) return
    const next = names[(names.indexOf(tab) + step + names.length) % names.length]
    setTab(next)
    document.getElementById(`${id}-${next}`)?.focus()
  }

  return (
    <section className="workbench" aria-label="Atelier SQL">
      <Editor tables={tables} value={sql} onChange={onSqlChange} onRun={onRun} />
      <div className="toolbar">
        <button type="button" className="button secondary" onClick={onRun} disabled={busy} title={isMac ? 'Cmd + Entrée' : 'Ctrl + Entrée'}>Exécuter</button>
        {actions}
      </div>
      <div aria-live="polite">{feedback}</div>
      <div className="tabs" role="tablist" aria-label="Résultat et aides">
        {names.map((name) => (
          <button key={name} type="button" role="tab" id={`${id}-${name}`} aria-selected={tab === name} aria-controls={`${id}-panel`} tabIndex={tab === name ? 0 : -1} onClick={() => setTab(name)} onKeyDown={moveTab}>
            {TABS[name]}{name === 'map' && lit > 0 && <span className="lit">{lit}<span className="sr-only"> gares allumées</span></span>}
          </button>
        ))}
      </div>
      <div className="panel" role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-${tab}`}>
        {tab === 'memo' ? (
          <Memo />
        ) : tab === 'map' ? (
          <NetworkMap result={result} />
        ) : tab === 'tables' ? (
          <div className="schema">
            {tables.map((table) => (
              <details key={table.name}>
                <summary><code>{table.name}</code> {table.description}</summary>
                <ul>
                  {table.columns.map((column) => (
                    <li key={column.name}><code>{column.name}</code> <span>{column.type}{column.note && `, ${column.note}`}</span></li>
                  ))}
                </ul>
                <button type="button" className="link" onClick={() => peek(table.name)}>Voir les données</button>
              </details>
            ))}
          </div>
        ) : view.kind === 'empty' ? (
          <p className="hint-line">Le résultat de ta requête s’affichera ici. Raccourci : {isMac ? 'Cmd' : 'Ctrl'} + Entrée.</p>
        ) : view.kind === 'error' ? (
          <p className="message error" role="alert"><Text>{view.message}</Text></p>
        ) : (
          <>
            {view.expected && (
              <div className="switch" role="group" aria-label="Résultat affiché">
                {(Object.keys(SIDES) as Side[]).filter((name) => name !== 'diff' || view.diff).map((name) => (
                  <button key={name} type="button" aria-pressed={side === name} onClick={() => setSide(name)}>{SIDES[name]}</button>
                ))}
              </div>
            )}
            {side === 'expected' && view.expected ? <ResultTable result={view.expected} /> : side === 'diff' && view.diff ? <DiffTable diff={view.diff} /> : <Outcome outcome={view.outcome} />}
          </>
        )}
      </div>
    </section>
  )
}

function Outcome({ outcome }: { outcome: RunOutcome }) {
  const { results, modified } = outcome
  return (
    <>
      {modified > 0 && <p className="hint-line">{modified} ligne{modified > 1 ? 's' : ''} modifiée{modified > 1 ? 's' : ''}.</p>}
      {results.map((result, i) => <ResultTable key={i} result={result} />)}
      {results.length === 0 && modified === 0 && <p className="hint-line">Requête exécutée, sans résultat à afficher.</p>}
    </>
  )
}
