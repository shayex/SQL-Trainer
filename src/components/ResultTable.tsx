import type { ResultSet } from '../../shared/engine.ts'

const SHOWN = 200

export function ResultTable({ result }: { result: ResultSet }) {
  const { columns, rows, truncated } = result
  const numeric = columns.map((_, i) => rows.some((row) => row[i] !== null) && rows.every((row) => row[i] === null || typeof row[i] === 'number'))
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
                    {value === null ? <span className="null">NULL</span> : value instanceof Uint8Array ? `<${value.length} octets>` : String(value)}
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
