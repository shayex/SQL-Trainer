import { randomBytes } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import type { Progress } from '../shared/progress.ts'
import { hashToken } from './password.ts'

const SESSION_DAYS = 30
const now = () => Math.floor(Date.now() / 1000)

export interface User {
  id: number
  username: string
}

export function openStore(path: string) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true })
  const db = new DatabaseSync(path)
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY,
      username TEXT NOT NULL,
      username_key TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS completions (
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      exercise_id TEXT NOT NULL,
      at TEXT NOT NULL,
      day TEXT NOT NULL,
      first_try INTEGER NOT NULL,
      hint INTEGER NOT NULL,
      solution INTEGER NOT NULL,
      PRIMARY KEY (user_id, exercise_id)
    );
    CREATE TABLE IF NOT EXISTS active_days (
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      day TEXT NOT NULL,
      PRIMARY KEY (user_id, day)
    );
  `)

  const key = (username: string) => username.normalize('NFKC').toLowerCase()

  return {
    close: () => db.close(),

    /** Renvoie null si le pseudo est déjà pris. */
    createUser(username: string, password: string): User | null {
      const result = db
        .prepare('INSERT INTO users (username, username_key, password, created_at) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING')
        .run(username, key(username), password, now())
      return result.changes ? { id: Number(result.lastInsertRowid), username } : null
    },

    findUser(username: string) {
      return db.prepare('SELECT id, username, password FROM users WHERE username_key = ?').get(key(username)) as (User & { password: string }) | undefined
    },

    /** Le jeton n'est stocké que haché : une fuite de la base ne permet pas de se connecter. */
    createSession(userId: number): string {
      const token = randomBytes(32).toString('base64url')
      db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(now())
      db.prepare('INSERT INTO sessions VALUES (?, ?, ?)').run(hashToken(token), userId, now() + SESSION_DAYS * 86_400)
      return token
    },

    sessionUser(token: string): User | undefined {
      return db
        .prepare('SELECT u.id, u.username FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at >= ?')
        .get(hashToken(token), now()) as User | undefined
    },

    deleteSession(token: string) {
      db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(token))
    },

    progress(userId: number): Progress {
      const completions = db.prepare('SELECT * FROM completions WHERE user_id = ? ORDER BY at').all(userId)
      const days = db.prepare('SELECT day FROM active_days WHERE user_id = ? ORDER BY day').all(userId)
      return {
        completions: completions.map((c) => ({
          id: String(c.exercise_id),
          at: String(c.at),
          day: String(c.day),
          firstTry: c.first_try === 1,
          hint: c.hint === 1,
          solution: c.solution === 1,
        })),
        days: days.map((d) => String(d.day)),
      }
    },

    /** Ajoute sans jamais écraser : pour un même exercice, la réussite la plus ancienne reste. */
    addProgress(userId: number, progress: Progress) {
      const addCompletion = db.prepare(`
        INSERT INTO completions VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT DO UPDATE SET at = excluded.at, day = excluded.day, first_try = excluded.first_try, hint = excluded.hint, solution = excluded.solution
        WHERE excluded.at < completions.at`)
      const addDay = db.prepare('INSERT INTO active_days VALUES (?, ?) ON CONFLICT DO NOTHING')
      db.exec('BEGIN')
      try {
        for (const c of progress.completions) addCompletion.run(userId, c.id, c.at, c.day, +c.firstTry, +c.hint, +c.solution)
        for (const day of progress.days) addDay.run(userId, day)
        db.exec('COMMIT')
      } catch (error) {
        db.exec('ROLLBACK')
        throw error
      }
    },
  }
}

export type Store = ReturnType<typeof openStore>
