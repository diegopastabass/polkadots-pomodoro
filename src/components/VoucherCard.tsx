import type { ReactNode } from 'react'
import { formatDate, formatMinutes } from '../lib/format'
import type { Voucher } from '../lib/types'
import { ProgressBar } from './ui/Pixel'
import { VoucherIcon } from './ui/voucherIcons'

const STATUS: Record<Voucher['status'], { label: string; cls: string }> = {
  available: { label: 'Disponible', cls: 'bg-butter text-black' },
  redeemed: { label: 'Canjeado', cls: 'bg-mint text-black' },
  delivered: { label: 'Entregado', cls: 'bg-lilac text-black' },
}

export function VoucherStatusBadge({ status }: { status: Voucher['status'] }) {
  const s = STATUS[status]
  return <span className={`font-pixel px-2 py-1 text-[0.5rem] uppercase ${s.cls}`}>{s.label}</span>
}

function who(name?: string, username?: string) {
  return username ? `${name ?? ''} @${username}`.trim() : name || 'Admin'
}

/**
 * Tarjeta tipo "ticket" pixel para un regalo.
 * - received: lo ve quien lo recibe (progreso con su saldo)
 * - sent: lo ve quien lo envió
 * - admin: moderación
 */
export function VoucherCard({
  voucher,
  balance,
  footer,
  compact = false,
  perspective = 'received',
}: {
  voucher: Voucher
  balance?: number
  footer?: ReactNode
  compact?: boolean
  perspective?: 'received' | 'sent' | 'admin'
}) {
  const progress = balance === undefined ? undefined : Math.min(1, balance / Math.max(1, voucher.cost))
  const unlocked = progress !== undefined && progress >= 1 && voucher.status === 'available'
  const third = perspective !== 'received'

  return (
    <article className={`pixel-box flex flex-col ${voucher.status === 'available' ? 'bg-card' : 'bg-card-2'}`}>
      <div className="flex gap-3 p-3">
        <div
          className={`pixel-box-flat grid shrink-0 place-items-center ${compact ? 'h-12 w-12' : 'h-16 w-16'} ${
            unlocked ? 'animate-float bg-butter' : voucher.status === 'available' ? 'bg-pink' : 'bg-mint'
          } text-black`}
        >
          <VoucherIcon name={voucher.icon} className={compact ? 'h-7 w-7' : 'h-10 w-10'} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h3 className="font-pixel text-[0.65rem] leading-snug uppercase">{voucher.title}</h3>
            {!compact && <VoucherStatusBadge status={voucher.status} />}
          </div>
          {voucher.description && !compact && <p className="text-muted mt-1 text-lg leading-tight">{voucher.description}</p>}
          {perspective !== 'sent' && (
            <p className="mt-1 truncate text-lg leading-tight">
              De: <span className="text-pink-deep">{who(voucher.fromName, voucher.fromUsername)}</span>
            </p>
          )}
          {perspective !== 'received' && (
            <p className="mt-1 truncate text-lg leading-tight">
              Para: <span className="text-pink-deep">{who(voucher.userName, voucher.userUsername) || voucher.userEmail}</span>
            </p>
          )}
          <p className="font-pixel mt-2 text-[0.55rem]">
            Costo: <span className="text-pink-deep">{formatMinutes(voucher.cost)}</span>
          </p>
        </div>
      </div>

      {/* Línea perforada del ticket */}
      <div className="mx-3 border-t-4 border-dotted border-ink/40" />

      <div className="p-3">
        {voucher.status === 'available' && progress !== undefined ? (
          <>
            <ProgressBar value={progress} segments={compact ? 12 : 16} color={unlocked ? 'bg-butter' : 'bg-pink-deep'} label="Progreso del regalo" />
            <p className="mt-2 text-lg leading-none">
              {unlocked ? (
                <span className="text-pink-deep">
                  {third ? '¡Desbloqueado! Ya puede canjearlo.' : '¡Desbloqueado! Ya puedes canjearlo.'}
                </span>
              ) : (
                <>
                  {third ? 'Le faltan' : 'Te faltan'} <b>{formatMinutes(voucher.cost - (balance ?? 0))}</b> de estudio
                </>
              )}
            </p>
          </>
        ) : voucher.status === 'available' ? (
          <p className="text-muted text-lg leading-tight">Esperando a que lo canjee.</p>
        ) : (
          <p className="text-muted text-lg leading-tight">
            {voucher.status === 'redeemed'
              ? `Canjeado el ${formatDate(voucher.redeemedAt?.toDate())}${perspective === 'sent' ? ' · ¡te toca entregarlo!' : ''}`
              : `Entregado el ${formatDate(voucher.deliveredAt?.toDate())}`}
          </p>
        )}
        {footer && <div className="mt-3 flex flex-wrap gap-2">{footer}</div>}
      </div>
    </article>
  )
}
