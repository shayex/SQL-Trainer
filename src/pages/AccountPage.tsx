import { useState, type FormEvent } from 'react'
import { useGame } from '../game.tsx'
import { go } from '../router.ts'

export function AccountPage() {
  const { account, username, stats, signIn, signOut } = useGame()
  const [mode, setMode] = useState<'login' | 'register'>(stats.done.size > 0 ? 'register' : 'login')
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const attempt = async (action: () => Promise<void>) => {
    setBusy(true)
    setError('')
    try {
      await action()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause))
    } finally {
      setBusy(false)
    }
  }
  const submit = (event: FormEvent) => {
    event.preventDefault()
    void attempt(async () => {
      await signIn(mode, name, password)
      go('/carnet')
    })
  }

  if (account === 'loading') return <div className="account-page" />
  if (account === 'user') {
    return (
      <div className="account-page">
        <h1>Bonjour {username}</h1>
        <p>Ta progression est enregistrée sur ton compte. Tu peux la retrouver depuis n’importe quel appareil.</p>
        {error && <p className="message error" role="alert">{error}</p>}
        <button type="button" className="button secondary" disabled={busy} onClick={() => attempt(signOut)}>Se déconnecter</button>
      </div>
    )
  }

  const register = mode === 'register'
  return (
    <div className="account-page">
      <h1>{register ? 'Créer un compte' : 'Se connecter'}</h1>
      <p>{register ? 'Retrouve ton XP et tes tampons sur tous tes appareils. Ce que tu as déjà réussi ici sera ajouté au compte.' : 'Ce que tu as réussi sans compte sur ce navigateur rejoindra ta progression.'}</p>
      {account === 'unavailable' && <p className="message wrong">Le serveur de comptes est injoignable pour le moment. Tu peux jouer : ta progression reste dans ce navigateur.</p>}
      <form onSubmit={submit}>
        <label htmlFor="username">Pseudo</label>
        <input id="username" autoComplete="username" required minLength={3} maxLength={20} value={name} onChange={(event) => setName(event.target.value)} aria-describedby={register ? 'username-help' : undefined} />
        {register && <small id="username-help">De 3 à 20 lettres, chiffres, tirets ou tirets bas.</small>}
        <label htmlFor="password">Mot de passe</label>
        <input id="password" type="password" autoComplete={register ? 'new-password' : 'current-password'} required minLength={register ? 8 : undefined} maxLength={200} value={password} onChange={(event) => setPassword(event.target.value)} aria-describedby={register ? 'password-help' : undefined} />
        {register && <small id="password-help">8 caractères minimum. Garde-le bien : il n’existe pas encore de récupération par e-mail.</small>}
        {error && <p className="message error" role="alert">{error}</p>}
        <button className="button primary" disabled={busy}>{register ? 'Créer mon compte' : 'Se connecter'}</button>
      </form>
      <button type="button" className="link" onClick={() => { setMode(register ? 'login' : 'register'); setError('') }}>
        {register ? 'J’ai déjà un compte' : 'Créer un compte'}
      </button>
    </div>
  )
}
