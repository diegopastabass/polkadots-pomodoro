import { useMemo } from 'react'
import { dayKey } from '../lib/format'
import type { Session } from '../lib/types'

export function useStats(sessions: Session[]) {
  return useMemo(() => {
    const byDay = new Map<string, number>()
    for (const s of sessions) {
      const d = s.createdAt?.toDate() ?? new Date()
      const k = dayKey(d)
      byDay.set(k, (byDay.get(k) ?? 0) + s.minutes)
    }
    const today = new Date()
    const todayKey = dayKey(today)

    const last7: { key: string; label: string; minutes: number }[] = []
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today)
      d.setDate(d.getDate() - i)
      const k = dayKey(d)
      last7.push({
        key: k,
        label: d.toLocaleDateString('es-CL', { weekday: 'short' }).replace('.', ''),
        minutes: byDay.get(k) ?? 0,
      })
    }

    // Racha: días consecutivos con estudio (si hoy aún no hay, cuenta desde ayer)
    let streak = 0
    const cursor = new Date(today)
    if (!byDay.has(todayKey)) cursor.setDate(cursor.getDate() - 1)
    while (byDay.has(dayKey(cursor))) {
      streak++
      cursor.setDate(cursor.getDate() - 1)
    }

    const weekMinutes = last7.reduce((a, d) => a + d.minutes, 0)
    const todaySessions = sessions.filter((s) => dayKey(s.createdAt?.toDate() ?? new Date()) === todayKey)

    return {
      todayMinutes: byDay.get(todayKey) ?? 0,
      todayPomodoros: todaySessions.length,
      weekMinutes,
      last7,
      streak,
      bestDay: Math.max(0, ...byDay.values()),
    }
  }, [sessions])
}
