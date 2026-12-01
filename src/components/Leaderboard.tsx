import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useFriends, useMinutesSince } from '../hooks/useData'
import { formatMinutes } from '../lib/format'
import type { PublicProfile } from '../lib/types'
import { Avatar } from './Avatar'
import { Card, Spinner } from './ui/Pixel'
import { Trophy } from './ui/icons'

type Period = 'today' | 'week' | 'month'

const PERIODS: { id: Period; label: string }[] = [
  { id: 'today', label: 'Hoy' },
  { id: 'week', label: 'Semana' },
  { id: 'month', label: 'Mes' },
]

function periodStarts() {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const week = new Date(today)
  week.setDate(week.getDate() - ((week.getDay() + 6) % 7)) // lunes
  const month = new Date(today.getFullYear(), today.getMonth(), 1)
  return { today, week, month, earliest: week < month ? week : month }
}

interface Entry {
  profile: PublicProfile
  minutes: number
  rank: number
  you: boolean
}

/** Ranking de minutos estudiados entre amigos. El primer lugar lleva el distintivo ☝️🤓. */
export function Leaderboard() {
  const { user, publicProfile } = useAuth()
  const { friends } = useFriends(user?.uid)
  const [period, setPeriod] = useState<Period>('week')
  // Se recalcula al montar; suficiente para una sesión de uso normal
  const [starts] = useState(periodStarts)

  const people = useMemo(() => {
    const list = friends.map((f) => f.other).filter((p): p is PublicProfile => !!p)
    return publicProfile ? [publicProfile, ...list] : list
  }, [friends, publicProfile])
  const ids = useMemo(() => people.map((p) => p.id), [people])
  const { sessions, loading } = useMinutesSince(ids, starts.earliest)

  const entries = useMemo<Entry[]>(() => {
    const from = starts[period].getTime()
    const rows = people.map((p) => ({
      profile: p,
      minutes: (sessions[p.id] ?? []).filter((s) => s.createdAt >= from).reduce((a, s) => a + s.minutes, 0),
      you: p.id === user?.uid,
    }))
    rows.sort((a, b) => b.minutes - a.minutes || a.profile.displayName.localeCompare(b.profile.displayName))
    let rank = 0
    let prev = -1
    return rows.map((r, i) => {
      if (r.minutes !== prev) rank = i + 1
      prev = r.minutes
      return { ...r, rank }
    })
  }, [people, sessions, period, starts, user?.uid])

  const leader = entries[0]?.minutes ?? 0
  const podium = [entries[1], entries[0], entries[2]] // 2º · 1º · 3º
  const rest = entries.slice(3)

  return (
    <Card
      title="Ranking entre amigos"
      icon={<Trophy width={16} height={16} />}
      action={
        <div className="flex gap-1">
          {PERIODS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPeriod(p.id)}
              aria-pressed={period === p.id}
              className={`font-pixel min-h-9 px-2 py-2 text-[0.5rem] uppercase transition-colors duration-200 ${period === p.id ? 'bg-ink text-card' : 'hover:bg-black/10 active:bg-black/15'}`}
            >
              {p.label}
            </button>
          ))}
        </div>
      }
    >
      {loading && entries.every((e) => e.minutes === 0) ? (
        <Spinner />
      ) : (
        <>
          {/* Podio */}
          <div key={period} className="flex items-end justify-center gap-2 sm:gap-6" aria-label="Podio">
            {podium.map((e, i) => {
              const place = i === 1 ? 1 : i === 0 ? 2 : 3
              if (!e) return <div key={place} className="w-24 sm:w-32" />
              const first = e.rank === 1 && e.minutes > 0
              const height = place === 1 ? 'h-24' : place === 2 ? 'h-16' : 'h-10'
              return (
                <div
                  key={e.profile.id}
                  className={`animate-rise flex w-24 flex-col items-center sm:w-32 ${first ? 'pt-6' : ''}`}
                  style={{ animationDelay: `${place === 1 ? 280 : place === 2 ? 140 : 0}ms` }}
                >
                  <Avatar
                    id={e.profile.avatar} bg={e.profile.avatarBg}
                    size={place === 1 ? 72 : 56}
                    nerd={first}
                    mood={first ? 'active' : e.minutes > 0 ? 'static' : 'idle'}
                    label={`${e.profile.displayName}${first ? ' ☝️🤓 primer lugar' : ''}`}
                  />
                  <div className="mt-2 w-full truncate text-center text-lg leading-none">
                    {e.profile.displayName}
                    {e.you && <span className="text-muted"> (tú)</span>}
                  </div>
                  <div className="font-pixel text-pink-deep mt-1 text-[0.55rem]">{formatMinutes(e.minutes)}</div>
                  <div
                    style={{ animationDelay: `${place === 1 ? 360 : place === 2 ? 220 : 80}ms` }}
                    className={`pixel-box-flat animate-grow-up mt-2 grid w-full origin-bottom place-items-center ${height} ${
                      place === 1 ? 'bg-butter' : place === 2 ? 'bg-pink-soft' : 'bg-lilac'
                    } text-black`}
                  >
                    <span className="font-pixel text-sm">{e.rank}</span>
                  </div>
                </div>
              )
            })}
          </div>

          {rest.length > 0 && (
            <ol key={period} className="stagger mt-6 divide-y-4 divide-dotted divide-ink/15">
              {rest.map((e) => (
                <li key={e.profile.id} className="flex items-center gap-3 py-2">
                  <span className="font-pixel w-8 text-center text-[0.65rem]">{e.rank}</span>
                  <Avatar id={e.profile.avatar} bg={e.profile.avatarBg} size={36} mood={e.minutes > 0 ? 'static' : 'idle'} />
                  <span className="min-w-0 flex-1 truncate text-xl">
                    {e.profile.displayName}
                    {e.you && <span className="text-muted"> (tú)</span>}
                  </span>
                  <div className="hidden w-32 sm:block">
                    <div className="h-3 bg-card-2">
                      <div
                        className="h-3 bg-pink transition-[width] duration-700 ease-[var(--ease-out-soft)]"
                        style={{ width: `${leader ? (e.minutes / leader) * 100 : 0}%` }}
                      />
                    </div>
                  </div>
                  <span className="font-pixel w-16 text-right text-[0.55rem]">{formatMinutes(e.minutes)}</span>
                </li>
              ))}
            </ol>
          )}

          {(friends.length === 0 || leader === 0) && (
            <p className="text-muted mt-4 text-center text-lg">
              {friends.length === 0 ? (
                <>
                  Aún no tienes amigos para competir.{' '}
                  <Link to="/amigos" className="text-pink-deep underline">
                    Busca a alguien
                  </Link>
                </>
              ) : (
                'Nadie ha estudiado en este periodo.'
              )}
            </p>
          )}
        </>
      )}
    </Card>
  )
}
