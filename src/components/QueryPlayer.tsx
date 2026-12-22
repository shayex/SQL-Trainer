import { useEffect, useMemo, useState } from 'react'
import { ANIMATIONS, type AnimatedRow, type AnimationId } from '../../shared/animations.ts'

const SLOT = 42
const PACE = 2200

/** Joue une requête image par image. Les lignes gardent leur élément : le CSS anime leurs déplacements. */
export function QueryPlayer({ id }: { id: AnimationId }) {
  const { sql, frames } = ANIMATIONS[id]
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const last = frames.length - 1
  const frame = frames[index]

  useEffect(() => {
    if (!playing) return
    if (index === last) {
      setPlaying(false)
      return
    }
    const timer = setTimeout(() => setIndex(index + 1), index === 0 ? 900 : PACE)
    return () => clearTimeout(timer)
  }, [playing, index, last])

  const rowIds = useMemo(() => [...new Set(frames.flatMap((f) => f.rows.map((row) => row.id)))], [frames])
  const height = useMemo(() => (Math.max(...frames.flatMap((f) => f.rows.map((row) => row.slot))) + 1) * SLOT, [frames])
  const resultSlot = 'left' in frame.columns ? Math.min(...frames[last].rows.filter((row) => !row.side).map((row) => row.slot)) : 0

  /** Une ligne absente reste, invisible, là où on l'a vue ou là où elle va apparaître. */
  const place = (rowId: string): { row: AnimatedRow; visible: boolean } => {
    const find = (i: number) => frames[i].rows.find((row) => row.id === rowId)
    const here = find(index)
    if (here) return { row: here, visible: true }
    for (let i = index - 1; i >= 0; i--) if (find(i)) return { row: find(i)!, visible: false }
    for (let i = index + 1; i <= last; i++) if (find(i)) return { row: find(i)!, visible: false }
    throw new Error(`Ligne inconnue : ${rowId}`)
  }

  const step = (to: number) => {
    setPlaying(false)
    setIndex(to)
  }
  const toggle = () => {
    if (!playing && index === last) setIndex(0)
    setPlaying(!playing)
  }
  const header = (names: string[], side = '') => <div className={`q-row q-head ${side}`}>{names.map((name) => <span key={name}>{name}</span>)}</div>

  return (
    <section className="query-player" aria-label="Requête animée">
      <pre tabIndex={0}><code>{sql}</code></pre>
      <div className="q-headers">{Array.isArray(frame.columns) ? header(frame.columns) : <>{header(frame.columns.left)}{header(frame.columns.right, 'right')}</>}</div>
      <div className="q-stage" style={{ height }}>
        {resultSlot > 0 && <p className="q-label" style={{ transform: `translateY(${(resultSlot - 1) * SLOT}px)` }}>Résultat</p>}
        {rowIds.map((rowId) => {
          const { row, visible } = place(rowId)
          return (
            <div key={rowId} aria-hidden={!visible} className={['q-row', row.side, visible && row.tone, !visible && 'gone'].filter(Boolean).join(' ')} style={{ transform: `translateY(${row.slot * SLOT}px)` }}>
              {row.cells.map((cell, i) => <span key={i}>{cell}</span>)}
            </div>
          )
        })}
      </div>
      <p className="q-caption" aria-live={playing ? 'off' : 'polite'}>{frame.caption}</p>
      <div className="q-controls">
        <button type="button" className="button primary" onClick={toggle}>{playing ? 'Pause' : index === last ? 'Revoir' : 'Lancer l’animation'}</button>
        <button type="button" className="button secondary" onClick={() => step(index - 1)} disabled={index === 0}>Précédent</button>
        <button type="button" className="button secondary" onClick={() => step(index + 1)} disabled={index === last}>Suivant</button>
        <span className="count">{index + 1} / {frames.length}</span>
      </div>
    </section>
  )
}
