import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type PointerEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Close } from './icons'

type Variant = 'pink' | 'white' | 'black' | 'mint' | 'lilac' | 'butter' | 'danger' | 'ghost'

const VARIANT: Record<Variant, string> = {
  pink: 'bg-pink text-black',
  white: 'bg-card text-ink',
  black: 'bg-ink text-card',
  mint: 'bg-mint text-black',
  lilac: 'bg-lilac text-black',
  butter: 'bg-butter text-black',
  danger: 'bg-danger text-white',
  ghost: 'bg-card-2 text-ink',
}

export function Button({
  variant = 'pink',
  size = 'md',
  className = '',
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'sm' | 'md' | 'lg' }) {
  const sizeCls = size === 'sm' ? '!px-2 !py-2 !text-[0.6rem]' : size === 'lg' ? '!px-6 !py-4 !text-sm' : ''
  return (
    <button type="button" className={`pixel-btn ${VARIANT[variant]} ${sizeCls} ${className}`} {...rest}>
      {children}
    </button>
  )
}

export function IconButton({
  label,
  variant = 'white',
  className = '',
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; variant?: Variant }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`pixel-btn ${VARIANT[variant]} !p-2 ${className}`}
      {...rest}
    >
      {children}
    </button>
  )
}

export function Card({
  children,
  className = '',
  title,
  icon,
  action,
  tone = 'white',
}: {
  children: ReactNode
  className?: string
  title?: ReactNode
  icon?: ReactNode
  action?: ReactNode
  tone?: 'white' | 'pink'
}) {
  return (
    <section className={`pixel-box ${tone === 'pink' ? 'bg-pink-soft' : 'bg-card'} ${className}`}>
      {title && (
        <header className="flex items-center justify-between gap-2 border-b-4 border-ink bg-pink px-4 py-2 text-black">
          <h2 className="font-pixel flex items-center gap-2 text-[0.7rem] uppercase leading-tight">
            {icon}
            {title}
          </h2>
          {action}
        </header>
      )}
      <div className="p-4">{children}</div>
    </section>
  )
}

/** Barra de progreso segmentada */
export function ProgressBar({
  value,
  segments = 20,
  color = 'bg-pink-deep',
  className = '',
  label,
}: {
  value: number
  segments?: number
  color?: string
  className?: string
  label?: string
}) {
  const filled = Math.round(Math.min(1, Math.max(0, value)) * segments)
  return (
    <div
      className={`pixel-box-flat flex gap-[3px] bg-card-2 p-[3px] ${className}`}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value * 100)}
      aria-label={label}
    >
      {Array.from({ length: segments }, (_, i) => (
        <div key={i} className={`segment h-4 flex-1 ${i < filled ? color : 'bg-transparent'}`} />
      ))}
    </div>
  )
}

export function Toggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean
  onChange: (v: boolean) => void
  label: string
  description?: string
}) {
  const id = useId()
  return (
    <label htmlFor={id} className="flex min-h-11 items-center justify-between gap-4 py-2">
      <span>
        <span className="block text-xl leading-none">{label}</span>
        {description && <span className="text-muted block text-lg leading-tight">{description}</span>}
      </span>
      <span className="relative inline-flex shrink-0">
        <input id={id} type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span className="pixel-box-flat block h-6 w-12 bg-card-2 transition-colors duration-200 peer-checked:bg-pink peer-focus-visible:outline-3 peer-focus-visible:outline-dashed peer-focus-visible:outline-pink-deep" />
        <span
          className={`absolute top-[4px] block h-6 w-6 bg-ink transition-transform duration-300 ease-[var(--ease-spring)] ${checked ? 'translate-x-[28px]' : 'translate-x-[4px]'}`}
        />
      </span>
    </label>
  )
}

export function NumberStepper({
  value,
  onChange,
  min = 1,
  max = 180,
  step = 1,
  label,
  suffix,
}: {
  value: number
  onChange: (v: number) => void
  min?: number
  max?: number
  step?: number
  label: string
  suffix?: string
}) {
  const clamp = (v: number) => Math.min(max, Math.max(min, v))
  return (
    <div className="flex items-center justify-between gap-3 py-1">
      <span className="text-xl">{label}</span>
      <div className="flex items-center">
        <button type="button" className="pixel-btn bg-card-2 text-ink !p-1 pointer-coarse:!p-2" aria-label={`Restar ${label}`} onClick={() => onChange(clamp(value - step))}>
          <MinusIcon />
        </button>
        <input
          type="number"
          value={value}
          min={min}
          max={max}
          aria-label={label}
          onChange={(e) => {
            const v = Number(e.target.value)
            if (!Number.isNaN(v)) onChange(clamp(v))
          }}
          inputMode="numeric"
          className="font-pixel w-14 bg-transparent text-center text-xs [appearance:textfield] pointer-coarse:w-16 [&::-webkit-inner-spin-button]:appearance-none"
        />
        <button type="button" className="pixel-btn bg-card-2 text-ink !p-1 pointer-coarse:!p-2" aria-label={`Sumar ${label}`} onClick={() => onChange(clamp(value + step))}>
          <PlusIcon />
        </button>
        {suffix && <span className="text-muted ml-1 w-8 text-lg">{suffix}</span>}
      </div>
    </div>
  )
}

function MinusIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden>
      <path d="M4 11h16v2H4z" />
    </svg>
  )
}
function PlusIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden>
      <path d="M11 4h2v16h-2zM4 11h16v2H4z" />
    </svg>
  )
}

const MODAL_EXIT_MS = 220

/**
 * Diálogo animado. En pantallas chicas se muestra como hoja inferior que se
 * puede cerrar arrastrándola hacia abajo; en escritorio, centrado.
 */
export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
}: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  footer?: ReactNode
}) {
  // Se mantiene montado mientras corre la animación de salida
  const [shown, setShown] = useState(open)
  if (open && !shown) setShown(true)
  const closing = shown && !open

  const panel = useRef<HTMLDivElement>(null)
  const drag = useRef<{ y: number; t: number; dy: number } | null>(null)

  useEffect(() => {
    if (!closing) return
    const t = setTimeout(() => setShown(false), MODAL_EXIT_MS)
    return () => clearTimeout(t)
  }, [closing])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  // Bloquea el scroll del fondo mientras el modal está visible
  useEffect(() => {
    if (!shown) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [shown])

  // Arrastrar la hoja hacia abajo para cerrarla (solo tiene efecto en móvil)
  function onDragStart(e: PointerEvent<HTMLElement>) {
    if (e.pointerType === 'mouse' || window.innerWidth >= 640) return
    if ((e.target as HTMLElement).closest('button')) return
    drag.current = { y: e.clientY, t: performance.now(), dy: 0 }
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      /* puntero ya liberado */
    }
    panel.current?.setAttribute('data-dragging', 'true')
  }
  function onDragMove(e: PointerEvent<HTMLElement>) {
    if (!drag.current || !panel.current) return
    const dy = Math.max(0, e.clientY - drag.current.y)
    drag.current.dy = dy
    panel.current.style.transform = `translateY(${dy}px)`
  }
  function onDragEnd() {
    const d = drag.current
    const el = panel.current
    drag.current = null
    if (!d || !el) return
    el.removeAttribute('data-dragging')
    const velocity = d.dy / Math.max(1, performance.now() - d.t)
    if (d.dy > 110 || (d.dy > 40 && velocity > 0.6)) onClose()
    else el.style.transform = ''
  }

  if (!shown) return null
  return createPortal(
    <div
      className="modal-backdrop fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4"
      data-closing={closing}
      onMouseDown={onClose}
    >
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        data-closing={closing}
        className="modal-panel pixel-box flex max-h-[88dvh] w-[calc(100%-8px)] max-w-lg flex-col bg-card !mb-0 sm:!mb-1 sm:max-h-[90dvh]"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <header
          className="relative flex touch-none items-center justify-between gap-2 border-b-4 border-ink bg-pink px-4 py-2 text-black sm:touch-auto"
          onPointerDown={onDragStart}
          onPointerMove={onDragMove}
          onPointerUp={onDragEnd}
          onPointerCancel={onDragEnd}
        >
          <span className="absolute top-1 left-1/2 block h-1 w-10 -translate-x-1/2 bg-black/30 sm:hidden" aria-hidden />
          <h2 className="font-pixel pt-1 text-[0.7rem] uppercase sm:pt-0">{title}</h2>
          <button type="button" aria-label="Cerrar" onClick={onClose} className="-mr-2 p-2 transition-colors hover:bg-black/10 active:bg-black/15">
            <Close width={20} height={20} />
          </button>
        </header>
        <div className={`scroll-contain overflow-y-auto p-4 ${footer ? '' : 'pb-[calc(1rem+env(safe-area-inset-bottom))] sm:pb-4'}`}>{children}</div>
        {footer && (
          <footer className="flex flex-wrap justify-end gap-2 border-t-4 border-ink bg-card-2 px-3 py-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] sm:pb-2">
            {footer}
          </footer>
        )}
      </div>
    </div>,
    document.body,
  )
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="mb-3 block">
      <span className="font-pixel mb-2 block text-[0.6rem] uppercase">{label}</span>
      {children}
      {hint && <span className="text-muted mt-1 block text-lg leading-tight">{hint}</span>}
    </label>
  )
}

export function Spinner({ label = 'Cargando…' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 p-6" role="status">
      <span className="flex gap-1">
        {[0, 1, 2].map((i) => (
          <span key={i} className="block h-3 w-3 animate-bounce bg-pink-deep" style={{ animationDelay: `${i * 120}ms` }} />
        ))}
      </span>
      <span className="font-pixel text-[0.6rem] uppercase">{label}</span>
    </div>
  )
}

export function Empty({ icon, children }: { icon?: ReactNode; children: ReactNode }) {
  return (
    <div className="text-muted animate-rise flex flex-col items-center gap-2 py-6 text-center text-xl">
      {icon && <span className="animate-float">{icon}</span>}
      {children}
    </div>
  )
}
