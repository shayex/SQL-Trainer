import { useId, useMemo } from 'react'
import { STATIONS } from '../../shared/content/stations.ts'
import type { ResultSet } from '../../shared/engine.ts'
import { locate, type Lit } from '../../shared/map.ts'
import { FRANCE, NEIGHBOURS, project } from '../geo.ts'

const POINTS = new Map(STATIONS.map((station) => [station, project(station.lon, station.lat)]))

type Side = 'right' | 'left' | 'above' | 'below'
/** De quel côté du point écrire le nom, là où les gares se serrent ou touchent le bord. À droite par défaut. */
const SIDES: Record<string, Side> = { Montparnasse: 'left', Strasbourg: 'above', Toulouse: 'below', Montpellier: 'above', Marseille: 'below', Nice: 'above' }

const number = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 })

/** La carte du réseau : les gares citées par le résultat s'allument, les trajets se tracent. */
export function NetworkMap({ result }: { result?: ResultSet }) {
  const { lit, trips, measure } = useMemo(() => (result ? locate(result) : { lit: [], trips: [], measure: null }), [result])
  const captionId = useId()
  const top = Math.max(1, ...lit.map((entry) => entry.value ?? 0))
  const radius = ({ value }: Lit) => (value === null ? 11 : 9 + 15 * Math.sqrt(Math.max(0, value) / top))
  // Quand le résultat parle de Paris sans préciser la gare, les deux gares partagent une étiquette.
  const labels = lit.filter((entry, i) => lit.findIndex((other) => other.label === entry.label) === i)

  const plural = lit.length > 1 ? 's' : ''
  const caption = !lit.length
    ? result
      ? 'Aucune gare dans ce résultat. Affiche une colonne avec leur nom, leur ville ou leur numéro.'
      : 'Lance une requête : les gares de son résultat s’allumeront ici.'
    : trips.length
      ? `${lit.length} gares allumées, ${trips.length} trajet${trips.length > 1 ? 's' : ''} tracé${trips.length > 1 ? 's' : ''}.`
      : `${lit.length} gare${plural} allumée${plural}${measure === 'lignes' ? ', plus grandes quand plusieurs lignes en parlent' : measure ? `, taille selon « ${measure} »` : ''}.`

  return (
    <figure className="network-map">
      <svg viewBox="20 10 650 650" role="img" aria-labelledby={captionId}>
        <path d={NEIGHBOURS} className="m-land" />
        <path d={FRANCE} className="m-france" />
        {trips.map(({ from, to }, i) => {
          const [a, b] = [POINTS.get(from)!, POINTS.get(to)!]
          const bend = { x: (a.x + b.x) / 2 - (b.y - a.y) * 0.12, y: (a.y + b.y) / 2 + (b.x - a.x) * 0.12 }
          return <path key={`${i}-${from.id}-${to.id}`} pathLength="1" className="m-trip" style={{ animationDelay: `${Math.min(i * 0.09, 1.2)}s` }} d={`M${a.x} ${a.y}Q${bend.x} ${bend.y} ${b.x} ${b.y}`} />
        })}
        {STATIONS.map((station) => {
          const entry = lit.find((other) => other.station === station)
          const { x, y } = POINTS.get(station)!
          return <circle key={station.id} cx={x} cy={y} r={entry ? radius(entry) : 6} className={entry ? 'm-lit' : 'm-station'} />
        })}
        {labels.map((entry) => {
          const { x, y } = POINTS.get(entry.station)!
          const gap = radius(entry) + 6
          const text = `${entry.label}${entry.value === null ? '' : ` ${number.format(entry.value)}`}`
          const side = SIDES[entry.label] ?? 'right'
          const place = {
            right: { x: x + gap, y: y + 6, textAnchor: 'start' },
            left: { x: x - gap, y: y + 6, textAnchor: 'end' },
            above: { x, y: y - gap - 1, textAnchor: 'middle' },
            below: { x, y: y + gap + 13, textAnchor: 'middle' },
          } as const
          return <text key={entry.station.id} {...place[side]}>{text}</text>
        })}
      </svg>
      <figcaption id={captionId}>{caption}</figcaption>
    </figure>
  )
}
