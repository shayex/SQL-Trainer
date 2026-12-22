import type { Badge } from '../../shared/progress.ts'

/** Un badge, dessiné comme un tampon de contrôleur. */
export function Stamp({ badge, earned }: { badge: Badge; earned: boolean }) {
  return (
    <figure className={earned ? 'stamp earned' : 'stamp'}>
      <svg viewBox="0 0 100 100" aria-hidden="true" style={earned ? { color: badge.color } : undefined}>
        <circle cx="50" cy="50" r="46" fill={earned ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="3" strokeDasharray={earned ? undefined : '5 5'} />
        {earned && <circle cx="50" cy="50" r="38" fill="none" stroke="#fff" strokeWidth="1.5" />}
        <path d="M24 70h52M30 65v10M40 65v10M50 65v10M60 65v10M70 65v10" stroke={earned ? '#fff' : 'currentColor'} strokeWidth="2.5" />
        <text x="50" y="56" textAnchor="middle" fill={earned ? '#fff' : 'currentColor'}>{badge.mark}</text>
      </svg>
      <figcaption>
        <b>{badge.title}</b>
        <span>{badge.description}</span>
        {!earned && <span className="sr-only">Pas encore obtenu</span>}
      </figcaption>
    </figure>
  )
}
