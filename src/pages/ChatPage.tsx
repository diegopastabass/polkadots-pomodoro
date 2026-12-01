import { Fragment, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Avatar } from '../components/Avatar'
import { Button, Card, Empty, Spinner } from '../components/ui/Pixel'
import { ArrowLeft, Close, Fire, Mail, Sparkles, Users } from '../components/ui/icons'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { useChatMetas, useFriends, useMessages, useNow } from '../hooks/useData'
import { dayKey, firebaseErrorMessage, formatClock } from '../lib/format'
import { daysLeft, JOINT_MIN_OVERLAP, JOINT_STREAK_GAP_DAYS, jointStreak } from '../lib/joint'
import { isUnread, liveActivity, pairId, type ChatMessage, type ChatMeta, type PublicProfile } from '../lib/types'
import { deleteMessage, markChatRead, sendMessage } from '../services/data'

function dayLabel(d: Date) {
  const today = new Date()
  const yesterday = new Date()
  yesterday.setDate(today.getDate() - 1)
  if (d.toDateString() === today.toDateString()) return 'Hoy'
  if (d.toDateString() === yesterday.toDateString()) return 'Ayer'
  return d.toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'short' })
}

const time = (d: Date) => d.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' })

export function ChatPage() {
  const { uid: friendId } = useParams()
  const { user } = useAuth()
  const { friends, loading } = useFriends(user?.uid)
  const metas = useChatMetas(friends.map((f) => f.id))
  const me = user?.uid ?? ''

  const list = useMemo(
    () =>
      friends
        .filter((f) => f.other)
        .map((f) => ({ ...f, meta: metas[f.id] }))
        .sort(
          (a, b) =>
            (b.meta?.lastMessageAt?.toMillis() ?? 0) - (a.meta?.lastMessageAt?.toMillis() ?? 0) ||
            a.other!.displayName.localeCompare(b.other!.displayName),
        ),
    [friends, metas],
  )
  const current = list.find((f) => f.otherId === friendId)

  return (
    <div className="grid gap-6 md:grid-cols-[300px_minmax(0,1fr)]">
      {/* Lista de conversaciones (en móvil se oculta al abrir un chat) */}
      <div className={`min-w-0 ${friendId ? 'hidden md:block' : ''}`}>
        <Card title="Chats" icon={<Mail width={16} height={16} />}>
          {loading ? (
            <Spinner />
          ) : list.length === 0 ? (
            <Empty icon={<Users width={32} height={32} />}>
              Agrega amigos para chatear.{' '}
              <Link to="/amigos" className="text-pink-deep underline">
                Buscar amigos
              </Link>
            </Empty>
          ) : (
            <ul className="-mx-2 flex flex-col">
              {list.map((f) => {
                const unread = isUnread(f.meta, me)
                const active = f.otherId === friendId
                return (
                  <li key={f.id}>
                    <Link
                      to={`/chat/${f.otherId}`}
                      className={`flex items-center gap-3 px-2 py-2 ${active ? 'bg-pink-soft' : 'hover:bg-card-2'}`}
                    >
                      <Avatar id={f.other!.avatar} bg={f.other!.avatarBg} size={40} />
                      <div className="min-w-0 flex-1 leading-tight">
                        <div className={`truncate text-xl ${unread ? 'text-pink-deep' : ''}`}>{f.other!.displayName}</div>
                        <div className={`truncate text-base ${unread ? 'text-ink' : 'text-muted'}`}>
                          {f.meta?.lastText ? `${f.meta.lastFrom === me ? 'Tú: ' : ''}${f.meta.lastText}` : 'Sin mensajes aún'}
                        </div>
                      </div>
                      <StreakBadge meta={f.meta} compact />
                      {unread && <span className="block h-3 w-3 shrink-0 bg-pink-deep" aria-label="Mensajes sin leer" />}
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </Card>
      </div>

      <div className={`min-w-0 ${friendId ? '' : 'hidden md:block'}`}>
        {!friendId ? (
          <Card title="Chat">
            <Empty icon={<Mail width={40} height={40} />}>Elige a un amigo para conversar.</Empty>
          </Card>
        ) : loading ? (
          <Card title="Chat">
            <Spinner />
          </Card>
        ) : !current ? (
          <Card title="Chat">
            <Empty>Solo puedes chatear con tus amigos.</Empty>
          </Card>
        ) : (
          <Conversation
            key={current.id}
            me={me}
            friend={current.other!}
            unread={isUnread(current.meta, me)}
            meta={current.meta}
          />
        )}
      </div>
    </div>
  )
}

function Conversation({
  me,
  friend,
  unread,
  meta,
}: {
  me: string
  friend: PublicProfile
  unread: boolean
  meta?: ChatMeta
}) {
  const toast = useToast()
  const navigate = useNavigate()
  const now = useNow(1000)
  const { messages, loading } = useMessages(pairId(me, friend.id))
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const scroller = useRef<HTMLDivElement>(null)
  const live = liveActivity(friend.activity, now)

  // Baja al último mensaje
  useEffect(() => {
    const el = scroller.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages.length])

  // Marca como leído al ver mensajes nuevos
  useEffect(() => {
    if (unread) markChatRead(me, friend.id).catch((e) => console.warn('No se pudo marcar como leído', e))
  }, [unread, me, friend.id])

  async function onSend(e: FormEvent) {
    e.preventDefault()
    if (!text.trim() || sending) return
    setSending(true)
    const msg = text
    setText('')
    try {
      await sendMessage(me, friend.id, msg)
    } catch (err) {
      setText(msg)
      toast(`No se pudo enviar: ${firebaseErrorMessage(err)}`, 'error')
    } finally {
      setSending(false)
    }
  }

  const statusLine =
    live === 'focus'
      ? `Estudiando · ${formatClock((friend.activity?.endAt?.toMillis() ?? now) - now)}`
      : live === 'break'
        ? 'En descanso'
        : friend.status || `@${friend.username}`

  return (
    <section className="pixel-box flex h-[calc(100dvh-14rem)] min-h-[420px] flex-col bg-card md:h-[calc(100dvh-11rem)]">
      <header className="flex items-center gap-3 border-b-4 border-ink bg-pink px-3 py-2 text-black">
        <button type="button" className="p-1 md:hidden" aria-label="Volver a los chats" onClick={() => navigate('/chat')}>
          <ArrowLeft width={20} height={20} />
        </button>
        <Avatar id={friend.avatar} bg={friend.avatarBg} size={40} mood={live === 'focus' ? 'active' : live === 'break' ? 'break' : 'static'} />
        <div className="min-w-0 flex-1 leading-tight">
          <div className="font-pixel truncate text-[0.65rem] uppercase">{friend.displayName}</div>
          <div className="truncate text-lg">{statusLine}</div>
        </div>
        <StreakBadge meta={meta} />
      </header>
      <JointBanner meta={meta} friendName={friend.displayName} />

      <div ref={scroller} className="flex-1 overflow-y-auto px-3 py-4" aria-live="polite">
        {loading ? (
          <Spinner />
        ) : messages.length === 0 ? (
          <Empty icon={<Mail width={36} height={36} />}>¡Saluda a {friend.displayName}! 👋</Empty>
        ) : (
          <MessageList messages={messages} me={me} onDelete={(id) => void deleteMessage(me, friend.id, id).catch((e) => toast(firebaseErrorMessage(e), 'error'))} />
        )}
      </div>

      <form onSubmit={onSend} className="flex items-stretch gap-2 border-t-4 border-ink bg-card-2 p-2">
        <input
          className="pixel-input flex-1"
          placeholder="Escribe un mensaje…"
          value={text}
          maxLength={1000}
          onChange={(e) => setText(e.target.value)}
          aria-label={`Mensaje para ${friend.displayName}`}
          autoComplete="off"
        />
        <Button type="submit" disabled={!text.trim() || sending}>
          Enviar
        </Button>
      </form>
    </section>
  )
}

function MessageList({ messages, me, onDelete }: { messages: ChatMessage[]; me: string; onDelete: (id: string) => void }) {
  let lastDay = ''
  return (
    <ol className="flex flex-col gap-2">
      {messages.map((m, i) => {
        const date = m.createdAt?.toDate() ?? new Date()
        const day = date.toDateString()
        const showDay = day !== lastDay
        lastDay = day
        const mine = m.from === me
        const grouped = !showDay && messages[i - 1]?.from === m.from && messages[i - 1]?.type !== 'joint'
        const dayHeader = showDay && (
          <li className="my-2 text-center">
            <span className="font-pixel bg-ink px-2 py-1 text-[0.5rem] text-card uppercase">{dayLabel(date)}</span>
          </li>
        )
        if (m.type === 'joint') {
          return (
            <Fragment key={m.id}>
              {dayHeader}
              <li className="my-3 flex justify-center">
                <div className="pixel-box animate-pop flex max-w-md items-center gap-3 bg-butter px-4 py-3 text-black">
                  <Sparkles width={28} height={28} className="animate-float shrink-0" aria-hidden />
                  <div>
                    <div className="font-pixel text-[0.55rem] uppercase">Estudio en conjunto</div>
                    <p className="text-xl leading-tight">{m.text}</p>
                  </div>
                </div>
              </li>
            </Fragment>
          )
        }
        return (
          <Fragment key={m.id}>
            {dayHeader}
            <li className={`group flex items-end gap-1 ${mine ? 'justify-end' : 'justify-start'} ${grouped ? '' : 'mt-1'}`}>
              {mine && (
                <button
                  type="button"
                  onClick={() => onDelete(m.id)}
                  className="text-muted hover:text-danger p-1 opacity-0 group-hover:opacity-100 focus:opacity-100"
                  aria-label="Borrar mensaje"
                  title="Borrar mensaje"
                >
                  <Close width={14} height={14} />
                </button>
              )}
              <div
                className={`pixel-box-flat max-w-[80%] px-3 py-1 text-xl leading-tight break-words whitespace-pre-wrap ${
                  mine ? 'bg-pink text-black' : 'bg-card-2 text-ink'
                }`}
              >
                {m.text}
                <span className={`ml-2 align-bottom text-sm ${mine ? 'text-black/60' : 'text-muted'}`}>{time(date)}</span>
              </div>
            </li>
          </Fragment>
        )
      })}
    </ol>
  )
}

/** 🔥 N: racha de estudio en conjunto (no necesariamente diaria) */
function StreakBadge({ meta, compact = false }: { meta?: ChatMeta; compact?: boolean }) {
  const today = dayKey(new Date())
  const { streak, total } = jointStreak(meta?.jointDays, today)
  if (!total) return null
  const title = `Racha de estudio en conjunto: ${streak} · total: ${total}`
  if (compact)
    return (
      <span className={`font-pixel flex shrink-0 items-center gap-0.5 text-[0.5rem] ${streak ? 'text-pink-deep' : 'text-muted'}`} title={title}>
        <Fire width={12} height={12} aria-hidden />
        {streak}
      </span>
    )
  return (
    <span
      className={`font-pixel pixel-box-flat flex shrink-0 items-center gap-1 px-2 py-1 text-[0.6rem] ${streak ? 'bg-butter text-black' : 'bg-card-2 text-muted'}`}
      title={title}
      aria-label={title}
    >
      <Fire width={16} height={16} className={streak ? 'animate-float' : ''} aria-hidden />
      {streak}
    </span>
  )
}

/** Explicación y estado de la racha bajo la cabecera */
function JointBanner({ meta, friendName }: { meta?: ChatMeta; friendName: string }) {
  const today = dayKey(new Date())
  const { streak, total, last } = jointStreak(meta?.jointDays, today)
  let text: string
  if (!total) text = `Estudien a la vez (≥ ${JOINT_MIN_OVERLAP} min de foco simultáneo) para empezar una racha en conjunto.`
  else if (last === today) text = `¡Hoy estudiaron juntos! Racha ${streak} · ${total} en total.`
  else if (streak > 0) {
    const left = daysLeft(last, today)
    text = `Racha ${streak} · estudien juntos ${left === 0 ? 'hoy' : `en los próximos ${left} días`} para mantenerla.`
  } else text = `La racha se apagó (más de ${JOINT_STREAK_GAP_DAYS} días sin estudiar juntos). Llevan ${total} en total: ¡a retomarla con ${friendName}!`
  return <p className="text-muted border-b-4 border-dotted border-ink/20 bg-card-2 px-3 py-1 text-base leading-tight">{text}</p>
}
