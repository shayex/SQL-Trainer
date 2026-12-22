/** Les pièces du train à personnaliser, avec le niveau qui les débloque. */
export interface Part {
  id: string
  name: string
  level: number
}

export interface Paint extends Part {
  body: string
  shade: string
  band: string
}

export const PAINTS: Paint[] = [
  { id: 'rouge', name: 'Rouge', level: 1, body: '#ef4b32', shade: '#b8301b', band: '#fdf6e6' },
  { id: 'petrole', name: 'Pétrole', level: 2, body: '#12707f', shade: '#0a4a55', band: '#d9f0ee' },
  { id: 'moutarde', name: 'Moutarde', level: 3, body: '#e2a21c', shade: '#96600a', band: '#fff4d2' },
  { id: 'prune', name: 'Prune', level: 5, body: '#7a3f8f', shade: '#542763', band: '#f3e0f7' },
  { id: 'sapin', name: 'Sapin', level: 6, body: '#2f6b43', shade: '#1d472c', band: '#e6f1d8' },
  { id: 'noir', name: 'Noir et or', level: 8, body: '#24292d', shade: '#0f1214', band: '#e7bd57' },
]

export const ENGINES = [
  { id: 'rapide', name: 'Rapide', level: 1 },
  { id: 'electrique', name: 'Électrique', level: 3 },
  { id: 'vapeur', name: 'Vapeur', level: 5 },
  { id: 'fusee', name: 'Fusée', level: 9 },
] as const satisfies Part[]

export const COACHES = [
  { id: 'voyageurs', name: 'Voyageurs', level: 1 },
  { id: 'bar', name: 'Voiture-bar', level: 2 },
  { id: 'panoramique', name: 'Panoramique', level: 4 },
  { id: 'couchettes', name: 'Couchettes', level: 6 },
  { id: 'piscine', name: 'Piscine', level: 7 },
] as const satisfies Part[]

export type EngineId = (typeof ENGINES)[number]['id']
export type CoachId = (typeof COACHES)[number]['id']

export const NAME_LENGTH = 22

export interface Train {
  paint: Paint
  engine: EngineId
  coach: CoachId
  name: string
}

/** Relit un train enregistré. Une pièce inconnue ou d'un niveau trop élevé revient à la première. */
export function parseTrain(saved: unknown, level: number): Train {
  const source = (typeof saved === 'object' && saved !== null ? saved : {}) as Record<string, unknown>
  const pick = <T extends Part>(parts: readonly T[], id: unknown): T => parts.find((part) => part.id === id && part.level <= level) ?? parts[0]
  return {
    paint: pick(PAINTS, source.paint),
    engine: pick<Part & { id: EngineId }>(ENGINES, source.engine).id,
    coach: pick<Part & { id: CoachId }>(COACHES, source.coach).id,
    name: typeof source.name === 'string' ? source.name.slice(0, NAME_LENGTH) : '',
  }
}

const PHRASES: [readonly Part[], (name: string) => string][] = [
  [PAINTS, (name) => `couleur ${name.toLowerCase()}`],
  [ENGINES, (name) => `locomotive ${name.toLowerCase()}`],
  [COACHES, (name) => (name.startsWith('Voiture') ? name.toLowerCase() : `voiture ${name.toLowerCase()}`)],
]

/** Ce que l'on gagne en passant d'un niveau à un autre. */
export const unlockedBetween = (before: number, after: number): string[] =>
  PHRASES.flatMap(([parts, phrase]) => parts.filter((part) => part.level > before && part.level <= after).map((part) => phrase(part.name)))
