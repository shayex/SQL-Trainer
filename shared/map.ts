import type { SqlValue } from 'sql.js'
import { STATIONS, type Station } from './content/stations.ts'
import type { ResultSet } from './engine.ts'

export interface Lit {
  station: Station
  label: string
  /** Valeur qui donne sa taille au point, ou null s'il n'y en a pas. */
  value: number | null
}

export interface Located {
  lit: Lit[]
  trips: { from: Station; to: Station }[]
  /** Ce que mesurent les points : le nom d'une colonne, ou « lignes » quand plusieurs lignes parlent de la même gare. */
  measure: string | null
}

const byId = (value: SqlValue) => STATIONS.find((station) => station.id === value)
const byName = (value: SqlValue) => STATIONS.find((station) => station.nom === value)
const byCity = (value: SqlValue) => STATIONS.filter((station) => station.ville === value)
/** Une extrémité de trajet : un numéro de gare, un nom de gare ou une ville. */
const endpoint = (value: SqlValue) => byId(value) ?? byName(value) ?? byCity(value)[0]

/** Trouve de quelles gares parle un résultat, d'après les noms de colonnes et les valeurs. */
export function locate(result: ResultSet): Located {
  const names = result.columns.map((name) => name.toLowerCase())
  const from = names.findIndex((name) => /^depart(_id)?$/.test(name))
  const to = names.findIndex((name) => /^arrivee(_id)?$/.test(name))
  if (from >= 0 && to >= 0) {
    const trips = result.rows.flatMap((row) => {
      const [a, b] = [endpoint(row[from]), endpoint(row[to])]
      return a && b ? [{ from: a, to: b }] : []
    })
    const stations = new Set(trips.flatMap((trip) => [trip.from, trip.to]))
    return { lit: STATIONS.filter((s) => stations.has(s)).map((station) => ({ station, label: station.ville, value: null })), trips, measure: null }
  }

  const idColumn = names.findIndex((name) => /^(gare|depart|arrivee)_id$/.test(name))
  const numeric = names.findIndex((name, i) => !/(^|_)id$/.test(name) && result.rows.some((row) => typeof row[i] === 'number'))
  const found = new Map<Station, { label: string; values: number[]; rows: number }>()
  for (const row of result.rows) {
    const named = row.map(byName).find(Boolean) ?? (idColumn >= 0 ? byId(row[idColumn]) : undefined)
    const cityLabel = (station: Station) => ({ station, label: station.ville })
    const hits = named ? [{ station: named, label: byCity(named.ville).length > 1 ? named.nom : named.ville }] : (row.map(byCity).find((list) => list.length > 0) ?? []).map(cityLabel)
    for (const { station, label } of hits) {
      const entry = found.get(station) ?? { label, values: [], rows: 0 }
      entry.rows++
      if (numeric >= 0 && typeof row[numeric] === 'number') entry.values.push(row[numeric])
      found.set(station, entry)
    }
  }
  const repeated = [...found.values()].some((entry) => entry.rows > 1)
  const measure = repeated ? 'lignes' : numeric >= 0 ? result.columns[numeric] : null
  const lit = STATIONS.flatMap((station) => {
    const entry = found.get(station)
    return entry ? [{ station, label: entry.label, value: repeated ? entry.rows : (entry.values[0] ?? null) }] : []
  })
  return { lit, trips: [], measure }
}
