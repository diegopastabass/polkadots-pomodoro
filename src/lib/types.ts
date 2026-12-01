import type { Timestamp } from 'firebase/firestore'

export type Mode = 'focus' | 'short' | 'long'

export interface Settings {
  focusMin: number
  shortMin: number
  longMin: number
  longEvery: number
  autoStartBreaks: boolean
  autoStartFocus: boolean
  sound: boolean
  volume: number
  tick: boolean
  notifications: boolean
  dailyGoalMin: number
}

export const DEFAULT_SETTINGS: Settings = {
  focusMin: 25,
  shortMin: 5,
  longMin: 15,
  longEvery: 4,
  autoStartBreaks: false,
  autoStartFocus: false,
  sound: true,
  volume: 0.5,
  tick: false,
  notifications: false,
  dailyGoalMin: 120,
}

export interface UserProfile {
  id: string
  email: string
  displayName: string
  photoURL: string | null
  totalMinutes: number
  spentMinutes: number
  lastSessionId: string | null
  lastSessionEnd: Timestamp | null
  lastRedemptionId: string | null
  settings?: Partial<Settings>
  createdAt: Timestamp | null
}

export interface Session {
  id: string
  minutes: number
  createdAt: Timestamp | null
  label?: string
  taskId?: string
}

export interface Task {
  id: string
  title: string
  done: boolean
  estimate: number
  completed: number
  createdAt: Timestamp | null
}

export type VoucherStatus = 'available' | 'redeemed' | 'delivered'

/** Regalo enviado por un amigo (colección `vouchers`) */
export interface Voucher {
  id: string
  title: string
  description: string
  cost: number
  userId: string
  userName: string
  userUsername?: string
  /** Vales antiguos creados por el admin no tienen remitente */
  fromId?: string
  fromName?: string
  fromUsername?: string
  /** Solo en vales antiguos */
  userEmail?: string
  icon: string
  status: VoucherStatus
  createdAt: Timestamp | null
  redeemedAt: Timestamp | null
  deliveredAt: Timestamp | null
}

export type ActivityState = 'focus' | 'break' | 'paused' | 'idle'

export interface Activity {
  state: ActivityState
  endAt: Timestamp | null
  updatedAt: Timestamp | null
  task?: string | null
}

export interface PublicProfile {
  id: string
  username: string
  displayName: string
  avatar?: string
  /** Color de fondo del avatar (id de AVATAR_BGS) */
  avatarBg?: string
  activity?: Activity
  /** Estado breve visible para los amigos */
  status?: string
}

/** Activo = temporizador corriendo y sin vencer */
export function liveActivity(a: Activity | undefined, now: number): 'focus' | 'break' | null {
  if (!a || (a.state !== 'focus' && a.state !== 'break') || !a.endAt) return null
  return a.endAt.toMillis() > now ? a.state : null
}

export interface Friendship {
  id: string
  users: [string, string]
  requester: string
  recipient: string
  status: 'pending' | 'accepted'
  createdAt: Timestamp | null
  acceptedAt: Timestamp | null
}

export const USERNAME_RE = /^[a-z0-9_]{3,20}$/

export function pairId(a: string, b: string) {
  return a < b ? `${a}_${b}` : `${b}_${a}`
}

export interface ChatMeta {
  id: string
  lastMessageAt: Timestamp | null
  lastFrom: string
  lastText: string
  readAt?: Record<string, Timestamp | null>
  /** Días (AAAA-MM-DD) en que estudiaron en conjunto */
  jointDays?: string[]
  lastJointDay?: string
}

export interface ChatMessage {
  id: string
  from: string
  text: string
  createdAt: Timestamp | null
  /** 'joint' = felicitación automática de estudio en conjunto */
  type?: 'joint'
  day?: string
}

export function isUnread(meta: ChatMeta | undefined, me: string) {
  if (!meta?.lastMessageAt || meta.lastFrom === me) return false
  const read = meta.readAt?.[me]?.toMillis() ?? 0
  return meta.lastMessageAt.toMillis() > read
}
