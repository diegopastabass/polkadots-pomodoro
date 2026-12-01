import { useMemo, useState } from 'react'
import { VoucherCard } from '../components/VoucherCard'
import { Button, Card, Empty, Modal, Spinner } from '../components/ui/Pixel'
import { Crown, Gift, Trash, Undo, Users } from '../components/ui/icons'
import { useToast } from '../context/ToastContext'
import { useAllUsers, useAllVouchers, useSessions } from '../hooks/useData'
import { useStats } from '../hooks/useStats'
import { firebaseErrorMessage, formatDateTime, formatMinutes } from '../lib/format'
import type { UserProfile, Voucher, VoucherStatus } from '../lib/types'
import { adjustUserMinutes, deleteVoucher, revertVoucher } from '../services/data'

type Tab = 'vouchers' | 'users'

export function AdminPage() {
  const [tab, setTab] = useState<Tab>('vouchers')
  const { data: users, loading: loadingUsers } = useAllUsers(true)
  const { data: vouchers, loading: loadingVouchers, error } = useAllVouchers(true)

  return (
    <div className="flex flex-col gap-6">
      <div className="pixel-box flex flex-wrap items-center gap-3 bg-ink px-4 py-3 text-card">
        <Crown width={24} height={24} className="text-pink" />
        <h1 className="font-pixel text-xs uppercase">Moderación</h1>
        <div className="ml-auto flex gap-2">
          <Button size="sm" variant={tab === 'vouchers' ? 'pink' : 'white'} onClick={() => setTab('vouchers')}>
            <Gift width={14} height={14} /> Regalos ({vouchers.length})
          </Button>
          <Button size="sm" variant={tab === 'users' ? 'pink' : 'white'} onClick={() => setTab('users')}>
            <Users width={14} height={14} /> Usuarios ({users.length})
          </Button>
        </div>
      </div>

      {error && <p className="bg-danger p-3 text-white">{firebaseErrorMessage(error)}</p>}

      {tab === 'vouchers' ? (
        <VouchersAdmin users={users} vouchers={vouchers} loading={loadingVouchers || loadingUsers} />
      ) : (
        <UsersAdmin users={users} vouchers={vouchers} loading={loadingUsers} />
      )}
    </div>
  )
}

// ── Vales ────────────────────────────────────────────────────────────────

