import { Memo } from '../components/Memo.tsx'

export function MemoPage() {
  return (
    <div className="band memo-page">
      <h1>Aide-mémoire</h1>
      <p className="lead">Chaque mot-clé avec un exemple à essayer. Tu le retrouves aussi dans l’onglet Mémo de chaque exercice.</p>
      <Memo full />
    </div>
  )
}
