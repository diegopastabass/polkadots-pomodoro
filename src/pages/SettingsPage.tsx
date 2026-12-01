import { sendEmailVerification } from 'firebase/auth'
import { ProfileForm } from '../components/ProfileForm'
import { Button, Card, NumberStepper, Toggle } from '../components/ui/Pixel'
import { Bell, Clock, Crown, Keyboard, Logout, User, Volume3 } from '../components/ui/icons'
import { useAuth } from '../context/AuthContext'
import { useSettings } from '../context/SettingsContext'
import { useToast } from '../context/ToastContext'
import { firebaseErrorMessage } from '../lib/format'
import { notificationsSupported, requestNotificationPermission, sendNotification } from '../lib/notify'
import { playMelody, unlockAudio } from '../lib/sound'

const SHORTCUTS = [
  ['Espacio', 'Empezar / pausar'],
  ['R', 'Reiniciar fase'],
  ['N', 'Terminar / saltar fase'],
  ['F', 'Pantalla completa'],
  ['M', 'Silenciar'],
  ['1 · 2 · 3', 'Foco · descanso · largo'],
]

export function SettingsPage() {
  const { settings, update } = useSettings()
  const { user, adminPendingVerification, refreshUser, logout } = useAuth()
  const toast = useToast()
  const permission = notificationsSupported() ? Notification.permission : 'denied'

  async function toggleNotifications(on: boolean) {
    if (!on) return update({ notifications: false })
    if (!notificationsSupported()) return toast('Tu navegador no soporta notificaciones.', 'error')
    const p = await requestNotificationPermission()
    if (p === 'granted') {
      update({ notifications: true })
      sendNotification('¡Notificaciones activadas!', 'Te avisaremos al terminar cada fase.')
    } else {
      toast('Permiso de notificaciones denegado. Actívalo en la configuración del navegador.', 'error')
    }
  }

  return (
    <div className="stagger grid gap-6 lg:grid-cols-2">
      <Card title="Temporizador" icon={<Clock width={16} height={16} />}>
        <NumberStepper label="Foco" suffix="min" value={settings.focusMin} min={1} max={180} onChange={(v) => update({ focusMin: v })} />
        <NumberStepper label="Descanso corto" suffix="min" value={settings.shortMin} min={1} max={60} onChange={(v) => update({ shortMin: v })} />
        <NumberStepper label="Descanso largo" suffix="min" value={settings.longMin} min={1} max={90} onChange={(v) => update({ longMin: v })} />
        <NumberStepper label="Largo cada" suffix="pom" value={settings.longEvery} min={2} max={12} onChange={(v) => update({ longEvery: v })} />
        <NumberStepper label="Meta diaria" suffix="min" step={15} value={settings.dailyGoalMin} min={15} max={720} onChange={(v) => update({ dailyGoalMin: v })} />
        <div className="mt-2 border-t-4 border-dotted border-ink/20 pt-2">
          <Toggle label="Auto-iniciar descansos" checked={settings.autoStartBreaks} onChange={(v) => update({ autoStartBreaks: v })} />
          <Toggle label="Auto-iniciar foco" checked={settings.autoStartFocus} onChange={(v) => update({ autoStartFocus: v })} />
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="ghost" size="sm" onClick={() => update({ focusMin: 25, shortMin: 5, longMin: 15, longEvery: 4 })}>
            Clásico 25/5
          </Button>
          <Button variant="ghost" size="sm" onClick={() => update({ focusMin: 50, shortMin: 10, longMin: 30, longEvery: 3 })}>
            Largo 50/10
          </Button>
          <Button variant="ghost" size="sm" onClick={() => update({ focusMin: 90, shortMin: 20, longMin: 30, longEvery: 2 })}>
            Profundo 90/20
          </Button>
        </div>
      </Card>

      <div className="stagger flex flex-col gap-6">
        <Card title="Sonido y avisos" icon={<Volume3 width={16} height={16} />}>
          <Toggle label="Sonido al terminar" checked={settings.sound} onChange={(v) => update({ sound: v })} />
          <Toggle label="Tic-tac" description="Un clic suave cada segundo" checked={settings.tick} onChange={(v) => update({ tick: v })} />
          <label className="flex items-center justify-between gap-4 py-2">
            <span className="text-xl">Volumen</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.volume}
              onChange={(e) => update({ volume: Number(e.target.value) })}
              className="accent-pink-deep w-40 pointer-coarse:h-8 pointer-coarse:w-44"
            />
          </label>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              unlockAudio()
              playMelody('focusEnd', settings.volume)
            }}
          >
            Probar sonido
          </Button>
          <div className="mt-3 border-t-4 border-dotted border-ink/20 pt-2">
            <Toggle
              label="Notificaciones del navegador"
              description={
                permission === 'denied' && notificationsSupported()
                  ? 'Bloqueadas por el navegador'
                  : 'Aviso al terminar cada fase aunque estés en otra pestaña'
              }
              checked={settings.notifications && permission === 'granted'}
              onChange={(v) => void toggleNotifications(v)}
            />
          </div>
        </Card>

        <Card title="Perfil" icon={<User width={16} height={16} />}>
<ProfileForm />
          <p className="text-muted mt-3 text-lg">Correo: {user?.email}</p>
          {/* En móvil el botón de salir vive aquí (la cabecera queda más limpia) */}
          <Button variant="ghost" size="sm" className="mt-3 md:hidden" onClick={() => void logout()}>
            <Logout width={14} height={14} /> Cerrar sesión
          </Button>

          {adminPendingVerification && (
            <div className="mt-4 bg-butter p-3 text-black">
              <p className="mb-2 flex items-center gap-2 text-xl">
                <Crown width={18} height={18} /> Verifica tu correo para activar el panel de moderación.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="white"
                  onClick={() =>
                    user &&
                    sendEmailVerification(user)
                      .then(() => toast('Correo de verificación enviado', 'success'))
                      .catch((e) => toast(firebaseErrorMessage(e), 'error'))
                  }
                >
                  Enviar verificación
                </Button>
                <Button size="sm" variant="black" onClick={() => void refreshUser()}>
                  Ya verifiqué
                </Button>
              </div>
            </div>
          )}
        </Card>

        {/* Los atajos de teclado no aplican en pantallas táctiles */}
        <Card title="Atajos" icon={<Keyboard width={16} height={16} />} className="pointer-coarse:hidden">
          <ul className="grid gap-2">
            {SHORTCUTS.map(([k, d]) => (
              <li key={k} className="flex items-center justify-between gap-2 text-xl">
                <span>{d}</span>
                <kbd className="font-pixel pixel-box-flat bg-card-2 px-2 py-1 text-[0.55rem]">{k}</kbd>
              </li>
            ))}
          </ul>
          <p className="text-muted mt-3 flex items-center gap-2 text-lg">
            <Bell width={16} height={16} /> Mantén la pestaña abierta para que el timer avise a tiempo.
          </p>
        </Card>
      </div>
    </div>
  )
}