function VouchersAdmin({ users, vouchers, loading }: { users: UserProfile[]; vouchers: Voucher[]; loading: boolean }) {
  const toast = useToast()
  const [userFilter, setUserFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState<'all' | VoucherStatus>('all')
  const [deleting, setDeleting] = useState<Voucher | null>(null)

  const balances = useMemo(
    () => new Map(users.map((u) => [u.id, Math.max(0, (u.totalMinutes ?? 0) - (u.spentMinutes ?? 0))])),
    [users],
  )
  const filtered = vouchers.filter(
    (v) => (userFilter === 'all' || v.userId === userFilter) && (statusFilter === 'all' || v.status === statusFilter),
  )

  const run = (p: Promise<unknown>, ok: string) =>
    p.then(() => toast(ok, 'success')).catch((e) => toast(firebaseErrorMessage(e), 'error'))

  return (
    <Card title="Todos los regalos" icon={<Gift width={16} height={16} />}>
      <div className="mb-5 flex flex-wrap gap-3">
        <select className="pixel-input !w-auto" value={userFilter} onChange={(e) => setUserFilter(e.target.value)} aria-label="Filtrar por usuario">
          <option value="all">Todos los destinatarios</option>
          {users.map((u) => (
            <option key={u.id} value={u.id}>
              {u.displayName} ({u.email})
            </option>
          ))}
        </select>
        <select
          className="pixel-input !w-auto"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
          aria-label="Filtrar por estado"
        >
          <option value="all">Todos los estados</option>
          <option value="available">Disponibles</option>
          <option value="redeemed">Canjeados (por entregar)</option>
          <option value="delivered">Entregados</option>
        </select>
      </div>

      {loading ? (
        <Spinner />
      ) : filtered.length === 0 ? (
        <Empty icon={<Gift width={40} height={40} />}>
          {vouchers.length === 0 ? 'Aún no se han enviado regalos.' : 'Ningún regalo coincide con el filtro.'}
        </Empty>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((v) => (
            <VoucherCard
              key={v.id}
              voucher={v}
              perspective="admin"
              balance={v.status === 'available' ? balances.get(v.userId) : undefined}
              footer={
                <>
                  {v.status !== 'available' && (
                    <Button
                      size="sm"
                      variant="ghost"
                      title="Vuelve a dejarlo disponible y devuelve los minutos"
                      onClick={() => void run(revertVoucher(v), 'Regalo revertido y minutos devueltos')}
                    >
                      <Undo width={14} height={14} /> Revertir
                    </Button>
                  )}
                  <Button size="sm" variant="danger" onClick={() => setDeleting(v)} aria-label="Eliminar regalo">
                    <Trash width={14} height={14} />
                  </Button>
                </>
              }
            />
          ))}
        </div>
      )}

      <Modal
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Eliminar regalo"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleting(null)}>
              Cancelar
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                if (deleting) void run(deleteVoucher(deleting.id), 'Regalo eliminado')
                setDeleting(null)
              }}
            >
              Eliminar
            </Button>
          </>
        }
      >
        <p className="text-xl">
          ¿Eliminar <b>{deleting?.title}</b>? Esta acción no se puede deshacer.
          {deleting?.status !== 'available' && ' Los minutos gastados en este regalo no se devolverán (usa “Revertir” si quieres devolverlos).'}
        </p>
      </Modal>
    </Card>
  )
}

// ── Usuarios ─────────────────────────────────────────────────────────────

