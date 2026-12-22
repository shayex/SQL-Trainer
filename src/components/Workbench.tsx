import { useEffect, useId, useState, type KeyboardEvent, type ReactNode } from 'react'
import { TABLES, type TableInfo } from '../../shared/content/database.ts'
import type { ResultSet, RunOutcome, RunReply } from '../../shared/engine.ts'
import { sqlClient } from '../sql/client.ts'
import { Editor } from './Editor.tsx'
import { Memo } from './Memo.tsx'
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
  tables?: TableInfo[]
  /** Requête d'aperçu d'une table : sur la base neuve ou dans le bac à sable. */
  preview?: (sql: string) => Promise<RunReply>
}

const TABS = { result: 'Résultat', tables: 'Tables', memo: 'Mémo' }
type Tab = keyof typeof TABS

const isMac = /Mac|iPhone|iPad/.test(navigator.userAgent)

export function Workbench({ sql, onSqlChange, view, onView, busy, onRun, actions, feedback, tables = TABLES, preview = (query) => sqlClient.run(query) }: Props) {
  const [tab, setTab] = useState<Tab>('result')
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

  const moveTab = (event: KeyboardEvent) => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    if (!step) return
    const names = Object.keys(TABS) as Tab[]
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
        {(Object.keys(TABS) as Tab[]).map((name) => (
          <button key={name} type="button" role="tab" id={`${id}-${name}`} aria-selected={tab === name} aria-controls={`${id}-panel`} tabIndex={tab === name ? 0 : -1} onClick={() => setTab(name)} onKeyDown={moveTab}>
            {TABS[name]}
          </button>
        ))}
      </div>
      <div className="panel" role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-${tab}`}>
        {tab === 'memo' ? (
          <Memo />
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
