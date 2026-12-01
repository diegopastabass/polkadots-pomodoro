import { useState, type FormEvent } from 'react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { avatarFor } from '../lib/avatars'
import { firebaseErrorMessage } from '../lib/format'
import { USERNAME_RE } from '../lib/types'
import { saveProfile } from '../services/data'
import { AvatarPicker } from './AvatarPicker'
import { Button, Field } from './ui/Pixel'

function suggestUsername(email: string | null | undefined) {
  return (email?.split('@')[0] ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 20)
}

export function ProfileForm({ submitLabel = 'Guardar', onSaved }: { submitLabel?: string; onSaved?: () => void }) {
  const { user, profile, publicProfile } = useAuth()
  const toast = useToast()
  const [displayName, setDisplayName] = useState(publicProfile?.displayName ?? profile?.displayName ?? '')
  const [username, setUsername] = useState(publicProfile?.username ?? suggestUsername(user?.email))
  const [avatar, setAvatar] = useState(publicProfile?.avatar ?? avatarFor(user?.uid ?? ''))
  const [avatarBg, setAvatarBg] = useState(publicProfile?.avatarBg ?? 'auto')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const validUsername = USERNAME_RE.test(username)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!user) return
    if (!validUsername) return setError('El @usuario debe tener 3 a 20 caracteres: letras minúsculas, números o _.')
    if (!displayName.trim()) return setError('Escribe tu nombre.')
    setBusy(true)
    setError(null)
    try {
      await saveProfile(user.uid, { username, displayName, avatar, avatarBg }, publicProfile)
      toast('Perfil guardado', 'success')
      onSaved?.()
    } catch (err) {
      setError(firebaseErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={onSubmit}>
      <Field label="Tu nombre">
        <input className="pixel-input" value={displayName} maxLength={60} onChange={(e) => setDisplayName(e.target.value)} required />
      </Field>
      <Field label="@usuario" hint="Tus amigos te buscarán con este nombre exacto. Minúsculas, números y _ (3 a 20).">
        <div className="flex items-center">
          <span className="font-pixel mr-1 text-xs">@</span>
          <input
            className="pixel-input flex-1"
            value={username}
            maxLength={20}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
            aria-invalid={!validUsername}
            required
          />
        </div>
      </Field>
      <Field label="Avatar">
        <AvatarPicker value={avatar} onChange={setAvatar} bg={avatarBg} onBgChange={setAvatarBg} />
      </Field>
      {error && (
        <p className="mb-3 bg-danger px-3 py-2 text-lg text-white" role="alert">
          {error}
        </p>
      )}
      <Button type="submit" disabled={busy} className="w-[calc(100%-8px)]">
        {busy ? 'Guardando…' : submitLabel}
      </Button>
    </form>
  )
}
