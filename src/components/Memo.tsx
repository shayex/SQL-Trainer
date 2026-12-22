import { useId, useState } from 'react'
import { MEMO } from '../../shared/content/memo.ts'
import { go, lessonPath } from '../router.ts'
import { writeJson } from '../storage.ts'
import { Text } from './Text.tsx'

const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

/** L'aide-mémoire. `full` ajoute les liens vers la voie libre et les leçons, qui quitteraient un exercice en cours. */
export function Memo({ full = false }: { full?: boolean }) {
  const [query, setQuery] = useState('')
  const id = useId()
  const wanted = plain(query.trim())
  const groups = MEMO.map((group) => ({
    ...group,
    entries: group.entries.filter((entry) => plain(`${entry.keyword} ${entry.description} ${group.title}`).includes(wanted)),
  })).filter((group) => group.entries.length > 0)

  const tryIt = (example: string) => {
    writeJson('sandbox', example)
    go('/voie-libre')
  }

  return (
    <div className={full ? 'memo full' : 'memo'}>
      <label htmlFor={id}>Chercher un mot-clé ou une idée</label>
      <input id={id} type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="trier, JOIN, doublons…" autoComplete="off" />
      {groups.length === 0 && <p className="hint-line">Rien ne correspond. Essaie un autre mot.</p>}
      <div className="memo-groups">
        {groups.map((group) => (
          <section key={group.title}>
            <h3>{group.title}</h3>
            {group.entries.map((entry) => (
              <div className="memo-entry" key={entry.keyword}>
                <p><code>{entry.keyword}</code> <Text>{entry.description}</Text></p>
                <pre tabIndex={0}><code>{entry.example}</code></pre>
                {full && (
                  <p className="memo-links">
                    <button type="button" className="link" onClick={() => tryIt(entry.example)}>Essayer</button>
                    <a href={lessonPath(entry.lesson)}>Voir la leçon</a>
                  </p>
                )}
              </div>
            ))}
          </section>
        ))}
      </div>
    </div>
  )
}
