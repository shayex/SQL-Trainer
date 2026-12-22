import type { Diff, RowState } from '../../shared/diff.ts'
import { Cell, numericColumns } from './ResultTable.tsx'
import { Text } from './Text.tsx'

const SHOWN = 200

const count = (n: number, one: string, many: string) => (n ? [`${n} ${n > 1 ? many : one}`] : [])
const list = (names: string[]) => names.map((name) => `\`${name}\``).join(', ')

/** Le résultat de l'élève, avec ce qui est juste, en trop, manquant ou mal rangé. */
export function DiffTable({ diff }: { diff: Diff }) {
  const { columns, rows, missingColumns } = diff
  const total = (state: RowState) => rows.filter((row) => row.state === state).length
  const wrong = columns.filter((column) => column.state === 'wrong').map((column) => column.name)
  const flagged = rows.some((row) => row.state !== 'ok')
  const summary = [
    ...count(total('ok'), 'ligne juste', 'lignes justes'),
    ...count(total('extra'), 'en trop', 'en trop'),
    ...count(total('missing'), 'manquante', 'manquantes'),
    ...count(total('moved'), 'à déplacer', 'à déplacer'),
  ].join(', ')
  // Sur un grand résultat, les écarts passent devant.
  const shown = (rows.length > SHOWN ? [...rows].sort((a, b) => Number(a.state === 'ok') - Number(b.state === 'ok')) : rows).slice(0, SHOWN)
  const numeric = numericColumns(columns.length, rows.map((row) => row.cells))
  const label = (row: Diff['rows'][number]) => ({ ok: '✓ juste', extra: '✕ en trop', missing: '+ manque', moved: `↕ place ${row.place}` })[row.state]

  return (
    <figure className="result diff">
      {(wrong.length > 0 || missingColumns.length > 0) && (
        <p className="diff-columns">
          {wrong.length > 0 && <Text>{`${wrong.length > 1 ? 'Colonnes' : 'Colonne'} à revoir : ${list(wrong)}. `}</Text>}
          {missingColumns.length > 0 && <Text>{`Il manque : ${list(missingColumns)}.`}</Text>}
        </p>
      )}
      <div className="table-scroll" tabIndex={0} role="region" aria-label="Comparaison avec le résultat attendu">
        <table>
          <thead>
            <tr>
              {flagged && <th scope="col"><span className="sr-only">État</span></th>}
              {columns.map((column, i) => <th key={i} scope="col" className={[column.state === 'wrong' && 'wrong', numeric[i] && 'num'].filter(Boolean).join(' ') || undefined}>{column.name}</th>)}
            </tr>
          </thead>
          <tbody>
            {shown.map((row, r) => (
              <tr key={r} className={flagged ? row.state : undefined}>
                {flagged && <th scope="row">{label(row)}</th>}
                {row.cells.map((value, c) => <td key={c} className={[columns[c]?.state === 'wrong' && 'wrong', numeric[c] && 'num'].filter(Boolean).join(' ') || undefined}><Cell value={value} /></td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {flagged && <figcaption>{summary}{rows.length > SHOWN && `. Les ${SHOWN} premières sont affichées, les écarts d’abord`}</figcaption>}
    </figure>
  )
}