function UsersAdmin({ users, vouchers, loading }: { users: UserProfile[]; vouchers: Voucher[]; loading: boolean }) {
  const [adjusting, setAdjusting] = useState<UserProfile | null>(null)
  const [viewing, setViewing] = useState<UserProfile | null>(null)

  return (
    <Card title="Usuarios registrados" icon={<Users width={16} height={16} />}>
      {loading ? (
        <Spinner />
      ) : users.length === 0 ? (
        <Empty>No hay usuarios registrados aún.</Empty>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {users.map((u) => {
            const balance = Math.max(0, (u.totalMinutes ?? 0) - (u.spentMinutes ?? 0))
            const mine = vouchers.filter((v) => v.userId === u.id)
            const pending = mine.filter((v) => v.status === 'redeemed').length
            return (
              <article key={u.id} className="pixel-box bg-card-2 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-pixel truncate text-[0.65rem] uppercase">{u.displayName}</h3>
                    <p className="text-muted truncate text-lg">{u.email}</p>
                  </div>
                  {pending > 0 && (
                    <span className="font-pixel shrink-0 bg-mint px-2 py-1 text-[0.5rem] text-black">{pending} por entregar</span>
                  )}
                </div>
                <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
                  <Mini label="Estudiado" value={formatMinutes(u.totalMinutes ?? 0)} />
                  <Mini label="Gastado" value={formatMinutes(u.spentMinutes ?? 0)} />
                  <Mini label="Saldo" value={formatMinutes(balance)} highlight />
                </dl>
                <p className="text-muted mt-2 text-lg">
                  Última sesión: {u.lastSessionId ? formatDateTime(u.lastSessionEnd?.toDate()) : 'nunca'} · {mine.length} regalos recibidos
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button size="sm" variant="white" onClick={() => setViewing(u)}>
                    Ver actividad
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setAdjusting(u)}>
                    Ajustar tiempo
                  </Button>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {adjusting && <AdjustModal user={adjusting} onClose={() => setAdjusting(null)} />}
      {viewing && <ActivityModal user={viewing} onClose={() => setViewing(null)} />}
    </Card>
  )
}

function Mini({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className={`pixel-box-flat px-1 py-2 ${highlight ? 'bg-pink text-black' : 'bg-card'}`}>
      <dt className="text-base leading-none">{label}</dt>
      <dd className="font-pixel mt-1 text-[0.55rem]">{value}</dd>
    </div>
  )
}

function AdjustModal({ user, onClose }: { user: UserProfile; onClose: () => void }) {
  const toast = useToast()
  const [delta, setDelta] = useState(30)
  const [sign, setSign] = useState<1 | -1>(1)
  const amount = sign * Math.abs(delta)

  return (
    <Modal
      open
      onClose={onClose}
      title="Ajustar tiempo"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            onClick={() =>
              adjustUserMinutes(user.id, amount)
                .then(() => {
                  toast(`${amount > 0 ? 'Bonificados' : 'Descontados'} ${formatMinutes(Math.abs(amount))}`, 'success')
                  onClose()
                })
                .catch((e) => toast(firebaseErrorMessage(e), 'error'))
            }
          >
            Aplicar
          </Button>
        </>
      }
    >
      <p className="mb-3 text-xl">
        Modifica el tiempo estudiado de <b>{user.displayName}</b> (actual: {formatMinutes(user.totalMinutes ?? 0)}). Útil
        para bonificaciones o correcciones.
      </p>
      <div className="flex items-center gap-2">
        <Button size="sm" variant={sign === 1 ? 'mint' : 'ghost'} onClick={() => setSign(1)}>
          + Sumar
        </Button>
        <Button size="sm" variant={sign === -1 ? 'danger' : 'ghost'} onClick={() => setSign(-1)}>
          − Restar
        </Button>
        <input
          type="number"
          min={1}
          max={6000}
          className="pixel-input !w-28"
          value={delta}
          onChange={(e) => setDelta(Math.max(1, Number(e.target.value) || 1))}
          aria-label="Minutos"
        />
        <span className="text-xl">min</span>
      </div>
    </Modal>
  )
}

function ActivityModal({ user, onClose }: { user: UserProfile; onClose: () => void }) {
  const { data: sessions, loading } = useSessions(user.id, 30)
  const stats = useStats(sessions)
  const max = Math.max(1, ...stats.last7.map((d) => d.minutes))

  return (
    <Modal open onClose={onClose} title={`Actividad · ${user.displayName}`}>
      {loading ? (
        <Spinner />
      ) : (
        <>
          <div className="mb-4 grid grid-cols-3 gap-2 text-center">
            <Mini label="Hoy" value={formatMinutes(stats.todayMinutes)} />
            <Mini label="7 días" value={formatMinutes(stats.weekMinutes)} />
            <Mini label="Racha" value={`${stats.streak} d`} highlight />
          </div>
          <div className="mb-4 flex h-28 items-end gap-2">
            {stats.last7.map((d) => (
              <div key={d.key} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                <div className="pixel-box-flat w-full bg-pink" style={{ height: `${(d.minutes / max) * 100}%`, minHeight: d.minutes ? 6 : 0 }} />
                <span className="text-base capitalize">{d.label}</span>
              </div>
            ))}
          </div>
          {sessions.length === 0 ? (
            <Empty>Sin sesiones en los últimos 30 días.</Empty>
          ) : (
            <ul className="divide-y-4 divide-dotted divide-ink/20">
              {sessions.slice(0, 25).map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-2 py-1 text-lg">
                  <span className="min-w-0 flex-1 truncate">{s.label || 'Sesión de foco'}</span>
                  <span className="text-muted">{formatDateTime(s.createdAt?.toDate())}</span>
                  <span className="font-pixel bg-pink px-1 text-[0.5rem] text-black">+{s.minutes}m</span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </Modal>
  )
}
