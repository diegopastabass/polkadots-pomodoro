export function formatClock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

/** 95 → "1h 35m" */
export function formatMinutes(min: number): string {
  const m = Math.max(0, Math.round(min))
  const h = Math.floor(m / 60)
  const r = m % 60
  if (h === 0) return `${r}m`
  if (r === 0) return `${h}h`
  return `${h}h ${r}m`
}

export function dayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function formatDate(d: Date | null | undefined): string {
  if (!d) return '—'
  return d.toLocaleDateString('es-CL', { day: '2-digit', month: 'short', year: 'numeric' })
}

export function formatDateTime(d: Date | null | undefined): string {
  if (!d) return '—'
  return d.toLocaleString('es-CL', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
}

export function firebaseErrorMessage(err: unknown): string {
  const code = (err as { code?: string })?.code ?? ''
  const map: Record<string, string> = {
    'auth/invalid-credential': 'Correo o contraseña incorrectos.',
    'auth/invalid-email': 'El correo no es válido.',
    'auth/user-not-found': 'No existe una cuenta con ese correo.',
    'auth/wrong-password': 'Contraseña incorrecta.',
    'auth/email-already-in-use': 'Ese correo ya está registrado.',
    'auth/weak-password': 'La contraseña debe tener al menos 6 caracteres.',
    'auth/popup-closed-by-user': 'Se cerró la ventana de inicio de sesión.',
    'auth/cancelled-popup-request': 'Se canceló el inicio de sesión.',
    'auth/too-many-requests': 'Demasiados intentos. Prueba en unos minutos.',
    'auth/network-request-failed': 'Sin conexión. Revisa tu internet.',
    'permission-denied': 'Permiso denegado por las reglas de Firestore.',
    unavailable: 'Firestore no está disponible. Revisa tu conexión.',
  }
  return map[code] ?? (err instanceof Error ? err.message : 'Ocurrió un error inesperado.')
}
