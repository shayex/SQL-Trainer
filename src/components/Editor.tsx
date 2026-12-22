import { acceptCompletion, autocompletion, closeCompletion, completionKeymap } from '@codemirror/autocomplete'
import { sql, SQLite } from '@codemirror/lang-sql'
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language'
import { EditorState, Prec } from '@codemirror/state'
import { EditorView, keymap, placeholder } from '@codemirror/view'
import { tags } from '@lezer/highlight'
import { minimalSetup } from 'codemirror'
import { useEffect, useRef } from 'react'
import type { TableInfo } from '../../shared/content/database.ts'

const schemaOf = (tables: TableInfo[]) => Object.fromEntries(tables.map((table) => [table.name, table.columns.map((column) => column.name)]))

const highlight = HighlightStyle.define([
  { tag: tags.keyword, color: 'var(--code-keyword)', fontWeight: '600' },
  { tag: [tags.string, tags.special(tags.string)], color: 'var(--code-string)' },
  { tag: [tags.number, tags.bool, tags.null], color: 'var(--code-number)' },
  { tag: [tags.lineComment, tags.blockComment], color: 'var(--muted)', fontStyle: 'italic' },
])

interface Props {
  /** Tables proposées par l'autocomplétion. Lues à l'ouverture de l'éditeur. */
  tables: TableInfo[]
  value: string
  onChange: (value: string) => void
  /** Ctrl+Entrée ou Cmd+Entrée. */
  onRun: () => void
}

export function Editor({ tables, value, onChange, onRun }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const view = useRef<EditorView | null>(null)
  const handlers = useRef({ onChange, onRun })
  useEffect(() => {
    handlers.current = { onChange, onRun }
  })

  useEffect(() => {
    const editor = new EditorView({
      parent: host.current!,
      state: EditorState.create({
        doc: value,
        extensions: [
          Prec.highest(
            keymap.of([
              { key: 'Mod-Enter', run: (target) => (closeCompletion(target), handlers.current.onRun(), true) },
              // Tab accepte une suggestion ; Entrée va toujours à la ligne.
              { key: 'Tab', run: acceptCompletion },
              ...completionKeymap.filter((binding) => binding.key !== 'Enter'),
            ]),
          ),
          minimalSetup,
          syntaxHighlighting(highlight),
          sql({ dialect: SQLite, schema: schemaOf(tables), upperCaseKeywords: true }),
          autocompletion({ icons: false, defaultKeymap: false }),
          placeholder('Écris ta requête ici…'),
          EditorView.lineWrapping,
          EditorView.contentAttributes.of({ 'aria-label': 'Éditeur SQL' }),
          EditorView.updateListener.of((update) => {
            if (update.docChanged) handlers.current.onChange(update.state.doc.toString())
          }),
        ],
      }),
    })
    view.current = editor
    return () => editor.destroy()
    // Les valeurs initiales suffisent : l'effet suivant répercute les changements venus de l'extérieur.
  }, [])

  useEffect(() => {
    const editor = view.current
    if (editor && editor.state.doc.toString() !== value) {
      editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: value }, selection: { anchor: value.length } })
    }
  }, [value])

  return <div className="editor" ref={host} />
}
