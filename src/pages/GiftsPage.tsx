import { useState } from 'react'
import { Link } from 'react-router-dom'
import { GiftForm } from '../components/GiftForm'
import { VoucherCard } from '../components/VoucherCard'
import { Button, Card, Empty, Modal, Spinner } from '../components/ui/Pixel'
import { Check, Gift, Lock, Mail, Package, Pencil, Plus, Sparkles, Trash } from '../components/ui/icons'
import { VoucherIcon } from '../components/ui/voucherIcons'
import { useAuth } from '../context/AuthContext'
import { useSettings } from '../context/SettingsContext'
import { useToast } from '../context/ToastContext'
import { useFriends, useMyVouchers, useSentGifts } from '../hooks/useData'
import { firebaseErrorMessage, formatMinutes } from '../lib/format'
import { playMelody } from '../lib/sound'
import type { PublicProfile, Voucher } from '../lib/types'
import { deleteVoucher, markDelivered, redeemVoucher } from '../services/data'

type Tab = 'received' | 'sent'

export function GiftsPage() {
  const { user, profile } = useAuth()
  const [tab, setTab] = useState<Tab>('received')
  const [composer, setComposer] = useState<{ gift?: Voucher } | null>(null)
  const { friends } = useFriends(user?.uid)
  const { data: sent } = useSentGifts(user?.uid)
  const friendProfiles = friends.map((f) => f.other).filter((p): p is PublicProfile => !!p)

  const total = profile?.totalMinutes ?? 0
  const spent = profile?.spentMinutes ?? 0
  const balance = Math.max(0, total - spent)
  const toDeliver = sent.filter((v) => v.status === 'redeemed').length

  return (
    <div className="flex flex-col gap-6">
      <div className="stagger grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        <Summary
          label="Saldo disponible"
          value={formatMinutes(balance)}
          hint="Para canjear y como tope de lo que regalas"
          highlight
          className="col-span-2 sm:col-span-1"
        />
        <Summary label="Estudiado en total" value={formatMinutes(total)} />
        <Summary label="Gastado en regalos" value={formatMinutes(spent)} />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button variant={tab === 'received' ? 'pink' : 'white'} onClick={() => setTab('received')} className="flex-1 sm:flex-none">
          <Gift width={16} height={16} /> Recibidos
        </Button>
        <Button variant={tab === 'sent' ? 'pink' : 'white'} onClick={() => setTab('sent')} className="flex-1 sm:flex-none">
          <Mail width={16} height={16} /> Enviados
          {toDeliver > 0 && <span className="animate-pop bg-ink px-1 text-card">{toDeliver}</span>}
        </Button>
        <Button
          variant="butter"
          className="w-[calc(100%-8px)] sm:ml-auto sm:w-auto"
          onClick={() => setComposer({})}
          disabled={friendProfiles.length === 0}
          title={friendProfiles.length === 0 ? 'Primero agrega amigos' : undefined}
        >
          <Plus width={16} height={16} /> Enviar regalo
        </Button>
      </div>

      {friendProfiles.length === 0 && (
        <p className="pixel-box-flat bg-butter px-3 py-2 text-xl text-black">
          Para enviar regalos primero necesitas amigos.{' '}
          <Link to="/amigos" className="underline">
            Busca a alguien por su @usuario
          </Link>
          .
        </p>
      )}

      <div key={tab} className="stagger flex flex-col gap-6">
        {tab === 'received' ? <Received balance={balance} /> : <Sent gifts={sent} onEdit={(gift) => setComposer({ gift })} />}
      </div>

      {composer && <GiftForm friends={friendProfiles} gift={composer.gift} onClose={() => setComposer(null)} />}
    </div>
  )
}

