import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'

type ToastKind = 'info' | 'success' | 'error'
interface Toast {
  id: number
  text: string
  kind: ToastKind
  closing?: boolean
}

const TOAST_MS = 4500
const TOAST_EXIT_MS = 220

const ToastContext = createContext<((text: string, kind?: ToastKind) => void) | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])

  // Primero anima la salida y luego lo quita
  const dismiss = useCallback((id: number) => {
    setToasts((t) => t.map((x) => (x.id === id ? { ...x, closing: true } : x)))
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), TOAST_EXIT_MS)
  }, [])

  const push = useCallback(
    (text: string, kind: ToastKind = 'info') => {
      const id = Date.now() + Math.random()
      setToasts((t) => [...t.slice(-2), { id, text, kind }])
      setTimeout(() => dismiss(id), TOAST_MS)
    },
    [dismiss],
  )

  return (
    <ToastContext.Provider value={push}>
      {children}
      {/* En móvil queda sobre la barra de navegación inferior */}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] z-[100] flex flex-col items-center gap-3 px-4 md:bottom-4"
        aria-live="polite"
      >
        {toasts.map((t) => (
          <button
            type="button"
            key={t.id}
            data-closing={!!t.closing}
            onClick={() => dismiss(t.id)}
            title="Toca para cerrar"
            className={`toast pixel-box pointer-events-auto max-w-md px-4 py-2 text-left text-xl ${
              t.kind === 'error' ? 'bg-danger text-white' : t.kind === 'success' ? 'bg-mint text-black' : 'bg-card text-ink'
            }`}
          >
            {t.text}
          </button>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast debe usarse dentro de ToastProvider')
  return ctx
}
