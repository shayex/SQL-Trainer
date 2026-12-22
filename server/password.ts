import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'

const COST = { N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024 }
const LENGTH = 32

function derive(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password.normalize('NFKC'), salt, LENGTH, COST, (error, key) => (error ? reject(error) : resolve(key)))
  })
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16)
  return `${salt.toString('base64')}:${(await derive(password, salt)).toString('base64')}`
}

const DUMMY = `${Buffer.alloc(16).toString('base64')}:${Buffer.alloc(LENGTH).toString('base64')}`

/** Sans compte (stored absent), le calcul a lieu quand même : la durée ne révèle pas si le pseudo existe. */
export async function verifyPassword(password: string, stored: string | undefined): Promise<boolean> {
  const [salt, expected] = (stored ?? DUMMY).split(':').map((part) => Buffer.from(part, 'base64'))
  const matches = timingSafeEqual(await derive(password, salt), expected)
  return matches && stored !== undefined
}

export const hashToken = (token: string) => createHash('sha256').update(token).digest('hex')
