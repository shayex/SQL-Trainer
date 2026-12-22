import { useEffect, useState } from 'react'
import { failureView, toView, Workbench, type View } from '../components/Workbench.tsx'
import { sqlClient } from '../sql/client.ts'
import { readJson, writeJson } from '../storage.ts'

const START = 'SELECT tr.nom, COUNT(*) AS trajets\nFROM trajets AS t\nJOIN trains AS tr ON tr.id = t.train_id\nGROUP BY tr.nom\nORDER BY trajets DESC;'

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

  return (
    <div className="sandbox">
      <h1>Voie libre</h1>
      <p className="lead">Aucune consigne ici : écris ce que tu veux. Tes modifications restent d’une requête à l’autre, jusqu’à la remise à neuf ou au rechargement de la page.</p>
      <Workbench
        sql={sql}
        onSqlChange={setSql}
        view={view}
        onView={setView}
        busy={busy}
        onRun={() => act(async () => setView(toView(await sqlClient.sandbox(sql))))}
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
    </div>
  )
}
