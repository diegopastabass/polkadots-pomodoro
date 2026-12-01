// Estudio en conjunto: dos amigos cuyas sesiones de foco se solapan el mismo día.

/** Minutos de solapamiento mínimos para contar como estudio en conjunto */
export const JOINT_MIN_OVERLAP = 10
/** La racha sigue viva si el siguiente estudio en conjunto llega dentro de estos días */
export const JOINT_STREAK_GAP_DAYS = 7

export interface SessionLike {
  createdAt: number // fin de la sesión (ms)
  minutes: number
}

type Interval = [number, number]

function intervals(sessions: SessionLike[]): Interval[] {
  return sessions.map((s) => [s.createdAt - s.minutes * 60_000, s.createdAt])
}

/** Minutos totales en que ambos estuvieron en foco a la vez */
export function overlapMinutes(a: SessionLike[], b: SessionLike[]): number {
  let total = 0
  for (const [as, ae] of intervals(a))
    for (const [bs, be] of intervals(b)) total += Math.max(0, Math.min(ae, be) - Math.max(as, bs))
  return Math.floor(total / 60_000)
}

const DAY = 86_400_000
const parse = (d: string) => new Date(`${d}T12:00:00`).getTime()

/**
 * Racha de estudio en conjunto (no necesariamente diaria):
 * cuenta los días seguidos con separación ≤ 7 días, y se apaga si el último fue hace más de 7.
 */
export function jointStreak(days: string[] | undefined, today: string) {
  const sorted = [...new Set(days ?? [])].sort()
  const total = sorted.length
  if (!total) return { streak: 0, total, alive: false, last: null as string | null }
  let streak = 1
  for (let i = sorted.length - 1; i > 0; i--) {
    if ((parse(sorted[i]) - parse(sorted[i - 1])) / DAY <= JOINT_STREAK_GAP_DAYS) streak++
    else break
  }
  const last = sorted[sorted.length - 1]
  const alive = (parse(today) - parse(last)) / DAY <= JOINT_STREAK_GAP_DAYS
  return { streak: alive ? streak : 0, total, alive, last }
}

/** Días que quedan para mantener viva la racha */
export function daysLeft(last: string | null, today: string) {
  if (!last) return 0
  return Math.max(0, JOINT_STREAK_GAP_DAYS - Math.round((parse(today) - parse(last)) / DAY))
}
