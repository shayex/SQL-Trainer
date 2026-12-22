import { useSyncExternalStore } from 'react'

/** Routage par ancre (#/…) : le site fonctionne sur n'importe quel hébergement statique. */
const subscribe = (notify: () => void) => {
  window.addEventListener('hashchange', notify)
  return () => window.removeEventListener('hashchange', notify)
}

export function useRoute(): string[] {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash)
  return hash.replace(/^#\/?/, '').split('/').filter(Boolean)
}

export const go = (path: string) => {
  window.location.hash = path
}

/** `step` vaut 0 pour le cours, puis 1, 2, 3… pour les exercices. */
export const lessonPath = (lessonId: string, step = 0) => `#/lecon/${lessonId}${step ? `/${step}` : ''}`
