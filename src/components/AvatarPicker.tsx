import { useState } from 'react'
import { AVATAR_BGS, AVATAR_CATEGORIES, AVATARS, avatarDef, type AvatarCategory } from '../lib/avatars'
import { Avatar } from './Avatar'

/** Elige el animal y, por separado, el color de fondo */
export function AvatarPicker({
  value,
  onChange,
  bg,
  onBgChange,
}: {
  value: string
  onChange: (id: string) => void
  bg: string
  onBgChange: (bg: string) => void
}) {
  const [cat, setCat] = useState<AvatarCategory>(avatarDef(value).category)
  const items = AVATARS.filter((a) => a.category === cat)

  return (
    <div>
      <div className="mb-3 flex items-center gap-4">
        <span key={value + bg} className="animate-tick inline-flex">
          <Avatar id={value} bg={bg} size={72} mood="active" />
        </span>
        <div className="leading-tight">
          <div className="text-xl">{avatarDef(value).label}</div>
          <div className="text-muted text-lg">Fondo: {AVATAR_BGS.find((b) => b.id === bg)?.label ?? 'Automático'}</div>
        </div>
      </div>

      <div className="mb-3 flex flex-wrap gap-1" role="tablist" aria-label="Categorías de avatar">
        {AVATAR_CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            role="tab"
            aria-selected={cat === c.id}
            onClick={() => setCat(c.id)}
            className={`font-pixel pixel-box-flat min-h-9 px-2 py-2 text-[0.5rem] uppercase transition-colors duration-200 ${cat === c.id ? 'bg-pink text-black' : 'bg-card-2'}`}
          >
            {c.label}
          </button>
        ))}
      </div>
      <div key={cat} className="stagger scroll-contain grid max-h-64 grid-cols-5 gap-2 overflow-y-auto p-1" role="radiogroup" aria-label="Animal">
        {items.map((a) => (
          <button
            key={a.id}
            type="button"
            role="radio"
            aria-checked={value === a.id}
            aria-label={a.label}
            title={a.label}
            onClick={() => onChange(a.id)}
            className={`grid place-items-center p-1 transition-[background-color,scale] duration-200 active:scale-90 ${value === a.id ? 'bg-ink' : 'hover:bg-pink-soft'}`}
          >
            <Avatar id={a.id} bg={bg} size={48} mood="static" />
          </button>
        ))}
      </div>

      <div className="mt-4">
        <span className="font-pixel mb-2 block text-[0.55rem] uppercase">Color de fondo</span>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Color de fondo">
          {AVATAR_BGS.map((b) => (
            <button
              key={b.id}
              type="button"
              role="radio"
              aria-checked={bg === b.id}
              aria-label={b.label}
              title={b.label}
              onClick={() => onBgChange(b.id)}
              className={`pixel-box-flat grid h-8 w-8 place-items-center ${b.cls || avatarDef(value).bg} ${
                bg === b.id ? 'outline-3 outline-offset-4 outline-pink-deep outline-dashed' : ''
              }`}
            >
              {b.id === 'auto' && <span className="font-pixel text-[0.5rem] text-black">A</span>}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
