import { useGame } from '../game.tsx'

const NAV = [
  { section: '', href: '#/', label: 'Réseau' },
  { section: 'defis', href: '#/defis', label: 'Défis' },
  { section: 'voie-libre', href: '#/voie-libre', label: 'Voie libre' },
  { section: 'memo', href: '#/memo', label: 'Mémo' },
  { section: 'carnet', href: '#/carnet', label: 'Carnet' },
]

export function Header({ section }: { section: string }) {
  const { account, username, stats, level, streak, unsaved } = useGame()
  return (
    <header className="topbar">
      <a className="brand" href="#/">
        <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" width="32" height="32" />
        SQL Trainer
      </a>
      <nav aria-label="Navigation principale">
        {NAV.map((item) => (
          <a key={item.section} href={item.href} aria-current={(item.section === section || (item.section === '' && section === 'lecon')) ? 'page' : undefined}>
            {item.label}
          </a>
        ))}
      </nav>
      <div className="player">
        {streak > 0 && <span className="streak">{streak} jour{streak > 1 ? 's' : ''} de suite</span>}
        <a className="xp" href="#/carnet" aria-label={`Niveau ${level.number}, ${level.title}, ${stats.xp} XP`}>
          <b>{level.number}</b>
          <span className="meter"><i style={{ width: `${level.ratio * 100}%` }} /></span>
          <span>{stats.xp} XP</span>
        </a>
        {(account === 'guest' || account === 'user') && (
          <a className="account" href="#/compte" aria-current={section === 'compte' ? 'page' : undefined}>
            {username ?? 'Se connecter'}
          </a>
        )}
      </div>
      {unsaved && <p className="notice" role="status">Connexion perdue : tes derniers résultats sont gardés ici et seront envoyés dès que possible.</p>}
    </header>
  )
}
