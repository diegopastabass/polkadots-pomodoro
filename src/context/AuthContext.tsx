import { onAuthStateChanged, signOut, type User } from 'firebase/auth'
import { doc, getDoc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore'
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { ADMIN_EMAIL, auth, db } from '../lib/firebase'
import type { PublicProfile, UserProfile } from '../lib/types'

interface AuthState {
  user: User | null
  profile: UserProfile | null
  /** Perfil público (@usuario, avatar). null si aún no eligió @usuario */
  publicProfile: PublicProfile | null
  publicProfileLoaded: boolean
  loading: boolean
  isAdmin: boolean
  /** El correo es el del admin pero aún no está verificado */
  adminPendingVerification: boolean
  logout: () => Promise<void>
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

async function ensureProfile(user: User) {
  const ref = doc(db, 'users', user.uid)
  const snap = await getDoc(ref)
  if (snap.exists()) return
  // El nombre del formulario de registro llega antes que updateProfile()
  let pendingName: string | null = null
  try {
    pendingName = sessionStorage.getItem('pendingName')
    sessionStorage.removeItem('pendingName')
  } catch {
    /* sin acceso a sessionStorage */
  }
  await setDoc(ref, {
    email: user.email ?? '',
    displayName: (pendingName || user.displayName || user.email?.split('@')[0] || 'Estudiante').slice(0, 60),
    photoURL: user.photoURL ?? null,
    totalMinutes: 0,
    spentMinutes: 0,
    lastSessionId: null,
    lastSessionEnd: serverTimestamp(),
    lastRedemptionId: null,
    createdAt: serverTimestamp(),
  })
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [profileLoading, setProfileLoading] = useState(false)
  const [pub, setPub] = useState<{ uid: string; profile: PublicProfile | null } | null>(null)
  const [, force] = useState(0)

  useEffect(() => {
    return onAuthStateChanged(auth, (u) => {
      setUser(u)
      setAuthLoading(false)
      if (!u) setProfile(null)
    })
  }, [])

  useEffect(() => {
    if (!user) return
    let unsub: (() => void) | undefined
    let cancelled = false
    setProfileLoading(true)
    ensureProfile(user)
      .catch((e) => console.error('No se pudo crear el perfil', e))
      .finally(() => {
        if (cancelled) return
        unsub = onSnapshot(
          doc(db, 'users', user.uid),
          (snap) => {
            setProfile(snap.exists() ? ({ id: snap.id, ...snap.data() } as UserProfile) : null)
            setProfileLoading(false)
          },
          (err) => {
            console.error(err)
            setProfileLoading(false)
          },
        )
      })
    return () => {
      cancelled = true
      unsub?.()
    }
  }, [user])

  useEffect(() => {
    if (!user) return
    const uid = user.uid
    return onSnapshot(
      doc(db, 'profiles', uid),
      (snap) => setPub({ uid, profile: snap.exists() ? ({ id: snap.id, ...snap.data() } as PublicProfile) : null }),
      (err) => {
        console.error(err)
        setPub({ uid, profile: null })
      },
    )
  }, [user])

  const refreshUser = useCallback(async () => {
    if (!auth.currentUser) return
    await auth.currentUser.reload()
    await auth.currentUser.getIdToken(true)
    setUser(auth.currentUser)
    force((n) => n + 1)
  }, [])

  const logout = useCallback(() => signOut(auth), [])

  const emailMatches = (user?.email ?? '').toLowerCase() === ADMIN_EMAIL
  const value = useMemo<AuthState>(
    () => ({
      user,
      profile,
      publicProfile: pub && pub.uid === user?.uid ? pub.profile : null,
      publicProfileLoaded: !!pub && pub.uid === user?.uid,
      loading: authLoading || (!!user && profileLoading && !profile),
      isAdmin: emailMatches && !!user?.emailVerified,
      adminPendingVerification: emailMatches && !user?.emailVerified,
      logout,
      refreshUser,
    }),
    [user, profile, pub, authLoading, profileLoading, emailMatches, logout, refreshUser],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider')
  return ctx
}
