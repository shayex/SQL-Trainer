import type { Progress } from '../shared/progress.ts'

export interface Session {
  user: { username: string }
  progress: Progress
}

export class ApiError extends Error {
  /** 0 quand le serveur est injoignable. */
  readonly status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

async function call<T>(path: string, body?: unknown): Promise<T> {
  const unreachable = new ApiError('Le serveur de comptes est injoignable. Réessaie plus tard.', 0)
  let response: Response
  try {
    response = await fetch(`/api${path}`, body === undefined ? {} : {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  } catch {
    throw unreachable
  }
  // Un hébergement statique répond par du HTML, un proxy sans serveur derrière par du texte.
  const data = await response.json().catch(() => null)
  if (data === null) throw unreachable
  if (!response.ok) throw new ApiError(data.error ?? 'Une erreur est survenue.', response.status)
  return data
}

export const api = {
  me: () => call<Session | { user: null }>('/me'),
  register: (username: string, password: string) => call<Session>('/register', { username, password }),
  login: (username: string, password: string) => call<Session>('/login', { username, password }),
  logout: () => call<{ ok: true }>('/logout', {}),
  save: (progress: Progress) => call<{ progress: Progress }>('/progress', progress),
}
