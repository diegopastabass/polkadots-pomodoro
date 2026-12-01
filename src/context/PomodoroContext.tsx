import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { formatClock, firebaseErrorMessage } from '../lib/format'
import { sendNotification } from '../lib/notify'
import { playMelody, playTick, unlockAudio } from '../lib/sound'
import type { Mode, Settings } from '../lib/types'
import { publishActivity, recordSession } from '../services/data'
import { useAuth } from './AuthContext'
import { useSettings } from './SettingsContext'
import { useToast } from './ToastContext'

export type TimerStatus = 'idle' | 'running' | 'paused'

interface TimerState {
  mode: Mode
  status: TimerStatus
  /** Marca de tiempo (ms) en que termina la fase si está corriendo */
  endAt: number | null
  /** Tiempo restante cuando está detenido o en pausa */
  remainingMs: number
  durationMs: number
  /** Pomodoros de foco completados en el set actual */
  cycle: number
  /** Tiempo corrido acumulado en la fase actual (sin el segmento en curso) */
  runMs: number
  segStart: number | null
  activeTaskId: string | null
  activeTaskTitle: string | null
}

export const MODE_LABEL: Record<Mode, string> = {
  focus: 'Foco',
  short: 'Descanso',
  long: 'Descanso largo',
}

function durationFor(mode: Mode, s: Settings) {
  const min = mode === 'focus' ? s.focusMin : mode === 'short' ? s.shortMin : s.longMin
  return Math.max(1, min) * 60_000
}

function phase(prev: TimerState, mode: Mode, s: Settings, autoStart: boolean, cycle = prev.cycle): TimerState {
  const durationMs = durationFor(mode, s)
  const now = Date.now()
  return {
    ...prev,
    mode,
    cycle,
    durationMs,
    remainingMs: durationMs,
    runMs: 0,
    status: autoStart ? 'running' : 'idle',
    endAt: autoStart ? now + durationMs : null,
    segStart: autoStart ? now : null,
  }
}

function initialState(key: string, s: Settings): TimerState {
  try {
    const raw = localStorage.getItem(key)
    if (raw) return JSON.parse(raw) as TimerState
  } catch {
    /* estado corrupto o sin acceso */
  }
  const durationMs = durationFor('focus', s)
  return {
    mode: 'focus',
    status: 'idle',
    endAt: null,
    remainingMs: durationMs,
    durationMs,
    cycle: 0,
    runMs: 0,
    segStart: null,
    activeTaskId: null,
    activeTaskTitle: null,
  }
}

interface PomodoroApi {
  mode: Mode
  status: TimerStatus
  remainingMs: number
  durationMs: number
  progress: number
  cycle: number
  activeTaskId: string | null
  activeTaskTitle: string | null
  /** Minutos de foco corridos en la fase actual (para avisar antes de perderlos) */
  focusElapsedMin: number
  /** Pomodoros de foco completados por tiempo en esta sesión (para celebrar) */
  completions: number
  start: () => void
  pause: () => void
  toggle: () => void
  reset: () => void
  skip: () => void
  switchMode: (mode: Mode) => void
  setActiveTask: (id: string | null, title: string | null) => void
}

const PomodoroContext = createContext<PomodoroApi | null>(null)

