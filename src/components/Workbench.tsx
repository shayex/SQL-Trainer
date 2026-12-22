import { useEffect, useId, useState, type ReactNode } from 'react'
import { TABLES } from '../../shared/content/database.ts'
import type { ResultSet, RunOutcome, RunReply } from '../../shared/engine.ts'
import { sqlClient } from '../sql/client.ts'
import { Editor } from './Editor.tsx'
import { ResultTable } from './ResultTable.tsx'
import { Text } from './Text.tsx'

export type View =
  | { kind: 'empty' }
  | { kind: 'error'; message: string }
  | { kind: 'outcome'; outcome: RunOutcome; expected?: ResultSet }

export const toView = (reply: RunReply): View => (reply.ok ? { kind: 'outcome', outcome: reply.outcome } : { kind: 'error', message: reply.error })
export const failureView = (error: unknown): View => ({ kind: 'error', message: error instanceof Error ? error.message : String(error) })

interface Props {
  sql: string
  onSqlChange: (sql: string) => void
  view: View
  onView: (view: View) => void
  busy: boolean
  onRun: () => void
  /** Boutons à côté de « Exécuter ». */
  actions?: ReactNode
  /** Message affiché entre l'éditeur et le résultat. */
  feedback?: ReactNode
  /** Requête d'aperçu d'une table : sur la base neuve ou dans le bac à sable. */
  preview?: (sql: string) => Promise<RunReply>
}

const isMac = /Mac|iPhone|iPad/.test(navigator.userAgent)

export function Workbench({ sql, onSqlChange, view, onView, busy, onRun, actions, feedback, preview = (query) => sqlClient.run(query) }: Props) {
  const [tab, setTab] = useState<'result' | 'tables'>('result')
  const [showExpected, setShowExpected] = useState(false)
  const id = useId()

  useEffect(() => sqlClient.warmUp(), [])
  // Un nouveau résultat ramène sur l'onglet Résultat.
  useEffect(() => {
    setShowExpected(false)
    if (view.kind !== 'empty') setTab('result')
  }, [view])

  const peek = async (table: string) => {
    try {
      onView(toView(await preview(`SELECT * FROM ${table}`)))
    } catch (error) {
      onView(failureView(error))
    }
  }

  const tabButton = (name: 'result' | 'tables', label: string) => (
    <button type="button" role="tab" id={`${id}-${name}`} aria-selected={tab === name} aria-controls={`${id}-panel`} tabIndex={tab === name ? 0 : -1}
      onClick={() => setTab(name)}
      onKeyDown={(event) => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
        const other = name === 'result' ? 'tables' : 'result'
        setTab(other)
        document.getElementById(`${id}-${other}`)?.focus()
      }}>
      {label}
    </button>
  )

  return (
    <section className="workbench" aria-label="Atelier SQL">
      <Editor value={sql} onChange={onSqlChange} onRun={onRun} />
      <div className="toolbar">
        <button type="button" className="button secondary" onClick={onRun} disabled={busy} title={isMac ? 'Cmd + Entrée' : 'Ctrl + Entrée'}>Exécuter</button>
        {actions}
      </div>
      <div aria-live="polite">{feedback}</div>
      <div className="tabs" role="tablist" aria-label="Résultat et tables">
        {tabButton('result', 'Résultat')}
        {tabButton('tables', 'Tables')}
      </div>
      <div className="panel" role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-${tab}`}>
        {tab === 'tables' ? (
          <div className="schema">
            {TABLES.map((table) => (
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
                <button type="button" aria-pressed={!showExpected} onClick={() => setShowExpected(false)}>Ton résultat</button>
                <button type="button" aria-pressed={showExpected} onClick={() => setShowExpected(true)}>Résultat attendu</button>
              </div>
            )}
            {showExpected && view.expected ? <ResultTable result={view.expected} /> : <Outcome outcome={view.outcome} />}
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
