import { ProfileForm } from '../components/ProfileForm'
import { Logout } from '../components/ui/icons'
import { useAuth } from '../context/AuthContext'

/** Se muestra hasta que el usuario elige su @usuario y avatar */
export function WelcomePage() {
  const { logout } = useAuth()
  return (
    <div className="polka flex min-h-dvh items-center justify-center p-4">
      <div className="w-full max-w-md">
        <h1 className="font-pixel text-outline mb-6 text-center text-lg leading-snug text-card uppercase">
          ¡Bienvenida/o!
        </h1>
        <div className="pixel-box bg-card">
          <header className="border-b-4 border-ink bg-pink px-4 py-3 text-black">
            <h2 className="font-pixel text-[0.65rem] uppercase">Crea tu perfil</h2>
          </header>
          <div className="p-5">
            <p className="mb-4 text-xl leading-tight">
              Elige un @usuario para que tus amigos te encuentren y un animalito que te represente.
            </p>
            <ProfileForm submitLabel="¡Listo!" />
          </div>
        </div>
        <button type="button" onClick={() => void logout()} className="font-pixel mx-auto mt-4 flex items-center gap-2 bg-ink px-2 py-1 text-[0.55rem] text-card uppercase">
          <Logout width={14} height={14} /> Cerrar sesión
        </button>
      </div>
    </div>
  )
}
