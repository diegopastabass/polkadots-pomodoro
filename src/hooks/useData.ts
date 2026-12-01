import { collection, doc, limit, onSnapshot, orderBy, query, Timestamp, where } from 'firebase/firestore'
import { useEffect, useMemo, useState } from 'react'
import { db } from '../lib/firebase'
import type { ChatMessage, ChatMeta, Friendship, PublicProfile, Session, Task, UserProfile, Voucher } from '../lib/types'
import { useCollection } from './useCollection'

export function useMyVouchers(uid: string | undefined) {
  return useCollection<Voucher>(
    uid ? query(collection(db, 'vouchers'), where('userId', '==', uid)) : null,
    `vouchers:${uid}`,
  )
}

export function useAllVouchers(enabled: boolean) {
  return useCollection<Voucher>(enabled ? query(collection(db, 'vouchers'), orderBy('createdAt', 'desc')) : null, `all-vouchers:${enabled}`)
}

export function useAllUsers(enabled: boolean) {
  return useCollection<UserProfile>(enabled ? collection(db, 'users') : null, `users:${enabled}`)
}

export function useTasks(uid: string | undefined) {
  return useCollection<Task>(
    uid ? query(collection(db, 'users', uid, 'tasks'), orderBy('createdAt', 'asc')) : null,
    `tasks:${uid}`,
  )
}

/** Sesiones de los últimos `days` días */
export function useSessions(uid: string | undefined, days = 60) {
  const since = new Date()
  since.setHours(0, 0, 0, 0)
  since.setDate(since.getDate() - (days - 1))
  return useCollection<Session>(
    uid
      ? query(
          collection(db, 'users', uid, 'sessions'),
          where('createdAt', '>=', Timestamp.fromDate(since)),
          orderBy('createdAt', 'desc'),
        )
      : null,
    `sessions:${uid}:${days}:${since.getTime()}`,
  )
}

export function useSentGifts(uid: string | undefined) {
  return useCollection<Voucher>(
    uid ? query(collection(db, 'vouchers'), where('fromId', '==', uid)) : null,
    `sent:${uid}`,
  )
}

export function useFriendships(uid: string | undefined) {
  return useCollection<Friendship>(
    uid ? query(collection(db, 'friendships'), where('users', 'array-contains', uid)) : null,
    `friendships:${uid}`,
  )
}

/** Perfiles públicos en tiempo real (para nombres, avatares y actividad) */
export function useProfiles(uids: string[]) {
  const key = useMemo(() => [...new Set(uids)].sort().join(','), [uids])
  const [profiles, setProfiles] = useState<Record<string, PublicProfile>>({})

  useEffect(() => {
    if (!key) return
    const unsubs = key.split(',').map((uid) =>
      onSnapshot(
        doc(db, 'profiles', uid),
        (snap) => {
          if (snap.exists()) setProfiles((p) => ({ ...p, [uid]: { id: uid, ...snap.data() } as PublicProfile }))
        },
        (err) => console.warn('perfil', uid, err.code),
      ),
    )
    return () => unsubs.forEach((u) => u())
  }, [key])

  return profiles
}

/** Amigos aceptados y solicitudes, con sus perfiles */
export function useFriends(uid: string | undefined) {
  const { data: friendships, loading } = useFriendships(uid)
  const otherIds = useMemo(
    () => friendships.map((f) => (f.users[0] === uid ? f.users[1] : f.users[0])),
    [friendships, uid],
  )
  const profiles = useProfiles(otherIds)
  return useMemo(() => {
    const withOther = friendships.map((f) => {
      const otherId = f.users[0] === uid ? f.users[1] : f.users[0]
      return { ...f, otherId, other: profiles[otherId] as PublicProfile | undefined }
    })
    return {
      loading,
      friends: withOther.filter((f) => f.status === 'accepted'),
      incoming: withOther.filter((f) => f.status === 'pending' && f.recipient === uid),
      outgoing: withOther.filter((f) => f.status === 'pending' && f.requester === uid),
    }
  }, [friendships, profiles, uid, loading])
}

/** Fecha actual que se actualiza cada `ms` */
export function useNow(ms = 1000) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms)
    return () => clearInterval(id)
  }, [ms])
  return now
}

/** Minutos de estudio por usuario desde `since` (sesiones en tiempo real) */
export function useMinutesSince(uids: string[], since: Date) {
  const key = useMemo(() => [...new Set(uids)].sort().join(','), [uids])
  const sinceMs = since.getTime()
  const [byUser, setByUser] = useState<Record<string, { createdAt: number; minutes: number }[]>>({})
  const [loaded, setLoaded] = useState<Record<string, boolean>>({})

  useEffect(() => {
    if (!key) return
    const unsubs = key.split(',').map((uid) =>
      onSnapshot(
        query(collection(db, 'users', uid, 'sessions'), where('createdAt', '>=', Timestamp.fromMillis(sinceMs))),
        (snap) => {
          setByUser((m) => ({
            ...m,
            [uid]: snap.docs.map((d) => ({
              createdAt: (d.data().createdAt as Timestamp | null)?.toMillis() ?? Date.now(),
              minutes: d.data().minutes as number,
            })),
          }))
          setLoaded((l) => ({ ...l, [uid]: true }))
        },
        (err) => {
          console.warn('sesiones', uid, err.code)
          setLoaded((l) => ({ ...l, [uid]: true }))
        },
      ),
    )
    return () => unsubs.forEach((u) => u())
  }, [key, sinceMs])

  const ids = key ? key.split(',') : []
  return { sessions: byUser, loading: ids.some((id) => !loaded[id]) }
}

/** Resúmenes de chat (último mensaje / leído) para una lista de ids de amistad */
export function useChatMetas(chatIds: string[]) {
  const key = useMemo(() => [...new Set(chatIds)].sort().join(','), [chatIds])
  const [metas, setMetas] = useState<Record<string, ChatMeta>>({})
  useEffect(() => {
    if (!key) return
    const unsubs = key.split(',').map((cid) =>
      onSnapshot(
        doc(db, 'chats', cid),
        (snap) => {
          if (snap.exists())
            setMetas((m) => ({ ...m, [cid]: { id: cid, ...snap.data({ serverTimestamps: 'estimate' }) } as ChatMeta }))
        },
        (err) => console.warn('chat', cid, err.code),
      ),
    )
    return () => unsubs.forEach((u) => u())
  }, [key])
  return metas
}

/** Últimos 100 mensajes de un chat, en orden cronológico */
export function useMessages(chatId: string | null) {
  const [state, setState] = useState<{ id: string | null; messages: ChatMessage[]; loaded: boolean }>({
    id: null,
    messages: [],
    loaded: false,
  })
  useEffect(() => {
    if (!chatId) return
    return onSnapshot(
      query(collection(db, 'chats', chatId, 'messages'), orderBy('createdAt', 'desc'), limit(100)),
      (snap) =>
        setState({
          id: chatId,
          loaded: true,
          messages: snap.docs
            .map((d) => ({ id: d.id, ...d.data({ serverTimestamps: 'estimate' }) }) as ChatMessage)
            .reverse(),
        }),
      (err) => {
        console.error(err)
        setState({ id: chatId, messages: [], loaded: true })
      },
    )
  }, [chatId])
  const fresh = state.id === chatId
  return { messages: fresh ? state.messages : [], loading: !!chatId && (!fresh || !state.loaded) }
}
