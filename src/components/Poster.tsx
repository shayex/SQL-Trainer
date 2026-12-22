import { useEffect, useState } from 'react'
import { readJson, writeJson } from '../storage.ts'

const SPAN = 132
const ARCHES = Array.from({ length: 14 }, (_, i) => i * SPAN - 60)

const viaduct = (inset: number, shift: number) =>
  `M-60 372H1800V640H-60Z ${ARCHES.map((x) => {
    const left = x + inset + shift
    const right = x + SPAN - inset + shift
    const r = (right - left) / 2
    return `M${left} 640V${400 + r}A${r} ${r} 0 0 1 ${right} ${400 + r}V640Z`
  }).join(' ')}`

function Coach({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <rect x="22" y="356" width="40" height="10" rx="4" className="p-dark" />
      <rect x="138" y="356" width="40" height="10" rx="4" className="p-dark" />
      <rect width="198" height="54" y="304" rx="7" className="p-train" />
      <path d="M0 344h198v7a7 7 0 0 1-7 7H7a7 7 0 0 1-7-7z" className="p-train-shade" />
      <rect y="316" width="198" height="18" className="p-band" />
      {[16, 44, 72, 100, 128, 156].map((wx) => <rect key={wx} x={wx} y="318" width="22" height="14" rx="3" className="p-window" />)}
    </g>
  )
}

export function Engine({ x, flip = false }: { x: number; flip?: boolean }) {
  return (
    <g transform={flip ? `translate(${x + 210} 0) scale(-1 1)` : `translate(${x} 0)`}>
      <rect x="22" y="356" width="40" height="10" rx="4" className="p-dark" />
      <rect x="122" y="356" width="40" height="10" rx="4" className="p-dark" />
      <path d="M7 304H104C152 304 186 326 206 345C212 352 208 358 198 358H7a7 7 0 0 1-7-7V311a7 7 0 0 1 7-7z" className="p-train" />
      <path d="M0 344H205C212 352 208 358 198 358H7a7 7 0 0 1-7-7z" className="p-train-shade" />
      <path d="M0 316H138C152 321 162 327 170 334H0z" className="p-band" />
      <path d="M118 312C142 315 158 324 168 333H132C124 333 118 328 118 322z" className="p-window" />
      {[16, 48, 80].map((wx) => <rect key={wx} x={wx} y="318" width="22" height="14" rx="3" className="p-window" />)}
      <circle cx="194" cy="346" r="4" fill="#fff" />
    </g>
  )
}

const SCENES = { aube: 'Aube', jour: 'Midi', soir: 'Crépuscule', nuit: 'Nuit' }
type Scene = keyof typeof SCENES

const sceneAt = (hour: number): Scene => (hour < 6 || hour >= 21 ? 'nuit' : hour < 10 ? 'aube' : hour < 17 ? 'jour' : 'soir')

interface Settings {
  /** « auto » suit l'heure du visiteur. */
  scene: Scene | 'auto'
  snow: boolean
  paused: boolean
}

function readSettings(): Settings {
  const saved = (readJson('scenery') ?? {}) as Partial<Settings>
  const scene = typeof saved.scene === 'string' && saved.scene in SCENES ? saved.scene : 'auto'
  return { scene, snow: saved.snow === true, paused: saved.paused === true }
}

export function useScenery() {
  const [settings, setSettings] = useState(readSettings)
  const [hour, setHour] = useState(() => new Date().getHours())
  useEffect(() => {
    const timer = setInterval(() => setHour(new Date().getHours()), 60_000)
    return () => clearInterval(timer)
  }, [])
  const update = (change: Partial<Settings>) => {
    const next = { ...settings, ...change }
    writeJson('scenery', next)
    setSettings(next)
  }
  return { ...settings, current: settings.scene === 'auto' ? sceneAt(hour) : settings.scene, update }
}

type Scenery = ReturnType<typeof useScenery>

export function SceneryControls({ scenery }: { scenery: Scenery }) {
  return (
    <div className="scenery" role="group" aria-label="Décor">
      <label htmlFor="scene">Décor</label>
      <select id="scene" value={scenery.scene} onChange={(event) => scenery.update({ scene: event.target.value as Settings['scene'] })}>
        <option value="auto">Selon l’heure</option>
        {Object.entries(SCENES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
      <button type="button" aria-pressed={scenery.snow} onClick={() => scenery.update({ snow: !scenery.snow })}>Neige</button>
      <button type="button" className="motion-only" onClick={() => scenery.update({ paused: !scenery.paused })}>{scenery.paused ? 'Animer' : 'Pause'}</button>
    </div>
  )
}

const FAR = 'M0 330C120 300 190 270 290 310C380 250 470 230 560 300C660 280 760 320 850 290C960 200 1060 180 1150 252C1250 200 1370 240 1440 290C1510 300 1560 320 1600 330V620H0Z'
const MID = 'M0 430C180 360 320 400 480 430C680 380 820 390 980 440C1160 380 1380 390 1600 430V620H0Z'

const FLAKES = Array.from({ length: 44 }, (_, i) => {
  // Suite répartie sans hasard : les flocons ne sautent pas à chaque affichage.
  const spread = (k: number) => (i * k) % 1
  const size = 3 + spread(0.37) * 5
  const duration = 7 + spread(0.53) * 7
  return { left: `${spread(0.618) * 106}%`, width: size, height: size, animationDuration: `${duration}s`, animationDelay: `-${spread(0.71) * duration}s` }
})

/** L'affiche d'accueil : un train franchit un viaduc pendant que les collines défilent. */
export function Poster({ snow }: { snow: boolean }) {
  return (
    <>
      <svg className="poster" viewBox="0 -140 1600 760" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" className="p-sky-top" />
            <stop offset="0.7" className="p-sky-low" />
          </linearGradient>
        </defs>
        <rect y="-140" width="1600" height="760" fill="url(#sky)" />
        <circle cx="1200" cy="90" r="74" className="p-sun" />
        {/* Chaque chaîne de collines est doublée : la seconde prend le relais quand la première sort. */}
        <g className="p-far p-roll"><path d={FAR} /><path d={FAR} transform="translate(1599 0)" /></g>
        <g className="p-mid p-roll fast"><path d={MID} /><path d={MID} transform="translate(1599 0)" /></g>
        <path d="M0 520C200 470 360 500 560 530C780 480 1000 500 1180 540C1340 500 1480 500 1600 520V620H0Z" className="p-near" />
        <g className="p-moving">
          {[-808, -606, -404, -202, 0, 202, 404].map((x) => <Coach key={x} x={x} />)}
          <Engine x={606} />
        </g>
        <path d={viaduct(20, 0)} fillRule="evenodd" className="p-stone-shade" />
        <path d={viaduct(12, -8)} fillRule="evenodd" className="p-stone" />
        <path d="M-60 398H1700V403H-60Z" className="p-stone-shade" />
        <path d="M0 600C240 560 420 570 640 592C900 560 1160 570 1600 590V620H0Z" className="p-front" />
        {[[60, 1.2], [150, 0.9], [232, 1.05], [1330, 1], [1418, 1.3], [1520, 0.95]].map(([x, s]) => (
          <path key={x} transform={`translate(${x} 600) scale(${s})`} d="M0 -120C26 -84 34 -44 30 0H-30C-34 -44 -26 -84 0 -120Z" className="p-front" />
        ))}
      </svg>
      {snow && <div className="snow" aria-hidden="true">{FLAKES.map((style, i) => <i key={i} style={style} />)}</div>}
    </>
  )
}
