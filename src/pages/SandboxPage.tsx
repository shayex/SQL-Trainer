import { useEffect, useState } from 'react'
import { NetworkMap } from '../components/NetworkMap.tsx'
import { failureView, lastResult, toView, Workbench, type View } from '../components/Workbench.tsx'
import { sqlClient } from '../sql/client.ts'
import { readJson, writeJson } from '../storage.ts'

const START = 'SELECT tr.nom, COUNT(*) AS trajets\nFROM trajets AS t\nJOIN trains AS tr ON tr.id = t.train_id\nGROUP BY tr.nom\nORDER BY trajets DESC;'

const IDEAS = [
  { label: 'La Bretagne', sql: "SELECT nom, ville\nFROM gares\nWHERE region = 'Bretagne';" },
  { label: 'Les gares par quais', sql: 'SELECT nom, quais\nFROM gares;' },
  { label: 'Tous les trajets', sql: 'SELECT depart_id, arrivee_id\nFROM trajets;' },
  { label: 'Où vivent les voyageurs', sql: 'SELECT ville, COUNT(*) AS voyageurs\nFROM voyageurs\nGROUP BY ville;' },
]

export function SandboxPage() {
  const [sql, setSql] = useState(() => {
    const saved = readJson('sandbox')
    return typeof saved === 'string' ? saved : START
  })
  const [view, setView] = useState<View>({ kind: 'empty' })
  const [busy, setBusy] = useState(false)
  const [resetDone, setResetDone] = useState(false)
  useEffect(() => writeJson('sandbox', sql), [sql])

  const act = async (action: () => Promise<void>) => {
    setBusy(true)
    setResetDone(false)
    try {
      await action()
    } catch (error) {
      setView(failureView(error))
    } finally {
      setBusy(false)
    }
  }

  const run = (query: string) => act(async () => setView(toView(await sqlClient.sandbox(query))))

  return (
    <div className="sandbox">
      <h1>Voie libre</h1>
      <p className="lead">Aucune consigne ici : écris ce que tu veux. Tes modifications restent d’une requête à l’autre, jusqu’à la remise à neuf ou au rechargement de la page.</p>
      <div className="sandbox-body">
        <Workbench
          sql={sql}
          onSqlChange={setSql}
          view={view}
          onView={setView}
          busy={busy}
          onRun={() => run(sql)}
          map={false}
          preview={(query) => sqlClient.sandbox(query)}
          actions={
            <button type="button" className="link" disabled={busy} onClick={() => act(async () => {
              await sqlClient.reset()
              setView({ kind: 'empty' })
              setResetDone(true)
            })}>Remettre la base à neuf</button>
          }
          feedback={resetDone && <p className="message good">La base est de nouveau comme au départ.</p>}
        />
        <aside className="sandbox-map" aria-labelledby="map-title">
          <h2 id="map-title">La carte du réseau</h2>
          <div className="ideas" role="group" aria-label="Requêtes à essayer">
            {IDEAS.map((idea) => (
              <button key={idea.label} type="button" disabled={busy} onClick={() => {
                setSql(idea.sql)
                void run(idea.sql)
              }}>{idea.label}</button>
            ))}
          </div>
          <NetworkMap result={lastResult(view)} />
        </aside>
      </div>
    </div>
  )
}
