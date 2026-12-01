/**
 * Vibración corta como respuesta táctil (Android/Chrome). En navegadores sin
 * soporte (iOS Safari, escritorio) no hace nada. Respeta "reducir movimiento".
 */
const PATTERNS = {
  tap: 8,
  toggle: 14,
  success: [12, 60, 24],
  warn: [30, 40, 30],
} as const

export type Haptic = keyof typeof PATTERNS

export function haptic(kind: Haptic = 'tap') {
  try {
    if (typeof navigator === 'undefined' || !('vibrate' in navigator)) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    navigator.vibrate(PATTERNS[kind] as number | number[])
  } catch {
    /* sin soporte */
  }
}
