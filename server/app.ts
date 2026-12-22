import express, { type NextFunction, type Request, type Response } from 'express'
import { parseProgress } from '../shared/progress.ts'
import type { Store, User } from './db.ts'
import { hashPassword, verifyPassword } from './password.ts'

const COOKIE = 'sqltrainer_session'
const USERNAME = /^[\p{L}\p{N}_-]{3,20}$/u

export interface AppOptions {
  store: Store
  /** Cookie réservé au HTTPS. */
  secureCookies: boolean
  /** Nombre de proxys de confiance devant l'application, pour lire la vraie adresse IP. */
  trustProxy?: number
  /** Tentatives de connexion ou d'inscription par adresse IP et par quart d'heure. */
  authLimit?: number
  staticDir?: string
}

export function createApp({ store, secureCookies, trustProxy = 0, authLimit = 20, staticDir }: AppOptions) {
  const app = express()
  app.disable('x-powered-by')
  app.set('trust proxy', trustProxy)

  app.use((_req, res, next) => {
    res.set({
      // 'wasm-unsafe-eval' est nécessaire à SQLite compilé en WebAssembly ; CodeMirror injecte ses styles.
      'Content-Security-Policy':
        "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; worker-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'same-origin',
    })
    next()
  })

  const api = express.Router()
  api.use((req, res, next) => {
    res.set('Cache-Control', 'no-store')
    // Un formulaire d'un autre site ne peut pas envoyer du JSON : complète SameSite=Lax contre le CSRF.
    if (req.method !== 'GET' && !req.is('application/json')) {
      res.status(415).json({ error: 'Le corps doit être en JSON.' })
      return
    }
    next()
  })
  api.use(express.json({ limit: '200kb' }))

  const token = (req: Request) => /(?:^|;\s*)sqltrainer_session=([\w-]+)/.exec(req.headers.cookie ?? '')?.[1]
  const currentUser = (req: Request) => {
    const value = token(req)
    return value ? store.sessionUser(value) : undefined
  }
  const cookieOptions = { httpOnly: true, sameSite: 'lax', secure: secureCookies, path: '/' } as const
  const openSession = (res: Response, user: User) => {
    res.cookie(COOKIE, store.createSession(user.id), { ...cookieOptions, maxAge: 30 * 86_400_000 })
    res.json({ user: { username: user.username }, progress: store.progress(user.id) })
  }

  const limitAuth = rateLimit(authLimit, 15 * 60_000)

  api.get('/me', (req, res) => {
    const user = currentUser(req)
    res.json(user ? { user: { username: user.username }, progress: store.progress(user.id) } : { user: null })
  })

  api.post('/register', limitAuth, async (req, res) => {
    const { username, password } = credentials(req.body)
    if (!USERNAME.test(username)) {
      res.status(400).json({ error: 'Le pseudo doit contenir de 3 à 20 lettres, chiffres, tirets ou tirets bas.' })
      return
    }
    if (password.length < 8 || password.length > 200) {
      res.status(400).json({ error: 'Le mot de passe doit contenir au moins 8 caractères.' })
      return
    }
    const user = store.createUser(username, await hashPassword(password))
    if (!user) {
      res.status(409).json({ error: 'Ce pseudo est déjà pris.' })
      return
    }
    openSession(res, user)
  })

  api.post('/login', limitAuth, async (req, res) => {
    const { username, password } = credentials(req.body)
    const user = store.findUser(username)
    if (!(await verifyPassword(password.slice(0, 200), user?.password)) || !user) {
      res.status(401).json({ error: 'Pseudo ou mot de passe incorrect.' })
      return
    }
    openSession(res, user)
  })

  api.post('/logout', (req, res) => {
    const value = token(req)
    if (value) store.deleteSession(value)
    res.clearCookie(COOKIE, cookieOptions)
    res.json({ ok: true })
  })

  /** Fusionne une progression dans celle du compte et renvoie le total. */
  api.post('/progress', (req, res) => {
    const user = currentUser(req)
    if (!user) {
      res.status(401).json({ error: 'Session expirée. Reconnecte-toi.' })
      return
    }
    store.addProgress(user.id, parseProgress(req.body))
    res.json({ progress: store.progress(user.id) })
  })

  api.use((_req, res) => {
    res.status(404).json({ error: 'Adresse inconnue.' })
  })
  api.use((error: Error & { status?: number }, _req: Request, res: Response, _next: NextFunction) => {
    const status = error.status && error.status < 500 ? error.status : 500
    if (status === 500) console.error(error)
    res.status(status).json({ error: status === 500 ? 'Le serveur a rencontré un problème.' : 'Requête invalide.' })
  })
  app.use('/api', api)

  if (staticDir) {
    app.use('/assets', express.static(`${staticDir}/assets`, { immutable: true, maxAge: '1y', fallthrough: false }))
    app.use(express.static(staticDir))
  }
  return app
}

function credentials(body: unknown): { username: string; password: string } {
  const { username, password } = (body ?? {}) as Record<string, unknown>
  return { username: typeof username === 'string' ? username.trim() : '', password: typeof password === 'string' ? password : '' }
}

/** Compteur en mémoire, suffisant pour un seul processus. */
function rateLimit(max: number, windowMs: number) {
  const hits = new Map<string, { count: number; resetAt: number }>()
  return (req: Request, res: Response, next: NextFunction) => {
    const time = Date.now()
    if (hits.size > 10_000) for (const [ip, hit] of hits) if (hit.resetAt < time) hits.delete(ip)
    const ip = req.ip ?? ''
    let hit = hits.get(ip)
    if (!hit || hit.resetAt < time) hits.set(ip, (hit = { count: 0, resetAt: time + windowMs }))
    if (++hit.count > max) {
      res.set('Retry-After', String(Math.ceil((hit.resetAt - time) / 1000)))
      res.status(429).json({ error: 'Trop de tentatives. Réessaie dans quelques minutes.' })
      return
    }
    next()
  }
}
