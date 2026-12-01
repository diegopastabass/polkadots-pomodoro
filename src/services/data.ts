import {
  addDoc,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  increment,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore'
import { db } from '../lib/firebase'
import { pairId, type ActivityState, type PublicProfile, type Settings, type Voucher, type VoucherStatus } from '../lib/types'

// ── Sesiones ──────────────────────────────────────────────────────────────

/** Registra una sesión de foco y suma los minutos al saldo (batch atómico validado por las reglas) */
export async function recordSession(
  uid: string,
  minutes: number,
  opts: { label?: string; taskId?: string } = {},
): Promise<number> {
  try {
    return await commitSession(uid, minutes, opts)
  } catch (err) {
    // Si la tarea asociada ya no existe, registra la sesión igualmente sin ella
    if (opts.taskId && (err as { code?: string }).code === 'not-found') {
      return commitSession(uid, minutes, { label: opts.label })
    }
    throw err
  }
}

async function commitSession(uid: string, minutes: number, opts: { label?: string; taskId?: string }) {
  const m = Math.min(180, Math.max(1, Math.floor(minutes)))
  const sessionRef = doc(collection(db, 'users', uid, 'sessions'))
  const userRef = doc(db, 'users', uid)
  const batch = writeBatch(db)
  const data: Record<string, unknown> = { minutes: m, createdAt: serverTimestamp() }
  if (opts.label) data.label = opts.label.slice(0, 200)
  if (opts.taskId) data.taskId = opts.taskId
  batch.set(sessionRef, data)
  batch.update(userRef, {
    totalMinutes: increment(m),
    lastSessionId: sessionRef.id,
    lastSessionEnd: serverTimestamp(),
  })
  if (opts.taskId) {
    batch.update(doc(db, 'users', uid, 'tasks', opts.taskId), { completed: increment(1) })
  }
  await batch.commit()
  return m
}

// ── Perfil ────────────────────────────────────────────────────────────────

export function saveSettings(uid: string, settings: Settings) {
  return updateDoc(doc(db, 'users', uid), { settings })
}

export async function updateDisplayName(uid: string, displayName: string, hasProfile: boolean) {
  const name = displayName.slice(0, 60)
  const batch = writeBatch(db)
  batch.update(doc(db, 'users', uid), { displayName: name })
  if (hasProfile) batch.update(doc(db, 'profiles', uid), { displayName: name })
  await batch.commit()
}

// ── Perfil público / @usuario ─────────────────────────────────────────────

export class UsernameTakenError extends Error {
  constructor() {
    super('Ese @usuario ya está en uso.')
  }
}

/** Reserva un @usuario (o lo cambia liberando el anterior) y guarda el perfil público */
export async function saveProfile(
  uid: string,
  data: { username: string; displayName: string; avatar: string; avatarBg: string },
  previous: PublicProfile | null,
) {
  const username = data.username.toLowerCase()
  const batch = writeBatch(db)
  if (!previous || previous.username !== username) {
    const taken = await getDoc(doc(db, 'usernames', username))
    if (taken.exists() && taken.data().uid !== uid) throw new UsernameTakenError()
    batch.set(doc(db, 'usernames', username), { uid })
    if (previous) batch.delete(doc(db, 'usernames', previous.username))
  }
  const profile = {
    username,
    displayName: data.displayName.trim().slice(0, 60),
    avatar: data.avatar,
    avatarBg: data.avatarBg,
  }
  if (previous) batch.update(doc(db, 'profiles', uid), profile)
  else batch.set(doc(db, 'profiles', uid), profile)
  batch.update(doc(db, 'users', uid), { displayName: profile.displayName })
  try {
    await batch.commit()
  } catch (err) {
    if ((err as { code?: string }).code === 'permission-denied') throw new UsernameTakenError()
    throw err
  }
}

/** Publica el estado del temporizador para el panel de actividad */
export function publishActivity(uid: string, state: ActivityState, endAt: number | null, task: string | null) {
  return updateDoc(doc(db, 'profiles', uid), {
    activity: {
      state,
      endAt: endAt ? Timestamp.fromMillis(endAt) : null,
      updatedAt: serverTimestamp(),
      task: task ? task.slice(0, 200) : null,
    },
  })
}

export function setStatus(uid: string, status: string) {
  return updateDoc(doc(db, 'profiles', uid), { status: status.trim().slice(0, 80) })
}

export async function findByUsername(username: string): Promise<PublicProfile | null> {
  const ref = await getDoc(doc(db, 'usernames', username.toLowerCase().replace(/^@/, '')))
  if (!ref.exists()) return null
  const uid = ref.data().uid as string
  const p = await getDoc(doc(db, 'profiles', uid))
  return p.exists() ? ({ id: p.id, ...p.data() } as PublicProfile) : null
}

// ── Amistades ─────────────────────────────────────────────────────────────

export function sendFriendRequest(me: string, other: string) {
  const users = [me, other].sort()
  return setDoc(doc(db, 'friendships', pairId(me, other)), {
    users,
    requester: me,
    recipient: other,
    status: 'pending',
    createdAt: serverTimestamp(),
    acceptedAt: null,
  })
}

export function acceptFriendRequest(id: string) {
  return updateDoc(doc(db, 'friendships', id), { status: 'accepted', acceptedAt: serverTimestamp() })
}

/** Rechazar, cancelar o eliminar una amistad */
export function removeFriendship(id: string) {
  return deleteDoc(doc(db, 'friendships', id))
}

// ── Tareas ────────────────────────────────────────────────────────────────

export function addTask(uid: string, title: string, estimate: number) {
  return addDoc(collection(db, 'users', uid, 'tasks'), {
    title: title.trim().slice(0, 200),
    estimate: Math.max(1, Math.min(20, estimate)),
    completed: 0,
    done: false,
    createdAt: serverTimestamp(),
  })
}

export function setTaskDone(uid: string, taskId: string, done: boolean) {
  return updateDoc(doc(db, 'users', uid, 'tasks', taskId), { done })
}

export function deleteTask(uid: string, taskId: string) {
  return deleteDoc(doc(db, 'users', uid, 'tasks', taskId))
}

// ── Vales (usuario) ───────────────────────────────────────────────────────

/** Canjea un vale: marca el vale y descuenta su costo del saldo en el mismo batch */
export async function redeemVoucher(uid: string, voucher: Voucher) {
  const batch = writeBatch(db)
  batch.update(doc(db, 'vouchers', voucher.id), { status: 'redeemed', redeemedAt: serverTimestamp() })
  batch.update(doc(db, 'users', uid), {
    spentMinutes: increment(voucher.cost),
    lastRedemptionId: voucher.id,
  })
  await batch.commit()
}

// ── Regalos (remitente) ───────────────────────────────────────────────────

export interface GiftInput {
  title: string
  description: string
  cost: number
  icon: string
}

export function sendGift(from: PublicProfile, to: PublicProfile, input: GiftInput) {
  return addDoc(collection(db, 'vouchers'), {
    ...input,
    userId: to.id,
    userName: to.displayName,
    userUsername: to.username,
    fromId: from.id,
    fromName: from.displayName,
    fromUsername: from.username,
    status: 'available' satisfies VoucherStatus,
    createdAt: serverTimestamp(),
    redeemedAt: null,
    deliveredAt: null,
  })
}

export function updateGift(id: string, input: GiftInput) {
  return updateDoc(doc(db, 'vouchers', id), { ...input })
}

export function markDelivered(id: string) {
  return updateDoc(doc(db, 'vouchers', id), { status: 'delivered', deliveredAt: serverTimestamp() })
}

/** Retira un regalo (remitente si está disponible; moderador siempre) */
export function deleteVoucher(id: string) {
  return deleteDoc(doc(db, 'vouchers', id))
}

// ── Moderación ────────────────────────────────────────────────────────────

/** Vuelve un regalo canjeado a "disponible" y devuelve los minutos al usuario */
export async function revertVoucher(voucher: Voucher) {
  const batch = writeBatch(db)
  batch.update(doc(db, 'vouchers', voucher.id), { status: 'available', redeemedAt: null, deliveredAt: null })
  if (voucher.status !== 'available') {
    batch.update(doc(db, 'users', voucher.userId), { spentMinutes: increment(-voucher.cost) })
  }
  await batch.commit()
}

/** Bonifica (o descuenta) minutos de estudio a un usuario */
export function adjustUserMinutes(uid: string, delta: number) {
  return updateDoc(doc(db, 'users', uid), { totalMinutes: increment(Math.round(delta)) })
}

// ── Chat ──────────────────────────────────────────────────────────────────

export async function sendMessage(me: string, friend: string, text: string) {
  const cid = pairId(me, friend)
  const clean = text.trim().slice(0, 1000)
  if (!clean) return
  const batch = writeBatch(db)
  batch.set(doc(collection(db, 'chats', cid, 'messages')), { from: me, text: clean, createdAt: serverTimestamp() })
  batch.set(
    doc(db, 'chats', cid),
    { lastMessageAt: serverTimestamp(), lastFrom: me, lastText: clean.slice(0, 120), readAt: { [me]: serverTimestamp() } },
    { merge: true },
  )
  await batch.commit()
}

export function markChatRead(me: string, friend: string) {
  return setDoc(doc(db, 'chats', pairId(me, friend)), { readAt: { [me]: serverTimestamp() } }, { merge: true })
}

export function deleteMessage(me: string, friend: string, messageId: string) {
  return deleteDoc(doc(db, 'chats', pairId(me, friend), 'messages', messageId))
}

/** Publica la felicitación de estudio en conjunto (una por día; si el amigo ya la publicó, falla sin duplicar) */
export async function celebrateJointStudy(me: string, friend: string, day: string, text: string) {
  const cid = pairId(me, friend)
  const batch = writeBatch(db)
  batch.set(doc(db, 'chats', cid, 'messages', `joint-${day}`), {
    from: me,
    text,
    createdAt: serverTimestamp(),
    type: 'joint',
    day,
  })
  batch.set(
    doc(db, 'chats', cid),
    {
      jointDays: arrayUnion(day),
      lastJointDay: day,
      lastMessageAt: serverTimestamp(),
      lastFrom: me,
      lastText: text.slice(0, 120),
      readAt: { [me]: serverTimestamp() },
    },
    { merge: true },
  )
  await batch.commit()
}
