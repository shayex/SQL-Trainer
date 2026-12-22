import { useEffect, useState } from 'react'
import type { Reward } from '../game.tsx'
import { reducedMotion } from '../motion.ts'
import { playPunch, setSound, soundEnabled } from '../sound.ts'
import { useTrain } from '../train.ts'
import { Stamp } from './Stamp.tsx'
import { Engine, paintStyle } from './Train.tsx'

export interface Rail {
  /** Nombre d'arrêts après le départ. */
  stops: number
  /** Arrêt atteint, à partir de 1. */
  to: number
}

/** Durée du trajet entre deux gares, accordée à la transition CSS de `.rail`. */
const TRAVEL = 1200

/** Le billet de réussite : le train rejoint la gare suivante, l'XP défile, le tampon tombe. */
export function Arrival({ title = 'Bonne réponse !', reward, next, rail, finding }: { title?: string; reward: Reward; next: { href: string; label: string }; rail: Rail; finding?: string }) {
  const { train } = useTrain()
  const [position, setPosition] = useState(rail.to - 1)
  const [arrived, setArrived] = useState(false)
  const [xp, setXp] = useState(0)
  const [sound, setSoundOn] = useState(soundEnabled)

  useEffect(() => {
    const travel = reducedMotion() ? 0 : TRAVEL
    // Deux images, pour que le navigateur dessine le départ avant de lancer la transition.
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => setPosition(rail.to))
    })
    const timer = setTimeout(() => setArrived(true), travel)
    if (soundEnabled()) playPunch(travel / 1000)

    const start = performance.now()
    let counter = 0
    const count = (now: number) => {
      const ratio = travel ? Math.min(1, (now - start) / travel) : 1
      setXp(Math.round(reward.xp * ratio))
      if (ratio < 1) counter = requestAnimationFrame(count)
    }
    counter = requestAnimationFrame(count)
    return () => {
      cancelAnimationFrame(frame)
      cancelAnimationFrame(counter)
      clearTimeout(timer)
    }
  }, [rail.to, reward.xp])

  const percent = (stop: number) => `${(stop / rail.stops) * 100}%`
  const toggleSound = () => {
    setSound(!sound)
    setSoundOn(!sound)
    if (!sound) playPunch()
  }

  return (
    <div className="ticket">
      <div className="rail" aria-hidden="true">
        <span className="rail-done" style={{ width: percent(position) }} />
        {Array.from({ length: rail.stops + 1 }, (_, stop) => (
          <i key={stop} className={stop < rail.to || (stop === rail.to && arrived) ? 'reached' : undefined} style={{ left: percent(stop) }} />
        ))}
        <svg viewBox="-20 256 246 114" style={{ ...paintStyle(train.paint), left: percent(position) }}><Engine kind={train.engine} /></svg>
      </div>
      <div className="ticket-main">
        <b>{title}</b>
        {finding && <p>{finding}</p>}
        {reward.levelUp && (
          <p>
            <strong>Nouveau niveau : {reward.levelUp}.</strong> Débloqué pour ton train : {reward.unlocked.join(', ')}. <a href="#/train">L’installer</a>
          </p>
        )}
        {reward.xp === 0 && <span>Exercice déjà compté, mais l’entraînement paie.</span>}
        <a className="button" href={next.href}>{next.label}</a>
      </div>
      {reward.xp > 0 && (
        <div className="ticket-stub">
          <span aria-hidden="true"><b>+{xp}</b> XP</span>
          <span className="sr-only">{reward.xp} XP gagnés</span>
        </div>
      )}
      {reward.badges.length > 0 && (
        <div className="ticket-badges">{reward.badges.map((badge) => <Stamp key={badge.id} badge={badge} earned />)}</div>
      )}
      <button type="button" className="link sound" onClick={toggleSound}>{sound ? 'Couper le son' : 'Activer le son'}</button>
    </div>
  )
}