function Received({ balance }: { balance: number }) {
  const { user } = useAuth()
  const { settings } = useSettings()
  const toast = useToast()
  const { data: vouchers, loading, error } = useMyVouchers(user?.uid)
  const [confirm, setConfirm] = useState<Voucher | null>(null)
  const [celebrate, setCelebrate] = useState<Voucher | null>(null)
  const [busy, setBusy] = useState(false)

  const available = vouchers.filter((v) => v.status === 'available').sort((a, b) => a.cost - b.cost)
  const history = vouchers
    .filter((v) => v.status !== 'available')
    .sort((a, b) => (b.redeemedAt?.toMillis() ?? 0) - (a.redeemedAt?.toMillis() ?? 0))

  async function doRedeem(v: Voucher) {
    if (!user) return
    setBusy(true)
    try {
      await redeemVoucher(user.uid, v)
      if (settings.sound) playMelody('reward', settings.volume)
      setConfirm(null)
      setCelebrate(v)
    } catch (e) {
      toast(`No se pudo canjear: ${firebaseErrorMessage(e)}`, 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Card title="Regalos por conseguir" icon={<Gift width={16} height={16} />}>
        {loading ? (
          <Spinner />
        ) : error ? (
          <p className="bg-danger p-2 text-white">{firebaseErrorMessage(error)}</p>
        ) : available.length === 0 ? (
          <Empty icon={<Gift width={40} height={40} />}>Todavía no te han enviado regalos.</Empty>
        ) : (
          <div className="stagger grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {available.map((v) => {
              const canRedeem = balance >= v.cost
              return (
                <VoucherCard
                  key={v.id}
                  voucher={v}
                  balance={balance}
                  footer={
                    <Button variant={canRedeem ? 'butter' : 'ghost'} disabled={!canRedeem} onClick={() => setConfirm(v)} className="w-full">
                      {canRedeem ? <Sparkles width={16} height={16} /> : <Lock width={16} height={16} />}
                      {canRedeem ? 'Canjear' : 'Bloqueado'}
                    </Button>
                  }
                />
              )
            })}
          </div>
        )}
      </Card>

      <Card title="Canjeados" icon={<Package width={16} height={16} />}>
        {history.length === 0 ? (
          <Empty>Todavía no has canjeado regalos.</Empty>
        ) : (
          <div className="stagger grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {history.map((v) => (
              <VoucherCard key={v.id} voucher={v} />
            ))}
          </div>
        )}
      </Card>

      <Modal
        open={!!confirm}
        onClose={() => !busy && setConfirm(null)}
        title="¿Canjear regalo?"
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirm(null)} disabled={busy}>
              Cancelar
            </Button>
            <Button variant="butter" onClick={() => confirm && void doRedeem(confirm)} disabled={busy}>
              {busy ? 'Canjeando…' : 'Sí, canjear'}
            </Button>
          </>
        }
      >
        {confirm && (
          <p className="text-xl">
            Vas a canjear <b>{confirm.title}</b> por <b>{formatMinutes(confirm.cost)}</b> de estudio. Te quedarán{' '}
            <b>{formatMinutes(balance - confirm.cost)}</b> de saldo.
          </p>
        )}
      </Modal>

      <Modal open={!!celebrate} onClose={() => setCelebrate(null)} title="¡Regalo canjeado!">
        {celebrate && (
          <div className="flex flex-col items-center gap-4 py-4 text-center">
            <div className="pixel-box animate-float grid h-24 w-24 place-items-center bg-butter text-black">
              <VoucherIcon name={celebrate.icon} className="h-14 w-14" />
            </div>
            <p className="font-pixel text-xs uppercase">{celebrate.title}</p>
            <p className="text-xl">
              ¡Te lo ganaste! {celebrate.fromName ? `${celebrate.fromName} verá que lo canjeaste.` : 'Avisa para recibirlo.'}
            </p>
            <Button onClick={() => setCelebrate(null)}>¡Genial!</Button>
          </div>
        )}
      </Modal>
    </>
  )
}

function Sent({ gifts, onEdit }: { gifts: Voucher[]; onEdit: (v: Voucher) => void }) {
  const toast = useToast()
  const [withdrawing, setWithdrawing] = useState<Voucher | null>(null)
  const order = { redeemed: 0, available: 1, delivered: 2 } as const
  const sorted = [...gifts].sort(
    (a, b) => order[a.status] - order[b.status] || (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0),
  )
  const run = (p: Promise<unknown>, ok: string) =>
    p.then(() => toast(ok, 'success')).catch((e) => toast(firebaseErrorMessage(e), 'error'))

  return (
    <Card title="Regalos que enviaste" icon={<Mail width={16} height={16} />}>
      {sorted.length === 0 ? (
        <Empty icon={<Mail width={40} height={40} />}>Aún no has enviado regalos. ¡Motiva a un amigo!</Empty>
      ) : (
        <div className="stagger grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {sorted.map((v) => (
            <VoucherCard
              key={v.id}
              voucher={v}
              perspective="sent"
              footer={
                v.status === 'available' ? (
                  <>
                    <Button size="sm" variant="ghost" onClick={() => onEdit(v)}>
                      <Pencil width={14} height={14} /> Editar
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => setWithdrawing(v)}>
                      <Trash width={14} height={14} /> Retirar
                    </Button>
                  </>
                ) : v.status === 'redeemed' ? (
                  <Button size="sm" variant="mint" onClick={() => void run(markDelivered(v.id), '¡Marcado como entregado!')}>
                    <Check width={14} height={14} /> Ya lo entregué
                  </Button>
                ) : null
              }
            />
          ))}
        </div>
      )}

      <Modal
        open={!!withdrawing}
        onClose={() => setWithdrawing(null)}
        title="Retirar regalo"
        footer={
          <>
            <Button variant="ghost" onClick={() => setWithdrawing(null)}>
              Cancelar
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                if (withdrawing) void run(deleteVoucher(withdrawing.id), 'Regalo retirado')
                setWithdrawing(null)
              }}
            >
              Retirar
            </Button>
          </>
        }
      >
        <p className="text-xl">
          ¿Retirar <b>{withdrawing?.title}</b>? {withdrawing?.userName} ya no lo verá.
        </p>
      </Modal>
    </Card>
  )
}

function Summary({
  label,
  value,
  hint,
  highlight,
  className = '',
}: {
  label: string
  value: string
  hint?: string
  highlight?: boolean
  className?: string
}) {
  return (
    <div className={`pixel-box px-4 py-3 ${highlight ? 'bg-pink text-black' : 'bg-card'} ${className}`} title={hint}>
      <div className={`text-lg leading-none ${highlight ? '' : 'text-muted'}`}>{label}</div>
      <div key={value} className={`font-pixel animate-tick mt-2 ${highlight ? 'text-base' : 'text-sm sm:text-base'}`}>{value}</div>
    </div>
  )
}
