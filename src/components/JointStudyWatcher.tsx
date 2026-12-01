import { useEffect, useMemo, useRef } from 'react'
import { useAuth } from '../context/AuthContext'
import { useSettings } from '../context/SettingsContext'
import { useToast } from '../context/ToastContext'
import { useMinutesSince, useNow } from '../hooks/useData'
import { dayKey } from '../lib/format'
import { JOINT_MIN_OVERLAP, jointStreak, overlapMinutes } from '../lib/joint'
import { playMelody } from '../lib/sound'
import type { ChatMeta, PublicProfile } from '../lib/types'
import { celebrateJointStudy } from '../services/data'

interface FriendLink {
  id: string // id de la amistad = id del chat
  otherId: string
  other?: PublicProfile
}

/**
 * Vigila las sesiones de hoy tuyas y de tus amigos. Si se solapan ≥ 10 min,
 * publica en el chat la felicitación de estudio en conjunto (una vez por día y pareja).
 */
export function JointStudyWatcher({ friends, metas }: { friends: FriendLink[]; metas: Record<string, ChatMeta> }) {
  const { user, publicProfile } = useAuth()
  const { settings } = useSettings()
  const toast = useToast()
  const now = useNow(60_000)
  const today = dayKey(new Date(now))
  const since = useMemo(() => new Date(`${today}T00:00:00`), [today])
  const me = user?.uid ?? ''
  const ids = useMemo(() => (me ? [me, ...friends.map((f) => f.otherId)] : []), [me, friends])
  const { sessions } = useMinutesSince(ids, since)
  const attempted = useRef(new Set<string>())

  useEffect(() => {
    if (!me || !publicProfile) return
    const mine = sessions[me] ?? []
    if (!mine.length) return
    for (const f of friends) {
      if (!f.other) continue
      const key = `${f.id}:${today}`
      if (attempted.current.has(key) || metas[f.id]?.jointDays?.includes(today)) continue
      const overlap = overlapMinutes(mine, sessions[f.otherId] ?? [])
      if (overlap < JOINT_MIN_OVERLAP) continue
      attempted.current.add(key)
      const { streak, total } = jointStreak([...(metas[f.id]?.jointDays ?? []), today], today)
      const text =
        `🎉 ¡${publicProfile.displayName} y ${f.other.displayName} estudiaron juntos hoy ` +
        `(${overlap} min a la vez)! Estudio en conjunto #${total}` +
        (streak > 1 ? ` · racha de ${streak} 🔥` : '')
      const friendName = f.other.displayName
      celebrateJointStudy(me, f.otherId, today, text)
        .then(() => {
          if (settings.sound) playMelody('reward', settings.volume)
          toast(`🎉 ¡Estudiaste en conjunto con ${friendName}!`, 'success')
        })
        // Si tu amigo ya lo celebró, el mensaje existe y las reglas rechazan el duplicado
        .catch((e) => console.info('Estudio en conjunto ya celebrado o sin permiso', e?.code))
    }
  }, [me, publicProfile, friends, metas, sessions, today, settings.sound, settings.volume, toast])

  return null
}
