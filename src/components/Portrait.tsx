import { PASSENGERS } from '../../shared/content/investigation.ts'

type Look = { skin: string; hair: string; shirt: string; back: string; long?: boolean; glasses?: boolean; beard?: boolean }

const LOOKS: Record<string, Look> = {
  Amina: { skin: '#e9a27c', hair: '#3a2320', shirt: '#0b6e78', back: '#ffd0a6', long: true },
  Malik: { skin: '#8a5a3c', hair: '#1b1512', shirt: '#c8321f', back: '#a9d9dd' },
  Théo: { skin: '#f3c9a5', hair: '#b5702c', shirt: '#1f5fae', back: '#f6b3a4' },
  Inès: { skin: '#d99f74', hair: '#5a2f1c', shirt: '#6a3fa0', back: '#cfe3c0', long: true },
  Karim: { skin: '#c58a5f', hair: '#231a17', shirt: '#3d6b1f', back: '#d4c3ea', beard: true },
  Fatou: { skin: '#6f4630', hair: '#17110f', shirt: '#b0256e', back: '#ffe09a', long: true },
  Jeanne: { skin: '#f1cdb0', hair: '#d8d5d2', shirt: '#8b1e3f', back: '#b9dfe3', long: true, glasses: true },
  Hugo: { skin: '#efbf9b', hair: '#8b8178', shirt: '#4a5560', back: '#ffd7b8', beard: true },
  Léa: { skin: '#f5d0b0', hair: '#d9a441', shirt: '#0e4a55', back: '#e9c1d6', long: true },
  Yann: { skin: '#edb994', hair: '#a4431f', shirt: '#24527a', back: '#d8e6b8', beard: true },
  Nora: { skin: '#cf9468', hair: '#201815', shirt: '#cf7a1c', back: '#c6d3ee', long: true, glasses: true },
  Paul: { skin: '#f0c6a4', hair: '#c9c2ba', shirt: '#5d4274', back: '#f2dfa8', glasses: true },
}

export function Portrait({ name }: { name: string }) {
  const look = LOOKS[name]
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="48" fill={look.back} />
      <path d="M16 84C20 66 36 62 50 62S80 66 84 84A48 48 0 0 1 16 84Z" fill={look.shirt} />
      {look.long && <path d="M26 44C24 16 76 16 74 44L78 70H22Z" fill={look.hair} />}
      <rect x="42" y="52" width="16" height="17" rx="7" fill={look.skin} />
      <circle cx="50" cy="42" r="19" fill={look.skin} />
      {look.beard && <path d="M31 44C31 66 69 66 69 44C66 52 60 50 50 50S34 52 31 44Z" fill={look.hair} />}
      <path d="M30 42C28 18 72 18 70 42C62 38 56 32 52 30C46 36 38 40 30 42Z" fill={look.hair} />
      <circle cx="43" cy="44" r="2" fill="#1b1512" />
      <circle cx="57" cy="44" r="2" fill="#1b1512" />
      {look.glasses && <path d="M37 44a6 6 0 1 0 12 0a6 6 0 1 0-12 0M51 44a6 6 0 1 0 12 0a6 6 0 1 0-12 0M49 43h2" fill="none" stroke="#1b1512" strokeWidth="1.5" />}
      <path d="M45 53q5 4 10 0" stroke={look.beard ? '#fff' : '#1b1512'} strokeWidth="1.6" fill="none" />
    </svg>
  )
}

/** Les douze passagers. Ceux que l'enquête a écartés s'effacent. */
export function Lineup({ suspects }: { suspects: string[] }) {
  return (
    <ul className="lineup" aria-label="Passagers">
      {PASSENGERS.map((name) => {
        const suspect = suspects.includes(name)
        return (
          <li key={name} className={!suspect ? 'cleared' : suspects.length === 1 ? 'found' : undefined}>
            <Portrait name={name} />
            <span>{name}</span>
            {!suspect && <span className="sr-only">, hors de cause</span>}
          </li>
        )
      })}
    </ul>
  )
}
