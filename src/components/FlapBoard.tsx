import { useEffect, useState } from 'react'
import { reducedMotion } from '../motion.ts'

const WIDTH = 16
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').replace(/’/g, "'").toUpperCase()

/** Tableau de gare à palettes : les lettres défilent puis se posent de gauche à droite. */
export function FlapBoard({ lines }: { lines: string[] }) {
  const text = lines.join('\n')
  const [tick, setTick] = useState(() => (reducedMotion() ? Infinity : 0))

  useEffect(() => {
    if (reducedMotion()) return
    setTick(0)
    let n = 0
    const timer = setInterval(() => {
      setTick(++n)
      if (n > WIDTH + 8) clearInterval(timer)
    }, 45)
    return () => clearInterval(timer)
  }, [text])

  return (
    <div className="flap" role="img" aria-label={lines.join(', ')}>
      {text.split('\n').map((line, row) => (
        <div key={row}>
          {[...plain(line).padEnd(WIDTH).slice(0, WIDTH)].map((letter, column) => (
            <span key={column}>{letter === ' ' || tick >= column + 6 ? letter : LETTERS[(tick * 7 + column * 11 + row * 5) % LETTERS.length]}</span>
          ))}
        </div>
      ))}
    </div>
  )
}