export function PomodoroProvider({ children }: { children: ReactNode }) {
  const { user, publicProfile } = useAuth()
  const hasPublicProfile = !!publicProfile
  const { settings } = useSettings()
  const toast = useToast()
  const uid = user?.uid ?? 'anon'
  const storageKey = `pomodoro:timer:${uid}`
  const finKey = `pomodoro:fin:${uid}`

  const [state, setState] = useState<TimerState>(() => initialState(storageKey, settings))
  const [now, setNow] = useState(() => Date.now())
  const [completions, setCompletions] = useState(0)
  const stateRef = useRef(state)
  const settingsRef = useRef(settings)
  const finishingRef = useRef<number | null>(null)
  const lastTickSec = useRef<number | null>(null)

  useEffect(() => {
    stateRef.current = state
    try {
      localStorage.setItem(storageKey, JSON.stringify(state))
    } catch {
      /* sin acceso a localStorage */
    }
  }, [state, storageKey])

  useEffect(() => {
    settingsRef.current = settings
  }, [settings])

  // Sincroniza el temporizador entre pestañas
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === storageKey && e.newValue) {
        try {
          setState(JSON.parse(e.newValue) as TimerState)
        } catch {
          /* ignorar */
        }
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [storageKey])

  // Si cambian las duraciones con el timer detenido, aplica la nueva duración
  useEffect(() => {
    setState((s) => {
      if (s.status !== 'idle') return s
      const d = durationFor(s.mode, settings)
      return d === s.durationMs ? s : { ...s, durationMs: d, remainingMs: d }
    })
  }, [settings])

  const finish = useCallback(
    (natural: boolean) => {
      const s = stateRef.current
      const cfg = settingsRef.current
      const marker = s.endAt ?? s.segStart ?? Date.now()
      if (finishingRef.current === marker) return
      finishingRef.current = marker

      const t = Date.now()
      let nextMode: Mode
      let cycle = s.cycle
      let autoStart: boolean

      if (s.mode === 'focus') {
        const elapsed = natural ? s.durationMs : s.runMs + (s.segStart ? t - s.segStart : 0)
        const minutes = natural ? Math.round(s.durationMs / 60_000) : Math.floor(elapsed / 60_000)

        // Evita que dos pestañas registren la misma sesión
        let alreadyRecorded = false
        try {
          alreadyRecorded = localStorage.getItem(finKey) === String(marker)
          localStorage.setItem(finKey, String(marker))
        } catch {
          /* sin acceso a localStorage */
        }

        if (minutes >= 1 && user && !alreadyRecorded) {
          recordSession(user.uid, minutes, {
            label: s.activeTaskTitle ?? undefined,
            taskId: s.activeTaskId ?? undefined,
          })
            .then((m) => toast(`+${m} min de estudio guardados`, 'success'))
            .catch((err) => toast(`No se pudo guardar la sesión: ${firebaseErrorMessage(err)}`, 'error'))
        }
        cycle = s.cycle + 1
        nextMode = cycle % Math.max(1, cfg.longEvery) === 0 ? 'long' : 'short'
        autoStart = cfg.autoStartBreaks
      } else {
        nextMode = 'focus'
        if (s.mode === 'long') cycle = 0
        autoStart = cfg.autoStartFocus
      }

      if (natural) {
        if (s.mode === 'focus') setCompletions((c) => c + 1)
        if (cfg.sound) playMelody(s.mode === 'focus' ? 'focusEnd' : 'breakEnd', cfg.volume)
        const title = s.mode === 'focus' ? '¡Pomodoro completado!' : '¡Se acabó el descanso!'
        const body =
          s.mode === 'focus'
            ? `Toca ${nextMode === 'long' ? 'un descanso largo' : 'un descanso'} de ${nextMode === 'long' ? cfg.longMin : cfg.shortMin} min.`
            : `Hora de volver a enfocarte (${cfg.focusMin} min).`
        const visible = document.visibilityState === 'visible' && document.hasFocus()
        if (cfg.notifications && !visible) sendNotification(title, body)
        else toast(title)
      }

      setState((prev) => phase(prev, nextMode, cfg, autoStart, cycle))
    },
    [user, toast, finKey],
  )

  // Publica el estado para el panel de actividad de los amigos
  useEffect(() => {
    if (!user || !hasPublicProfile) return
    const activity =
      state.status === 'running' ? (state.mode === 'focus' ? 'focus' : 'break') : state.status === 'paused' ? 'paused' : 'idle'
    publishActivity(user.uid, activity, state.status === 'running' ? state.endAt : null, state.mode === 'focus' ? state.activeTaskTitle : null).catch(
      (e) => console.warn('No se pudo publicar la actividad', e),
    )
  }, [user, hasPublicProfile, state.status, state.mode, state.endAt, state.activeTaskTitle])

  // Reloj de pantalla mientras corre
  useEffect(() => {
    if (state.status !== 'running' || !state.endAt) return
    const id = setInterval(() => setNow(Date.now()), 250)
    // Disparo puntual al final: los navegadores no lo frenan tanto como un intervalo en segundo plano
    const end = setTimeout(() => setNow(Date.now()), Math.max(0, state.endAt - Date.now() + 20))
    return () => {
      clearInterval(id)
      clearTimeout(end)
    }
  }, [state.status, state.endAt])

  // Detecta el fin de la fase y el tic-tac
  useEffect(() => {
    if (state.status !== 'running' || !state.endAt) return
    if (now >= state.endAt) {
      finish(true)
      return
    }
    if (settings.tick && settings.sound) {
      const sec = Math.ceil((state.endAt - now) / 1000)
      if (lastTickSec.current !== sec) {
        lastTickSec.current = sec
        playTick(settings.volume)
      }
    }
  }, [now, state.status, state.endAt, finish, settings.tick, settings.sound, settings.volume])

  const start = useCallback(() => {
    unlockAudio()
    setState((s) => {
      if (s.status === 'running') return s
      const t = Date.now()
      return { ...s, status: 'running', endAt: t + s.remainingMs, segStart: t }
    })
    setNow(Date.now())
  }, [])

  const pause = useCallback(() => {
    setState((s) => {
      if (s.status !== 'running' || !s.endAt) return s
      const t = Date.now()
      return {
        ...s,
        status: 'paused',
        remainingMs: Math.max(0, s.endAt - t),
        runMs: s.runMs + (s.segStart ? t - s.segStart : 0),
        endAt: null,
        segStart: null,
      }
    })
  }, [])

  const toggle = useCallback(() => {
    if (stateRef.current.status === 'running') pause()
    else start()
  }, [pause, start])

  const reset = useCallback(() => {
    setState((s) => phase(s, s.mode, settingsRef.current, false))
  }, [])

  const skip = useCallback(() => {
    unlockAudio()
    finish(false)
  }, [finish])

  const switchMode = useCallback((mode: Mode) => {
    setState((s) => phase(s, mode, settingsRef.current, false))
  }, [])

  const setActiveTask = useCallback((id: string | null, title: string | null) => {
    setState((s) => ({ ...s, activeTaskId: id, activeTaskTitle: title }))
  }, [])

  const remainingMs = state.status === 'running' && state.endAt ? Math.max(0, state.endAt - now) : state.remainingMs
  const runMs = state.runMs + (state.status === 'running' && state.segStart ? now - state.segStart : 0)

  // Título de la pestaña
  useEffect(() => {
    document.title =
      state.status === 'idle' ? 'Polkadots Pomodoro' : `${formatClock(remainingMs)} · ${MODE_LABEL[state.mode]}`
  }, [remainingMs, state.status, state.mode])

  useEffect(() => () => void (document.title = 'Polkadots Pomodoro'), [])

  const api = useMemo<PomodoroApi>(
    () => ({
      mode: state.mode,
      status: state.status,
      remainingMs,
      durationMs: state.durationMs,
      progress: state.durationMs > 0 ? 1 - remainingMs / state.durationMs : 0,
      cycle: state.cycle,
      activeTaskId: state.activeTaskId,
      activeTaskTitle: state.activeTaskTitle,
      focusElapsedMin: state.mode === 'focus' ? Math.floor(runMs / 60_000) : 0,
      completions,
      start,
      pause,
      toggle,
      reset,
      skip,
      switchMode,
      setActiveTask,
    }),
    [state, remainingMs, runMs, completions, start, pause, toggle, reset, skip, switchMode, setActiveTask],
  )

  return <PomodoroContext.Provider value={api}>{children}</PomodoroContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function usePomodoro() {
  const ctx = useContext(PomodoroContext)
  if (!ctx) throw new Error('usePomodoro debe usarse dentro de PomodoroProvider')
  return ctx
}
