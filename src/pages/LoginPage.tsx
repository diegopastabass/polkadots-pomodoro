import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth'
import { useState, type FormEvent } from 'react'
import { Button, Field } from '../components/ui/Pixel'
import { Clock, Google, Moon, Sun } from '../components/ui/icons'
import { useTheme } from '../context/ThemeContext'
import { useToast } from '../context/ToastContext'
import { auth, firebaseConfigured, googleProvider } from '../lib/firebase'
import { firebaseErrorMessage } from '../lib/format'

type Mode = 'login' | 'register' | 'reset'

export function LoginPage() {
  const [mode, setMode] = useState<Mode>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const toast = useToast()
  const { theme, toggle } = useTheme()

  async function run(fn: () => Promise<void>) {
    setBusy(true)
    setError(null)
    try {
      await fn()
    } catch (err) {
      setError(firebaseErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    void run(async () => {
      if (mode === 'login') {
        await signInWithEmailAndPassword(auth, email, password)
      } else if (mode === 'register') {
        try {
          if (name.trim()) sessionStorage.setItem('pendingName', name.trim())
        } catch {
          /* sin acceso a sessionStorage */
        }
        const cred = await createUserWithEmailAndPassword(auth, email, password)
        if (name.trim()) await updateProfile(cred.user, { displayName: name.trim() })
        await sendEmailVerification(cred.user).catch(() => undefined)
        toast('¡Cuenta creada! Te enviamos un correo de verificación.', 'success')
      } else {
        await sendPasswordResetEmail(auth, email)
        toast('Te enviamos un correo para restablecer la contraseña.', 'success')
        setMode('login')
      }
    })
  }

  return (
    <div className="polka flex min-h-dvh items-center justify-center p-4">
      <div className="absolute top-4 right-4">
        <button type="button" onClick={toggle} className="pixel-btn bg-card text-ink !p-2" aria-label="Cambiar tema">
          {theme === 'dark' ? <Sun width={20} height={20} /> : <Moon width={20} height={20} />}
        </button>
      </div>

      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <div className="pixel-box animate-float mx-auto mb-4 grid h-20 w-20 place-items-center bg-pink text-black">
            <Clock width={48} height={48} />
          </div>
          <h1 className="font-pixel text-outline text-xl leading-snug text-card uppercase sm:text-2xl">
            Polkadots
            <br />
            Pomodoro
          </h1>
          <p className="font-pixel mt-3 inline-block bg-ink px-2 py-1 text-[0.55rem] text-card uppercase">
            Estudia · Acumula · Canjea
          </p>
        </div>

        <div className="pixel-box bg-card">
          <div className="grid grid-cols-2 border-b-4 border-ink">
            {(['login', 'register'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setMode(m)
                  setError(null)
                }}
                className={`font-pixel py-3 text-[0.6rem] uppercase ${
                  mode === m || (mode === 'reset' && m === 'login') ? 'bg-pink text-black' : 'bg-card-2'
                }`}
              >
                {m === 'login' ? 'Entrar' : 'Registrarse'}
              </button>
            ))}
          </div>

          <form onSubmit={onSubmit} className="p-5">
            {!firebaseConfigured && (
              <p className="mb-4 bg-butter p-2 text-lg text-black">
                Falta configurar Firebase: copia <code>.env.example</code> a <code>.env.local</code> y rellena las
                credenciales.
              </p>
            )}

            {mode === 'register' && (
              <Field label="Nombre">
                <input className="pixel-input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
              </Field>
            )}
            <Field label="Correo">
              <input
                className="pixel-input"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
              />
            </Field>
            {mode !== 'reset' && (
              <Field label="Contraseña">
                <input
                  className="pixel-input"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                />
              </Field>
            )}

            {error && (
              <p className="mb-3 bg-danger px-3 py-2 text-lg text-white" role="alert">
                {error}
              </p>
            )}

            <Button type="submit" className="mt-2 w-[calc(100%-8px)]" disabled={busy}>
              {busy ? 'Cargando…' : mode === 'login' ? 'Entrar' : mode === 'register' ? 'Crear cuenta' : 'Enviar correo'}
            </Button>

            <div className="mt-3 flex justify-between text-lg">
              {mode === 'login' ? (
                <button type="button" className="text-muted underline" onClick={() => setMode('reset')}>
                  ¿Olvidaste tu contraseña?
                </button>
              ) : mode === 'reset' ? (
                <button type="button" className="text-muted underline" onClick={() => setMode('login')}>
                  Volver
                </button>
              ) : (
                <span />
              )}
            </div>

            <div className="my-4 flex items-center gap-3">
              <span className="h-1 flex-1 bg-ink" />
              <span className="font-pixel text-[0.55rem]">O</span>
              <span className="h-1 flex-1 bg-ink" />
            </div>

            <Button
              variant="white"
              className="w-[calc(100%-8px)]"
              disabled={busy}
              onClick={() => void run(async () => void (await signInWithPopup(auth, googleProvider)))}
            >
              <Google width={18} height={18} /> Continuar con Google
            </Button>
          </form>
        </div>
      </div>
    </div>
  )
}
