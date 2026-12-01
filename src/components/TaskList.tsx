import { useState, type FormEvent } from 'react'
import { useAuth } from '../context/AuthContext'
import { usePomodoro } from '../context/PomodoroContext'
import { useToast } from '../context/ToastContext'
import { useTasks } from '../hooks/useData'
import { firebaseErrorMessage } from '../lib/format'
import { haptic } from '../lib/haptics'
import { addTask, deleteTask, setTaskDone } from '../services/data'
import { Card, Empty, Spinner } from './ui/Pixel'
import { Checkbox, CheckboxOn, Notes, Plus, Target, Trash } from './ui/icons'

export function TaskList() {
  const { user } = useAuth()
  const { data: tasks, loading } = useTasks(user?.uid)
  const { activeTaskId, setActiveTask } = usePomodoro()
  const toast = useToast()
  const [title, setTitle] = useState('')
  const [estimate, setEstimate] = useState(1)
  const [showDone, setShowDone] = useState(false)
  // Tareas que se están animando (marcadas como hechas o eliminadas) antes de escribir en Firestore
  const [leaving, setLeaving] = useState<Set<string>>(() => new Set())

  if (!user) return null
  const uid = user.uid
  const pending = tasks.filter((t) => !t.done)
  const done = tasks.filter((t) => t.done)

  const guard = (p: Promise<unknown>) => p.catch((e) => toast(firebaseErrorMessage(e), 'error'))

  /** Deja que corra la animación de salida y luego aplica el cambio */
  function animateOut(id: string, action: () => Promise<unknown>) {
    setLeaving((s) => new Set(s).add(id))
    setTimeout(() => {
      void guard(action())
      // Firestore aplica la escritura local casi al instante; se limpia un poco después para evitar parpadeos
      setTimeout(
        () =>
          setLeaving((s) => {
            const next = new Set(s)
            next.delete(id)
            return next
          }),
        250,
      )
    }, 280)
  }

  function onAdd(e: FormEvent) {
    e.preventDefault()
    if (!title.trim()) return
    haptic('tap')
    void guard(addTask(uid, title, estimate))
    setTitle('')
    setEstimate(1)
  }

  return (
    <Card
      title="Tareas"
      icon={<Notes width={16} height={16} />}
      action={<span className="font-pixel text-[0.55rem]">{pending.length} pendientes</span>}
    >
      <form onSubmit={onAdd} className="mb-4 flex items-stretch gap-2">
        <input
          className="pixel-input min-w-0 flex-1"
          placeholder="¿Qué vas a estudiar?"
          enterKeyHint="done"
          value={title}
          maxLength={200}
          onChange={(e) => setTitle(e.target.value)}
        />
        <label className="pixel-box-flat flex shrink-0 items-center gap-1 bg-card-2 px-2" title="Pomodoros estimados">
          <Target width={16} height={16} aria-hidden />
          <input
            type="number"
            min={1}
            max={20}
            value={estimate}
            onChange={(e) => setEstimate(Math.max(1, Math.min(20, Number(e.target.value) || 1)))}
            inputMode="numeric"
            className="font-pixel w-8 bg-transparent text-center text-[0.65rem] pointer-coarse:w-10"
            aria-label="Pomodoros estimados"
          />
        </label>
        <button type="submit" className="pixel-btn bg-pink text-black !p-2" aria-label="Agregar tarea">
          <Plus width={20} height={20} />
        </button>
      </form>

      {loading ? (
        <Spinner />
      ) : pending.length === 0 ? (
        <Empty icon={<Notes width={32} height={32} />}>Sin tareas pendientes. ¡Agrega una!</Empty>
      ) : (
        <ul className="flex flex-col gap-2">
          {pending.map((t) => {
            const active = t.id === activeTaskId
            const out = leaving.has(t.id)
            return (
              <li
                key={t.id}
                className={`pixel-box-flat flex items-center gap-1 px-1 transition-colors duration-300 ${active ? 'bg-pink-soft' : 'bg-card'} ${
                  out ? 'item-out' : 'animate-item-in'
                }`}
              >
                <button
                  type="button"
                  aria-label="Marcar como hecha"
                  disabled={out}
                  onClick={() => {
                    haptic('success')
                    if (active) setActiveTask(null, null)
                    animateOut(t.id, () => setTaskDone(uid, t.id, true))
                  }}
                  className="grid size-11 shrink-0 place-items-center transition-transform active:scale-90"
                >
                  {out ? (
                    <CheckboxOn width={22} height={22} className="animate-nav-pop text-pink-deep" />
                  ) : (
                    <Checkbox width={22} height={22} />
                  )}
                </button>
                <button
                  type="button"
                  className={`min-h-11 min-w-0 flex-1 truncate text-left text-xl transition-opacity ${out ? 'line-through opacity-60' : ''}`}
                  onClick={() => {
                    haptic('tap')
                    setActiveTask(active ? null : t.id, active ? null : t.title)
                  }}
                  title={active ? 'Tarea activa (clic para quitar)' : 'Marcar como tarea activa'}
                >
                  {active && <span className="font-pixel text-pink-deep animate-pop mr-2 inline-block text-[0.55rem]">▶</span>}
                  {t.title}
                </button>
                <span className="font-pixel text-muted shrink-0 text-[0.55rem]" title="Pomodoros hechos / estimados">
                  {t.completed}/{t.estimate}
                </span>
                <button
                  type="button"
                  aria-label="Eliminar tarea"
                  disabled={out}
                  className="text-muted hover:text-danger active:text-danger grid size-11 shrink-0 place-items-center transition-colors"
                  onClick={() => {
                    haptic('warn')
                    if (active) setActiveTask(null, null)
                    animateOut(t.id, () => deleteTask(uid, t.id))
                  }}
                >
                  <Trash width={18} height={18} />
                </button>
              </li>
            )
          })}
        </ul>
      )}

      {done.length > 0 && (
        <div className="mt-4">
          <button
            type="button"
            className="font-pixel text-muted flex min-h-11 items-center gap-2 text-[0.55rem] uppercase"
            aria-expanded={showDone}
            onClick={() => setShowDone((v) => !v)}
          >
            <span className={`inline-block transition-transform duration-300 ease-[var(--ease-spring)] ${showDone ? 'rotate-90' : ''}`}>▶</span>
            Hechas ({done.length})
          </button>
          <div className="expander" data-open={showDone}>
            <div>
            <ul className="mt-1 flex flex-col gap-1">
              {done.map((t) => (
                <li key={t.id} className={`text-muted flex items-center gap-1 text-xl ${leaving.has(t.id) ? 'item-out' : 'animate-item-in'}`}>
                  <button
                    type="button"
                    aria-label="Marcar como pendiente"
                    tabIndex={showDone ? undefined : -1}
                    onClick={() => {
                      haptic('tap')
                      animateOut(t.id, () => setTaskDone(uid, t.id, false))
                    }}
                    className="grid size-10 shrink-0 place-items-center active:scale-90"
                  >
                    <CheckboxOn width={20} height={20} />
                  </button>
                  <span className="flex-1 truncate line-through">{t.title}</span>
                  <button
                    type="button"
                    aria-label="Eliminar tarea"
                    tabIndex={showDone ? undefined : -1}
                    className="hover:text-danger grid size-10 shrink-0 place-items-center"
                    onClick={() => animateOut(t.id, () => deleteTask(uid, t.id))}
                  >
                    <Trash width={16} height={16} />
                  </button>
                </li>
              ))}
            </ul>
            </div>
          </div>
        </div>
      )}
    </Card>
  )
}
