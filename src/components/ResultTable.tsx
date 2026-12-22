import type { SqlValue } from 'sql.js'
import type { ResultSet } from '../../shared/engine.ts'

const SHOWN = 200

export function Cell({ value }: { value: SqlValue }) {
  if (value === null) return <span className="null">NULL</span>
  return value instanceof Uint8Array ? `<${value.length} octets>` : String(value)
}

/** Les colonnes de nombres, à aligner à droite. */
export const numericColumns = (width: number, rows: SqlValue[][]) =>
  Array.from({ length: width }, (_, i) => rows.some((row) => row[i] !== null) && rows.every((row) => row[i] === null || typeof row[i] === 'number'))

export function ResultTable({ result }: { result: ResultSet }) {
  const { columns, rows, truncated } = result
  const numeric = numericColumns(columns.length, rows)
  return (
    <figure className="result">
      <div className="table-scroll" tabIndex={0} role="region" aria-label="Tableau de résultat">
        <table>
          <thead>
            <tr>{columns.map((name, i) => <th key={i} scope="col" className={numeric[i] ? 'num' : undefined}>{name}</th>)}</tr>
          </thead>
          <tbody>
            {rows.slice(0, SHOWN).map((row, r) => (
              <tr key={r}>
                {row.map((value, c) => (
                  <td key={c} className={numeric[c] ? 'num' : undefined}>
                    <Cell value={value} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <figcaption>
        {rows.length === 0 ? 'Aucune ligne' : `${rows.length} ligne${rows.length > 1 ? 's' : ''}`}
        {truncated && ' (résultat coupé)'}
        {rows.length > SHOWN && `, les ${SHOWN} premières sont affichées`}
      </figcaption>
    </figure>
  )
}
