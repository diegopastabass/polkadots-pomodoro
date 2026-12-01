import { useEffect, useState } from 'react'
import { avatarBgClass, avatarDef, pixelatedAvatar, pixelatedNerdBadge } from '../lib/avatars'

export type AvatarMood = 'active' | 'break' | 'idle' | 'static'

/** Avatar de animal pixelado dentro de un marco pixel */
export function Avatar({
  id,
  size = 48,
  mood = 'static',
  className = '',
  label,
  nerd = false,
  bg,
}: {
  id: string | null | undefined
  /** Color de fondo elegido (id de AVATAR_BGS); por defecto el del animal */
  bg?: string | null
  size?: number
  mood?: AvatarMood
  className?: string
  label?: string
  /** Distintivo ☝️🤓 en la esquina (primer lugar del ranking) */
  nerd?: boolean
}) {
  const def = avatarDef(id)
  const [src, setSrc] = useState<{ id: string; url: string } | null>(null)

  useEffect(() => {
    let alive = true
    pixelatedAvatar(def.id)
      .then((url) => alive && setSrc({ id: def.id, url }))
      .catch(() => undefined)
    return () => {
      alive = false
    }
  }, [def.id])

  const [badge, setBadge] = useState<[string, string] | null>(null)
  useEffect(() => {
    if (!nerd) return
    let alive = true
    pixelatedNerdBadge()
      .then((urls) => alive && setBadge(urls))
      .catch(() => undefined)
    return () => {
      alive = false
    }
  }, [nerd])

  const idle = mood === 'idle'
  const url = src?.id === def.id ? src.url : null

  return (
    <span
      className={`pixel-box-flat relative inline-grid shrink-0 place-items-center ${idle ? 'bg-card-2' : avatarBgClass(def.id, bg)} ${className}`}
      style={{ width: size, height: size }}
      role="img"
      aria-label={label ?? def.label}
      title={label ?? def.label}
    >
      {url && (
        <span
          className={`relative block h-[82%] w-[82%] ${
            idle ? 'opacity-50 grayscale' : mood === 'active' ? 'animate-hop' : mood === 'break' ? 'animate-sway' : ''
          }`}
        >
          <img src={url} alt="" draggable={false} className="h-full w-full select-none [image-rendering:pixelated]" />
        </span>
      )}
      {nerd && badge && (
        <span
          className="pixel-box-flat absolute -top-[30%] -left-[30%] flex items-end bg-card px-[2px]"
          style={{ height: size * 0.42 }}
          aria-hidden
        >
          {badge.map((b, i) => (
            <img
              key={i}
              src={b}
              alt=""
              draggable={false}
              className={`h-full select-none [image-rendering:pixelated] ${i === 0 ? 'animate-wag origin-bottom' : ''}`}
            />
          ))}
        </span>
      )}
      {idle && (
        <span className="font-pixel pointer-events-none absolute -top-3 -right-2 text-[0.5rem] text-muted" aria-hidden>
          <span className="animate-zzz inline-block">z</span>
          <span className="animate-zzz inline-block text-[0.6rem] [animation-delay:0.4s]">z</span>
          <span className="animate-zzz inline-block text-[0.7rem] [animation-delay:0.8s]">Z</span>
        </span>
      )}
      {mood === 'active' && (
        <span className="pixel-box-flat absolute -right-1 -bottom-1 block h-3 w-3 bg-pink-deep" aria-hidden />
      )}
      {mood === 'break' && <span className="pixel-box-flat absolute -right-1 -bottom-1 block h-3 w-3 bg-mint" aria-hidden />}
    </span>
  )
}
