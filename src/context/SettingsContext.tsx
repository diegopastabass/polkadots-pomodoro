import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { saveSettings } from '../services/data'
import { DEFAULT_SETTINGS, type Settings } from '../lib/types'
import { useAuth } from './AuthContext'

const SettingsContext = createContext<{ settings: Settings; update: (patch: Partial<Settings>) => void } | null>(null)

const lsKey = (uid: string | undefined) => `pomodoro:settings:${uid ?? 'anon'}`

function readLocal(uid: string | undefined): Partial<Settings> {
  try {
    return JSON.parse(localStorage.getItem(lsKey(uid)) ?? '{}') as Partial<Settings>
  } catch {
    return {}
  }
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const { user, profile } = useAuth()
  const [local, setLocal] = useState<Partial<Settings>>(() => readLocal(user?.uid))
  const saveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  // Los cambios locales tienen prioridad hasta que se guardan en Firestore
  const settings = useMemo<Settings>(
    () => ({ ...DEFAULT_SETTINGS, ...(profile?.settings ?? {}), ...local }),
    [profile?.settings, local],
  )

  const update = useCallback(
    (patch: Partial<Settings>) => {
      setLocal((prev) => {
        const next = { ...prev, ...patch }
        try {
          localStorage.setItem(lsKey(user?.uid), JSON.stringify({ ...settings, ...next }))
        } catch {
          /* sin acceso a localStorage */
        }
        return next
      })
      if (!user) return
      clearTimeout(saveTimer.current)
      const merged = { ...settings, ...patch }
      saveTimer.current = setTimeout(() => {
        saveSettings(user.uid, merged).catch((e) => console.error('No se pudieron guardar los ajustes', e))
      }, 800)
    },
    [user, settings],
  )

  useEffect(() => () => clearTimeout(saveTimer.current), [])

  return <SettingsContext.Provider value={{ settings, update }}>{children}</SettingsContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSettings() {
  const ctx = useContext(SettingsContext)
  if (!ctx) throw new Error('useSettings debe usarse dentro de SettingsProvider')
  return ctx
}
