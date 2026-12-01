import { Leaderboard } from '../components/Leaderboard'
import { Card, Empty, Spinner } from '../components/ui/Pixel'
import { Calendar, ChartBarBig, Clock, Fire, Star, Trophy } from '../components/ui/icons'
import { useAuth } from '../context/AuthContext'
import { useSettings } from '../context/SettingsContext'
import { useSessions } from '../hooks/useData'
import { useStats } from '../hooks/useStats'
import { formatDateTime, formatMinutes } from '../lib/format'
import type { ReactNode } from 'react'

export function StatsPage() {
  const { user, profile } = useAuth()
  const { settings } = useSettings()
  const { data: sessions, loading } = useSessions(user?.uid, 60)
  const stats = useStats(sessions)
  const max = Math.max(settings.dailyGoalMin, ...stats.last7.map((d) => d.minutes), 1)
  const ROWS = 10

  return (
    <div className="flex flex-col gap-6">
      <div className="stagger grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Tile icon={<Clock width={20} height={20} />} label="Hoy" value={formatMinutes(stats.todayMinutes)} />
        <Tile icon={<Calendar width={20} height={20} />} label="Últimos 7 días" value={formatMinutes(stats.weekMinutes)} />
        <Tile icon={<Fire width={20} height={20} />} label="Racha" value={`${stats.streak} días`} />
        <Tile icon={<Trophy width={20} height={20} />} label="Total histórico" value={formatMinutes(profile?.totalMinutes ?? 0)} />
      </div>

      <Leaderboard />

      <Card title="Últimos 7 días" icon={<ChartBarBig width={16} height={16} />}>
        {loading ? (
          <Spinner />
        ) : (
          <>
            <div className="flex h-56 items-end gap-2 sm:gap-4" role="img" aria-label="Minutos de estudio por día">
              {stats.last7.map((d, idx) => {
                const filled = Math.round((d.minutes / max) * ROWS)
                const goalRow = Math.round((settings.dailyGoalMin / max) * ROWS)
                return (
                  <div key={d.key} className="flex h-full flex-1 flex-col items-center gap-1">
                    <span className="font-pixel text-[0.45rem] sm:text-[0.55rem]">{d.minutes ? formatMinutes(d.minutes) : ''}</span>
                    <div
                      className="animate-grow-up flex w-full flex-1 origin-bottom flex-col-reverse gap-[3px]"
                      style={{ animationDelay: `${120 + idx * 60}ms` }}
                    >
                      {Array.from({ length: ROWS }, (_, i) => (
                        <div
                          key={i}
                          className={`w-full flex-1 ${
                            i < filled ? (d.minutes >= settings.dailyGoalMin ? 'bg-pink-deep' : 'bg-pink') : 'bg-card-2'
                          } ${i === goalRow - 1 ? 'border-t-4 border-dashed border-ink' : ''}`}
                        />
                      ))}
                    </div>
                    <span className="text-lg capitalize">{d.label}</span>
                  </div>
                )
              })}
            </div>
            <p className="text-muted mt-3 flex items-center gap-2 text-lg">
              <Star width={16} height={16} /> La línea punteada es tu meta diaria ({formatMinutes(settings.dailyGoalMin)}).
              Mejor día: {formatMinutes(stats.bestDay)}.
            </p>
          </>
        )}
      </Card>

      <Card title="Sesiones recientes" icon={<Clock width={16} height={16} />}>
        {loading ? (
          <Spinner />
        ) : sessions.length === 0 ? (
          <Empty icon={<Clock width={32} height={32} />}>Aún no hay sesiones. ¡Completa tu primer pomodoro!</Empty>
        ) : (
          <ul className="divide-y-4 divide-dotted divide-ink/20">
            {sessions.slice(0, 40).map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 py-2 text-xl">
                <span className="min-w-0 flex-1 truncate">{s.label || 'Sesión de foco'}</span>
                <span className="text-muted shrink-0 text-lg">{formatDateTime(s.createdAt?.toDate())}</span>
                <span className="font-pixel bg-pink shrink-0 px-2 py-1 text-[0.55rem] text-black">+{s.minutes}m</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}

function Tile({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="pixel-box bg-card px-4 py-3">
      <div className="text-muted flex items-center gap-2 text-lg leading-none">
        {icon}
        {label}
      </div>
      <div className="font-pixel mt-2 text-xs sm:text-sm">{value}</div>
    </div>
  )
}
