import { useState, type FormEvent } from 'react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { firebaseErrorMessage, formatMinutes } from '../lib/format'
import type { PublicProfile, Voucher } from '../lib/types'
import { sendGift, updateGift } from '../services/data'
import { Avatar } from './Avatar'
import { Button, Field, Modal } from './ui/Pixel'
import { VOUCHER_ICONS } from './ui/voucherIcons'

/** Enviar (o editar) un regalo. El costo máximo es el saldo disponible de quien lo envía. */
export function GiftForm({
  friends,
  initialFriendId,
  gift,
  onClose: onClosed,
}: {
  friends: PublicProfile[]
  initialFriendId?: string
  gift?: Voucher | null
  onClose: () => void
}) {
  const { profile, publicProfile } = useAuth()
  const toast = useToast()
  const balance = Math.max(0, (profile?.totalMinutes ?? 0) - (profile?.spentMinutes ?? 0))
  // Al editar, mantener el costo original siempre es válido
  const max = gift ? Math.max(balance, gift.cost) : balance

  const [friendId, setFriendId] = useState(gift?.userId ?? initialFriendId ?? friends[0]?.id ?? '')
  const [title, setTitle] = useState(gift?.title ?? '')
  const [description, setDescription] = useState(gift?.description ?? '')
  const initialCost = gift?.cost ?? Math.min(60, max)
  const [hours, setHours] = useState(Math.floor(initialCost / 60))
  const [mins, setMins] = useState(initialCost % 60)
  const [icon, setIcon] = useState(gift?.icon ?? 'gift')
  const [busy, setBusy] = useState(false)
  // El padre desmonta el formulario al cerrar: primero se anima la salida del modal
  const [open, setOpen] = useState(true)
  function onClose() {
    setOpen(false)
    setTimeout(onClosed, 220)
  }

  const cost = hours * 60 + mins
  const tooMuch = cost > max
  const friend = friends.find((f) => f.id === friendId)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!publicProfile) return
    if (cost < 1) return toast('El costo debe ser al menos 1 minuto', 'error')
    if (tooMuch) return toast(`El costo no puede superar tu saldo (${formatMinutes(max)})`, 'error')
    const input = { title: title.trim().slice(0, 80), description: description.trim().slice(0, 300), cost, icon }
    setBusy(true)
    try {
      if (gift) await updateGift(gift.id, input)
      else {
        if (!friend) throw new Error('Elige a un amigo')
        await sendGift(publicProfile, friend, input)
      }
      toast(gift ? 'Regalo actualizado' : `¡Regalo enviado a ${friend?.displayName}!`, 'success')
      onClose()
    } catch (err) {
      toast(firebaseErrorMessage(err), 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={gift ? 'Editar regalo' : 'Enviar regalo'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="gift-form" disabled={busy || tooMuch || max < 1}>
            {busy ? 'Guardando…' : gift ? 'Guardar' : 'Enviar'}
          </Button>
        </>
      }
    >
      {max < 1 ? (
        <p className="text-xl">
          Aún no tienes saldo de estudio. Completa algunos pomodoros: el costo de un regalo no puede superar el tiempo que tienes
          disponible.
        </p>
      ) : (
        <form id="gift-form" onSubmit={onSubmit}>
          {gift ? (
            <p className="mb-3 text-xl">
              Para: <b>{gift.userName}</b>
            </p>
          ) : (
            <Field label="Para">
              <div className="flex items-center gap-3">
                <Avatar id={friend?.avatar} bg={friend?.avatarBg} size={40} />
                <select className="pixel-input flex-1" value={friendId} onChange={(e) => setFriendId(e.target.value)} required>
                  {friends.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.displayName} (@{f.username})
                    </option>
                  ))}
                </select>
              </div>
            </Field>
          )}
          <Field label="¿Qué le regalas?">
            <input className="pixel-input" required maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ej: Helado doble" />
          </Field>
          <Field label="Mensaje (opcional)">
            <textarea
              className="pixel-input min-h-20"
              maxLength={300}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="¡Tú puedes! Cuando estudies esto, vamos por un helado."
            />
          </Field>
          <Field label="Tiempo de estudio para canjearlo" hint={`Máximo: ${formatMinutes(max)} (tu saldo disponible)`}>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={0}
                max={Math.floor(max / 60)}
                className="pixel-input !w-24"
                value={hours}
                onChange={(e) => setHours(Math.max(0, Number(e.target.value) || 0))}
                aria-label="Horas"
                inputMode="numeric"
              />
              <span className="text-xl">h</span>
              <input
                type="number"
                min={0}
                max={59}
                className="pixel-input !w-24"
                value={mins}
                onChange={(e) => setMins(Math.min(59, Math.max(0, Number(e.target.value) || 0)))}
                aria-label="Minutos"
                inputMode="numeric"
              />
              <span className="text-xl">min</span>
            </div>
            {tooMuch && (
              <span className="mt-2 block bg-danger px-2 py-1 text-lg text-white">
                Supera tu saldo: puedes pedir como máximo {formatMinutes(max)}.
              </span>
            )}
          </Field>
          <Field label="Ícono">
            <div className="grid grid-cols-6 gap-2 sm:grid-cols-8 sm:gap-1">
              {Object.entries(VOUCHER_ICONS).map(([key, { label, Icon }]) => (
                <button
                  key={key}
                  type="button"
                  title={label}
                  aria-label={label}
                  aria-pressed={icon === key}
                  onClick={() => setIcon(key)}
                  className={`pixel-box-flat grid aspect-square place-items-center transition-[background-color,scale] duration-200 active:scale-90 ${icon === key ? 'bg-pink text-black' : 'bg-card-2'}`}
                >
                  <Icon width={22} height={22} />
                </button>
              ))}
            </div>
          </Field>
        </form>
      )}
    </Modal>
  )
}
