import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ActivityRow } from '../components/ActivityPanel'
import { Avatar } from '../components/Avatar'
import { GiftForm } from '../components/GiftForm'
import { Button, Card, Empty, Modal, Spinner } from '../components/ui/Pixel'
import { Check, Close, Gift, Mail, Plus, Trash, User, Users } from '../components/ui/icons'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { useFriends, useNow } from '../hooks/useData'
import { firebaseErrorMessage } from '../lib/format'
import { liveActivity, pairId, type PublicProfile } from '../lib/types'
import { acceptFriendRequest, findByUsername, removeFriendship, sendFriendRequest } from '../services/data'

export function FriendsPage() {
  const { user, publicProfile } = useAuth()
  const toast = useToast()
  const { friends, incoming, outgoing, loading } = useFriends(user?.uid)
  const now = useNow(1000)
  const [query, setQuery] = useState('')
  const [result, setResult] = useState<PublicProfile | null | 'none'>(null)
  const [searching, setSearching] = useState(false)
  const [giftTo, setGiftTo] = useState<string | null>(null)
  const [removing, setRemoving] = useState<{ id: string; name: string } | null>(null)

  const friendProfiles = friends.map((f) => f.other).filter((p): p is PublicProfile => !!p)
  const sortedFriends = [...friends].sort(
    (a, b) => (liveActivity(b.other?.activity, now) ? 1 : 0) - (liveActivity(a.other?.activity, now) ? 1 : 0),
  )

  const run = (p: Promise<unknown>, ok: string) =>
    p.then(() => toast(ok, 'success')).catch((e) => toast(firebaseErrorMessage(e), 'error'))

  async function onSearch(e: FormEvent) {
    e.preventDefault()
    const q = query.trim().toLowerCase().replace(/^@/, '')
    if (!q) return
    setSearching(true)
    try {
      setResult((await findByUsername(q)) ?? 'none')
    } catch (err) {
      toast(firebaseErrorMessage(err), 'error')
    } finally {
      setSearching(false)
    }
  }

  function relation(p: PublicProfile) {
    if (!user) return null
    if (p.id === user.uid) return <span className="text-muted text-lg">Eres tú</span>
    const id = pairId(user.uid, p.id)
    if (friends.some((f) => f.id === id)) return <span className="font-pixel bg-mint px-2 py-1 text-[0.5rem] text-black">Amigos</span>
    if (outgoing.some((f) => f.id === id)) return <span className="text-muted text-lg">Solicitud enviada</span>
    if (incoming.some((f) => f.id === id))
      return (
        <Button size="sm" variant="mint" onClick={() => void run(acceptFriendRequest(id), '¡Ahora son amigos!')}>
          <Check width={14} height={14} /> Aceptar
        </Button>
      )
    return (
      <Button size="sm" onClick={() => void run(sendFriendRequest(user.uid, p.id), 'Solicitud enviada')}>
        <Plus width={14} height={14} /> Agregar
      </Button>
    )
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="stagger flex min-w-0 flex-col gap-6">
        <Card title="Mis amigos" icon={<Users width={16} height={16} />} action={<span className="font-pixel text-[0.5rem]">{friends.length}</span>}>
          {loading ? (
            <Spinner />
          ) : friends.length === 0 ? (
            <Empty icon={<Users width={36} height={36} />}>Aún no tienes amigos. ¡Busca a alguien por su @usuario!</Empty>
          ) : (
            <ul className="stagger divide-y-4 divide-dotted divide-ink/15">
              {sortedFriends.map((f) =>
                f.other ? (
                  <li key={f.id} className="flex flex-col pb-2 sm:flex-row sm:items-center sm:gap-2 sm:pb-0">
                    {/* En móvil: datos arriba y acciones debajo, alineadas con el nombre */}
                    <div className="min-w-0 flex-1">
                      <ActivityRow profile={f.other} now={now} as="div" />
                    </div>
                    <div className="flex items-center gap-2 pl-14 sm:pl-0">
                      <span className="text-muted hidden text-lg xl:inline">@{f.other.username}</span>
                      <Link to={`/chat/${f.otherId}`} className="pixel-btn bg-card-2 text-ink !px-2 !py-2 !text-[0.6rem]">
                        <Mail width={14} height={14} /> Chat
                      </Link>
                      <Button size="sm" variant="butter" onClick={() => setGiftTo(f.otherId)}>
                        <Gift width={14} height={14} /> Regalar
                      </Button>
                      <button
                        type="button"
                        className="text-muted hover:text-danger active:text-danger ml-auto grid size-11 place-items-center transition-colors sm:ml-0"
                      aria-label={`Eliminar a ${f.other.displayName}`}
                        onClick={() => setRemoving({ id: f.id, name: f.other!.displayName })}
                      >
                        <Trash width={18} height={18} />
                      </button>
                    </div>
                  </li>
                ) : (
                  <li key={f.id} className="py-2">
                    <Spinner label="" />
                  </li>
                ),
              )}
            </ul>
          )}
        </Card>
      </div>

      <aside className="stagger flex flex-col gap-6">
        <Card title="Buscar" icon={<User width={16} height={16} />} tone="pink">
          <form onSubmit={onSearch} className="flex items-stretch gap-2">
            <div className="flex flex-1 items-center">
              <span className="font-pixel mr-1 text-xs">@</span>
              <input
                className="pixel-input flex-1"
                placeholder="usuario"
                enterKeyHint="search"
                value={query}
                autoCapitalize="none"
                spellCheck={false}
                onChange={(e) => {
                  setQuery(e.target.value.toLowerCase().replace(/[^a-z0-9_@]/g, ''))
                  setResult(null)
                }}
                aria-label="@usuario a buscar"
              />
            </div>
            <Button type="submit" size="sm" disabled={searching}>
              {searching ? '…' : 'Buscar'}
            </Button>
          </form>
          {result === 'none' && <p className="text-muted mt-3 text-xl">No existe nadie con ese @usuario.</p>}
          {result && result !== 'none' && (
            <div className="pixel-box-flat animate-rise mt-4 flex items-center gap-3 bg-card p-3">
              <Avatar id={result.avatar} bg={result.avatarBg} size={48} />
              <div className="min-w-0 flex-1 leading-tight">
                <div className="truncate text-xl">{result.displayName}</div>
                <div className="text-muted truncate text-lg">@{result.username}</div>
              </div>
              {relation(result)}
            </div>
          )}
          {publicProfile && (
            <p className="text-muted mt-4 text-lg">
              Tu @usuario es <b className="text-ink">@{publicProfile.username}</b>. Compártelo para que te agreguen.
            </p>
          )}
        </Card>

        <Card title="Solicitudes" icon={<Mail width={16} height={16} />} action={incoming.length > 0 && <span className="font-pixel bg-ink px-1 text-[0.5rem] text-card">{incoming.length}</span>}>
          {incoming.length === 0 && outgoing.length === 0 ? (
            <Empty>No hay solicitudes pendientes.</Empty>
          ) : (
            <ul className="flex flex-col gap-3">
              {incoming.map((f) => (
                <li key={f.id} className="animate-item-in flex items-center gap-3">
                  <Avatar id={f.other?.avatar} bg={f.other?.avatarBg} size={40} />
                  <div className="min-w-0 flex-1 leading-tight">
                    <div className="truncate text-xl">{f.other?.displayName ?? '…'}</div>
                    <div className="text-muted text-base">quiere ser tu amigo</div>
                  </div>
                  <Button size="sm" variant="mint" aria-label="Aceptar" onClick={() => void run(acceptFriendRequest(f.id), '¡Ahora son amigos!')}>
                    <Check width={14} height={14} />
                  </Button>
                  <Button size="sm" variant="ghost" aria-label="Rechazar" onClick={() => void run(removeFriendship(f.id), 'Solicitud rechazada')}>
                    <Close width={14} height={14} />
                  </Button>
                </li>
              ))}
              {outgoing.map((f) => (
                <li key={f.id} className="flex items-center gap-3">
                  <Avatar id={f.other?.avatar} bg={f.other?.avatarBg} size={40} mood="idle" />
                  <div className="min-w-0 flex-1 leading-tight">
                    <div className="truncate text-xl">{f.other?.displayName ?? '…'}</div>
                    <div className="text-muted text-base">esperando respuesta</div>
                  </div>
                  <Button size="sm" variant="ghost" onClick={() => void run(removeFriendship(f.id), 'Solicitud cancelada')}>
                    Cancelar
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </aside>

      {giftTo && <GiftForm friends={friendProfiles} initialFriendId={giftTo} onClose={() => setGiftTo(null)} />}

      <Modal
        open={!!removing}
        onClose={() => setRemoving(null)}
        title="Eliminar amigo"
        footer={
          <>
            <Button variant="ghost" onClick={() => setRemoving(null)}>
              Cancelar
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                if (removing) void run(removeFriendship(removing.id), 'Amistad eliminada')
                setRemoving(null)
              }}
            >
              Eliminar
            </Button>
          </>
        }
      >
        <p className="text-xl">
          ¿Eliminar a <b>{removing?.name}</b> de tus amigos? Los regalos que ya se enviaron se mantienen, pero no podrán enviarse
          nuevos.
        </p>
      </Modal>
    </div>
  )
}
