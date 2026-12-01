import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { useFriends, useNow } from '../hooks/useData'
import { firebaseErrorMessage, formatClock } from '../lib/format'
import { liveActivity, type PublicProfile } from '../lib/types'
import { Avatar } from './Avatar'
import { Card, Empty } from './ui/Pixel'
import { Human, Pencil, Users } from './ui/icons'
import { setStatus } from '../services/data'

function timeAgo(ms: number) {
  const min = Math.floor(ms / 60_000)
  if (min < 1) return 'recién'
  if (min < 60) return `hace ${min} min`
  const h = Math.floor(min / 60)
  if (h < 24) return `hace ${h} h`
  const d = Math.floor(h / 24)
  return `hace ${d} d`
}

export function ActivityRow({
  profile,
  now,
  you = false,
  as: Tag = 'li',
}: {
  profile: PublicProfile
  now: number
  you?: boolean
  as?: 'li' | 'div'
}) {
  const live = liveActivity(profile.activity, now)
  const a = profile.activity
  const remaining = a?.endAt ? a.endAt.toMillis() - now : 0
  const paused = !live && a?.state === 'paused'

  let status: React.ReactNode
  if (live === 'focus') {
    status = (
      <>
        <span className="font-pixel bg-pink px-1 text-[0.5rem] text-black">Estudiando</span>{' '}
        <span className="font-pixel text-[0.5rem]">{formatClock(remaining)}</span>
        {a?.task && <span className="text-muted block truncate text-base">{a.task}</span>}
      </>
    )
  } else if (live === 'break') {
    status = (
      <>
        <span className="font-pixel bg-mint px-1 text-[0.5rem] text-black">Descanso</span>{' '}
        <span className="font-pixel text-[0.5rem]">{formatClock(remaining)}</span>
      </>
    )
  } else if (paused) {
    status = <span className="text-muted text-base">En pausa</span>
  } else {
    status = (
      <span className="text-muted text-base">
        Zzz{a?.updatedAt ? ` · activo ${timeAgo(now - a.updatedAt.toMillis())}` : ''}
      </span>
    )
  }

  return (
    <Tag className={`flex items-center gap-3 py-2 ${live ? '' : 'opacity-80'}`}>
      <Avatar id={profile.avatar} bg={profile.avatarBg} size={44} mood={live === 'focus' ? 'active' : live === 'break' ? 'break' : 'idle'} />
      <div className="min-w-0 flex-1 leading-tight">
        <div className={`truncate text-xl ${live ? '' : 'text-muted'}`}>
          {profile.displayName}
          {you && <span className="text-muted text-base"> (tú)</span>}
        </div>
        <div className="truncate">{status}</div>
        {you ? <StatusEditor uid={profile.id} value={profile.status ?? ''} /> : profile.status && <StatusBubble text={profile.status} muted={!live} />}
      </div>
    </Tag>
  )
}

/** Globo de texto pixel con el estado */
export function StatusBubble({ text, muted = false }: { text: string; muted?: boolean }) {
  return (
    <div className="relative mt-2 ml-1 inline-block max-w-full">
      <span className="absolute -top-[6px] left-3 block h-[6px] w-[6px] bg-ink" aria-hidden />
      <span
        className={`pixel-box-flat block max-w-full px-2 py-[2px] text-lg leading-tight break-words whitespace-normal ${
          muted ? 'text-muted bg-card-2' : 'bg-butter text-black'
        }`}
        title={text}
      >
        “{text}”
      </span>
    </div>
  )
}

function StatusEditor({ uid, value }: { uid: string; value: string }) {
  const toast = useToast()
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value)

  function save(e: FormEvent) {
    e.preventDefault()
    setEditing(false)
    if (draft.trim() === value) return
    setStatus(uid, draft).catch((err) => toast(firebaseErrorMessage(err), 'error'))
  }

  if (editing) {
    return (
      <form onSubmit={save} className="mt-2 flex items-center gap-1">
        <input
          autoFocus
          className="pixel-input !py-1 text-lg"
          value={draft}
          maxLength={80}
          placeholder="¿Qué estás haciendo?"
          onChange={(e) => setDraft(e.target.value)}
          onBlur={save}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setDraft(value)
              setEditing(false)
            }
          }}
          aria-label="Tu estado"
        />
      </form>
    )
  }
  return (
    <button
      type="button"
      onClick={() => {
        setDraft(value)
        setEditing(true)
      }}
      className="group flex max-w-full items-center gap-1 text-left"
      title="Cambiar tu estado"
    >
      {value ? <StatusBubble text={value} /> : <span className="text-muted mt-1 text-base underline">+ Escribe un estado</span>}
      <Pencil width={14} height={14} className="text-muted mt-2 shrink-0 opacity-60 group-hover:opacity-100" aria-hidden />
    </button>
  )
}

/** Panel con el estado de tus amigos: activos en color y animados, inactivos en gris con zzz */
export function ActivityPanel({ limit }: { limit?: number }) {
  const { user, publicProfile } = useAuth()
  const { friends } = useFriends(user?.uid)
  const now = useNow(1000)

  const people = friends
    .map((f) => f.other)
    .filter((p): p is PublicProfile => !!p)
    .sort((a, b) => {
      const la = liveActivity(a.activity, now) ? 1 : 0
      const lb = liveActivity(b.activity, now) ? 1 : 0
      if (la !== lb) return lb - la
      return (b.activity?.updatedAt?.toMillis() ?? 0) - (a.activity?.updatedAt?.toMillis() ?? 0)
    })
  const activeCount = people.filter((p) => liveActivity(p.activity, now)).length
  const shown = limit ? people.slice(0, limit) : people

  return (
    <Card
      title="Actividad"
      icon={<Human width={16} height={16} />}
      action={<span className="font-pixel text-[0.5rem]">{activeCount} activos</span>}
    >
      <ul className="divide-y-4 divide-dotted divide-ink/15">
        {publicProfile && <ActivityRow profile={publicProfile} now={now} you />}
        {shown.map((p) => (
          <ActivityRow key={p.id} profile={p} now={now} />
        ))}
      </ul>
      {people.length === 0 ? (
        <Empty icon={<Users width={28} height={28} />}>
          Agrega amigos para ver cuándo están estudiando.{' '}
          <Link to="/amigos" className="text-pink-deep underline">
            Buscar amigos
          </Link>
        </Empty>
      ) : (
        limit &&
        people.length > limit && (
          <Link to="/amigos" className="font-pixel mt-2 block text-center text-[0.5rem] underline">
            Ver los {people.length} amigos
          </Link>
        )
      )}
    </Card>
  )
}
