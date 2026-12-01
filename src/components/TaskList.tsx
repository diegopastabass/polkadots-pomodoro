import { useState, type FormEvent } from 'react'
import { useAuth } from '../context/AuthContext'
import { usePomodoro } from '../context/PomodoroContext'
import { useToast } from '../context/ToastContext'
import { useTasks } from '../hooks/useData'
import { firebaseErrorMessage } from '../lib/format'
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

  if (!user) return null
  const uid = user.uid
  const pending = tasks.filter((t) => !t.done)
  const done = tasks.filter((t) => t.done)

  const guard = (p: Promise<unknown>) => p.catch((e) => toast(firebaseErrorMessage(e), 'error'))

  function onAdd(e: FormEvent) {
    e.preventDefault()
    if (!title.trim()) return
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
          className="pixel-input flex-1"
          placeholder="¿Qué vas a estudiar?"
          value={title}
          maxLength={200}
          onChange={(e) => setTitle(e.target.value)}
        />
        <label className="pixel-box-flat flex items-center gap-1 bg-card-2 px-2" title="Pomodoros estimados">
          <Target width={16} height={16} aria-hidden />
          <input
            type="number"
            min={1}
            max={20}
            value={estimate}
            onChange={(e) => setEstimate(Math.max(1, Math.min(20, Number(e.target.value) || 1)))}
            className="font-pixel w-8 bg-transparent text-center text-[0.65rem]"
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
            return (
              <li
                key={t.id}
                className={`pixel-box-flat flex items-center gap-2 px-2 py-1 ${active ? 'bg-pink-soft' : 'bg-card'}`}
              >
                <button
                  type="button"
                  aria-label="Marcar como hecha"
                  onClick={() => {
                    void guard(setTaskDone(uid, t.id, true))
                    if (active) setActiveTask(null, null)
                  }}
                  className="shrink-0 p-1"
                >
                  <Checkbox width={22} height={22} />
                </button>
                <button
                  type="button"
                  className="min-w-0 flex-1 truncate text-left text-xl"
                  onClick={() => setActiveTask(active ? null : t.id, active ? null : t.title)}
                  title={active ? 'Tarea activa (clic para quitar)' : 'Marcar como tarea activa'}
                >
                  {active && <span className="font-pixel text-pink-deep mr-2 text-[0.55rem]">▶</span>}
                  {t.title}
                </button>
                <span className="font-pixel text-muted shrink-0 text-[0.55rem]" title="Pomodoros hechos / estimados">
                  {t.completed}/{t.estimate}
                </span>
                <button
                  type="button"
                  aria-label="Eliminar tarea"
                  className="text-muted hover:text-danger shrink-0 p-1"
                  onClick={() => {
                    void guard(deleteTask(uid, t.id))
                    if (active) setActiveTask(null, null)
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
          <button type="button" className="font-pixel text-muted text-[0.55rem] uppercase" onClick={() => setShowDone((v) => !v)}>
            {showDone ? '▼' : '▶'} Hechas ({done.length})
          </button>
          {showDone && (
            <ul className="mt-2 flex flex-col gap-1">
              {done.map((t) => (
                <li key={t.id} className="text-muted flex items-center gap-2 text-xl">
                  <button type="button" aria-label="Marcar como pendiente" onClick={() => void guard(setTaskDone(uid, t.id, false))} className="p-1">
                    <CheckboxOn width={20} height={20} />
                  </button>
                  <span className="flex-1 truncate line-through">{t.title}</span>
                  <button type="button" aria-label="Eliminar tarea" className="hover:text-danger p-1" onClick={() => void guard(deleteTask(uid, t.id))}>
                    <Trash width={16} height={16} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Card>
  )
}
