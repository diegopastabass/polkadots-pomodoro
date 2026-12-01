import type { ComponentType, SVGProps } from 'react'
import { Cake } from 'pixelarticons/react/Cake.js'
import { Camera } from 'pixelarticons/react/Camera.js'
import { Car } from 'pixelarticons/react/Car.js'
import { Coffee } from 'pixelarticons/react/Coffee.js'
import { Coins } from 'pixelarticons/react/Coins.js'
import { Gamepad } from 'pixelarticons/react/Gamepad.js'
import { Gift } from 'pixelarticons/react/Gift.js'
import { Headphone } from 'pixelarticons/react/Headphone.js'
import { Heart } from 'pixelarticons/react/Heart.js'
import { Mug } from 'pixelarticons/react/Mug.js'
import { Music } from 'pixelarticons/react/Music.js'
import { Shirt } from 'pixelarticons/react/Shirt.js'
import { ShoppingBag } from 'pixelarticons/react/ShoppingBag.js'
import { Sparkles } from 'pixelarticons/react/Sparkles.js'
import { Star } from 'pixelarticons/react/Star.js'
import { Trophy } from 'pixelarticons/react/Trophy.js'

type IconComp = ComponentType<SVGProps<SVGSVGElement>>

export const VOUCHER_ICONS: Record<string, { label: string; Icon: IconComp }> = {
  gift: { label: 'Regalo', Icon: Gift },
  heart: { label: 'Corazón', Icon: Heart },
  coffee: { label: 'Café', Icon: Coffee },
  mug: { label: 'Bebida', Icon: Mug },
  cake: { label: 'Pastel', Icon: Cake },
  gamepad: { label: 'Juego', Icon: Gamepad },
  music: { label: 'Música', Icon: Music },
  headphone: { label: 'Audífonos', Icon: Headphone },
  camera: { label: 'Paseo', Icon: Camera },
  car: { label: 'Salida', Icon: Car },
  shirt: { label: 'Ropa', Icon: Shirt },
  bag: { label: 'Compras', Icon: ShoppingBag },
  coins: { label: 'Dinero', Icon: Coins },
  trophy: { label: 'Premio', Icon: Trophy },
  star: { label: 'Estrella', Icon: Star },
  sparkles: { label: 'Sorpresa', Icon: Sparkles },
}

export function VoucherIcon({ name, className }: { name: string; className?: string }) {
  const Icon = (VOUCHER_ICONS[name] ?? VOUCHER_ICONS.gift).Icon
  return <Icon className={className} aria-hidden />
}
