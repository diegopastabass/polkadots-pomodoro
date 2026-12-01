import { useEffect, useId, type ButtonHTMLAttributes, type ReactNode } from 'react'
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
        <div key={i} className={`h-4 flex-1 ${i < filled ? color : 'bg-transparent'}`} />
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
    <label htmlFor={id} className="flex items-center justify-between gap-4 py-2">
      <span>
        <span className="block text-xl leading-none">{label}</span>
        {description && <span className="text-muted block text-lg leading-tight">{description}</span>}
      </span>
      <span className="relative inline-flex shrink-0">
        <input id={id} type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span className="pixel-box-flat block h-6 w-12 bg-card-2 peer-checked:bg-pink peer-focus-visible:outline-3 peer-focus-visible:outline-dashed peer-focus-visible:outline-pink-deep" />
        <span
          className={`absolute top-[4px] block h-6 w-6 bg-ink transition-transform duration-100 ${checked ? 'translate-x-[28px]' : 'translate-x-[4px]'}`}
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
        <button type="button" className="pixel-btn bg-card-2 text-ink !p-1" aria-label={`Restar ${label}`} onClick={() => onChange(clamp(value - step))}>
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
          className="font-pixel w-14 bg-transparent text-center text-xs [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
        />
        <button type="button" className="pixel-btn bg-card-2 text-ink !p-1" aria-label={`Sumar ${label}`} onClick={() => onChange(clamp(value + step))}>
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
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="pixel-box animate-pop flex max-h-[90dvh] w-full max-w-lg flex-col bg-card"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <header className="flex items-center justify-between gap-2 border-b-4 border-ink bg-pink px-4 py-2 text-black">
          <h2 className="font-pixel text-[0.7rem] uppercase">{title}</h2>
          <button type="button" aria-label="Cerrar" onClick={onClose} className="p-1 hover:bg-black/10">
            <Close width={20} height={20} />
          </button>
        </header>
        <div className="overflow-y-auto p-4">{children}</div>
        {footer && <footer className="flex flex-wrap justify-end gap-2 border-t-4 border-ink bg-card-2 px-3 py-2">{footer}</footer>}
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
    <div className="text-muted flex flex-col items-center gap-2 py-6 text-center text-xl">
      {icon}
      {children}
    </div>
  )
}
