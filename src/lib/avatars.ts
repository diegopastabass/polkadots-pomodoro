// Avatares de animales: emoji de Noto (Google, Apache-2.0) pixelados en el navegador
import glassesUrl from '../assets/glasses.svg?url'

const urls = import.meta.glob('../assets/avatars/*.svg', { eager: true, query: '?url', import: 'default' }) as Record<
  string,
  string
>

export type AvatarCategory = 'gatos' | 'perros' | 'mar' | 'bosque' | 'selva'

export interface AvatarDef {
  id: string
  label: string
  category: AvatarCategory
  bg: string
}

export const AVATAR_CATEGORIES: { id: AvatarCategory; label: string }[] = [
  { id: 'gatos', label: 'Gatos' },
  { id: 'perros', label: 'Perros' },
  { id: 'mar', label: 'Mar' },
  { id: 'bosque', label: 'Bosque y granja' },
  { id: 'selva', label: 'Selva y fantasía' },
]

export const AVATARS: AvatarDef[] = [
  { id: 'cat-face', label: 'Gato', category: 'gatos', bg: 'bg-pink' },
  { id: 'cat', label: 'Gato atigrado', category: 'gatos', bg: 'bg-butter' },
  { id: 'black-cat', label: 'Gato negro', category: 'gatos', bg: 'bg-lilac' },
  { id: 'grinning-cat', label: 'Gato feliz', category: 'gatos', bg: 'bg-mint' },
  { id: 'grinning-cat-with-smiling-eyes', label: 'Gato risueño', category: 'gatos', bg: 'bg-pink-soft' },
  { id: 'smiling-cat-with-heart-eyes', label: 'Gato enamorado', category: 'gatos', bg: 'bg-pink' },
  { id: 'cat-with-wry-smile', label: 'Gato pícaro', category: 'gatos', bg: 'bg-butter' },
  { id: 'kissing-cat', label: 'Gato besito', category: 'gatos', bg: 'bg-lilac' },
  { id: 'weary-cat', label: 'Gato cansado', category: 'gatos', bg: 'bg-mint' },
  { id: 'crying-cat', label: 'Gato llorón', category: 'gatos', bg: 'bg-pink-soft' },
  { id: 'cat-with-tears-of-joy', label: 'Gato carcajada', category: 'gatos', bg: 'bg-pink' },
  { id: 'pouting-cat', label: 'Gato enojado', category: 'gatos', bg: 'bg-butter' },
  { id: 'dog-face', label: 'Perro', category: 'perros', bg: 'bg-lilac' },
  { id: 'dog', label: 'Perro sabueso', category: 'perros', bg: 'bg-mint' },
  { id: 'poodle', label: 'Poodle', category: 'perros', bg: 'bg-pink-soft' },
  { id: 'guide-dog', label: 'Labrador', category: 'perros', bg: 'bg-pink' },
  { id: 'service-dog', label: 'Perro de servicio', category: 'perros', bg: 'bg-butter' },
  { id: 'wolf', label: 'Lobo', category: 'perros', bg: 'bg-lilac' },
  { id: 'spouting-whale', label: 'Ballena', category: 'mar', bg: 'bg-mint' },
  { id: 'whale', label: 'Cachalote', category: 'mar', bg: 'bg-pink-soft' },
  { id: 'dolphin', label: 'Delfín', category: 'mar', bg: 'bg-pink' },
  { id: 'tropical-fish', label: 'Pez tropical', category: 'mar', bg: 'bg-butter' },
  { id: 'fish', label: 'Pez', category: 'mar', bg: 'bg-lilac' },
  { id: 'blowfish', label: 'Pez globo', category: 'mar', bg: 'bg-mint' },
  { id: 'shark', label: 'Tiburón', category: 'mar', bg: 'bg-pink-soft' },
  { id: 'octopus', label: 'Pulpo', category: 'mar', bg: 'bg-pink' },
  { id: 'squid', label: 'Calamar', category: 'mar', bg: 'bg-butter' },
  { id: 'jellyfish', label: 'Medusa', category: 'mar', bg: 'bg-lilac' },
  { id: 'crab', label: 'Cangrejo', category: 'mar', bg: 'bg-mint' },
  { id: 'lobster', label: 'Langosta', category: 'mar', bg: 'bg-pink-soft' },
  { id: 'shrimp', label: 'Camarón', category: 'mar', bg: 'bg-pink' },
  { id: 'seal', label: 'Foca', category: 'mar', bg: 'bg-butter' },
  { id: 'otter', label: 'Nutria', category: 'mar', bg: 'bg-lilac' },
  { id: 'turtle', label: 'Tortuga', category: 'mar', bg: 'bg-mint' },
  { id: 'penguin', label: 'Pingüino', category: 'mar', bg: 'bg-pink-soft' },
  { id: 'rabbit-face', label: 'Conejo', category: 'bosque', bg: 'bg-pink' },
  { id: 'fox', label: 'Zorro', category: 'bosque', bg: 'bg-butter' },
  { id: 'bear', label: 'Oso', category: 'bosque', bg: 'bg-lilac' },
  { id: 'panda', label: 'Panda', category: 'bosque', bg: 'bg-mint' },
  { id: 'koala', label: 'Koala', category: 'bosque', bg: 'bg-pink-soft' },
  { id: 'raccoon', label: 'Mapache', category: 'bosque', bg: 'bg-pink' },
  { id: 'hedgehog', label: 'Erizo', category: 'bosque', bg: 'bg-butter' },
  { id: 'owl', label: 'Búho', category: 'bosque', bg: 'bg-lilac' },
  { id: 'deer', label: 'Ciervo', category: 'bosque', bg: 'bg-mint' },
  { id: 'chipmunk', label: 'Ardilla', category: 'bosque', bg: 'bg-pink-soft' },
  { id: 'sloth', label: 'Perezoso', category: 'bosque', bg: 'bg-pink' },
  { id: 'pig-face', label: 'Chanchito', category: 'bosque', bg: 'bg-butter' },
  { id: 'cow-face', label: 'Vaca', category: 'bosque', bg: 'bg-lilac' },
  { id: 'chicken', label: 'Gallina', category: 'bosque', bg: 'bg-mint' },
  { id: 'hatching-chick', label: 'Pollito', category: 'bosque', bg: 'bg-pink-soft' },
  { id: 'duck', label: 'Pato', category: 'bosque', bg: 'bg-pink' },
  { id: 'frog', label: 'Rana', category: 'bosque', bg: 'bg-butter' },
  { id: 'hamster', label: 'Hámster', category: 'bosque', bg: 'bg-lilac' },
  { id: 'mouse-face', label: 'Ratón', category: 'bosque', bg: 'bg-mint' },
  { id: 'monkey-face', label: 'Mono', category: 'bosque', bg: 'bg-pink-soft' },
  { id: 'tiger-face', label: 'Tigre', category: 'selva', bg: 'bg-pink' },
  { id: 'lion', label: 'León', category: 'selva', bg: 'bg-butter' },
  { id: 'polar-bear', label: 'Oso polar', category: 'selva', bg: 'bg-lilac' },
  { id: 'elephant', label: 'Elefante', category: 'selva', bg: 'bg-mint' },
  { id: 'giraffe', label: 'Jirafa', category: 'selva', bg: 'bg-pink-soft' },
  { id: 'zebra', label: 'Cebra', category: 'selva', bg: 'bg-pink' },
  { id: 'flamingo', label: 'Flamenco', category: 'selva', bg: 'bg-butter' },
  { id: 'parrot', label: 'Loro', category: 'selva', bg: 'bg-lilac' },
  { id: 'honeybee', label: 'Abeja', category: 'selva', bg: 'bg-mint' },
  { id: 'butterfly', label: 'Mariposa', category: 'selva', bg: 'bg-pink-soft' },
  { id: 'lady-beetle', label: 'Chinita', category: 'selva', bg: 'bg-pink' },
  { id: 'snail', label: 'Caracol', category: 'selva', bg: 'bg-butter' },
  { id: 'unicorn', label: 'Unicornio', category: 'selva', bg: 'bg-lilac' },
  { id: 'dragon-face', label: 'Dragón', category: 'selva', bg: 'bg-mint' },
  { id: 't-rex', label: 'T-Rex', category: 'selva', bg: 'bg-pink-soft' },
  { id: 'sauropod', label: 'Dino', category: 'selva', bg: 'bg-pink' },
]

/** Colores de fondo del avatar (clases literales para que Tailwind las genere) */
export const AVATAR_BGS: { id: string; label: string; cls: string }[] = [
  { id: 'auto', label: 'Automático', cls: '' },
  { id: 'pink', label: 'Rosado', cls: 'bg-pink' },
  { id: 'pink-soft', label: 'Rosa claro', cls: 'bg-[#ffd6ea]' },
  { id: 'peach', label: 'Durazno', cls: 'bg-peach' },
  { id: 'butter', label: 'Amarillo', cls: 'bg-butter' },
  { id: 'mint', label: 'Menta', cls: 'bg-mint' },
  { id: 'sky', label: 'Celeste', cls: 'bg-sky' },
  { id: 'lilac', label: 'Lila', cls: 'bg-lilac' },
  { id: 'white', label: 'Blanco', cls: 'bg-white' },
  { id: 'black', label: 'Negro', cls: 'bg-[#1b1619]' },
]

/** Clase de fondo: el color elegido o el del animal */
export function avatarBgClass(avatarId: string | null | undefined, bg: string | null | undefined) {
  const chosen = AVATAR_BGS.find((b) => b.id === bg && b.id !== 'auto')
  return chosen ? chosen.cls : avatarDef(avatarId).bg
}

export const DEFAULT_AVATAR = 'cat-face'

export function avatarDef(id: string | undefined | null): AvatarDef {
  return AVATARS.find((a) => a.id === id) ?? AVATARS[0]
}

export function avatarUrl(id: string | undefined | null): string {
  return urls[`../assets/avatars/${avatarDef(id).id}.svg`]
}

/** Avatar aleatorio pero estable para un uid */
export function avatarFor(uid: string): string {
  let h = 0
  for (const c of uid) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return AVATARS[h % AVATARS.length].id
}

const RES = 20
const cache = new Map<string, Promise<string>>()

type PixelFilter = (d: Uint8ClampedArray, w: number, h: number) => void

/** Bordes duros: cada pixel es opaco o transparente */
const hardAlpha: PixelFilter = (d) => {
  for (let i = 3; i < d.length; i += 4) d[i] = d[i] < 110 ? 0 : 255
}

/** Lentes de pasta: marco negro opaco y cristal con un leve brillo */
const thickFrames: PixelFilter = (d) => {
  for (let i = 0; i < d.length; i += 4) {
    const lum = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]
    if (d[i + 3] < 60) {
      d[i + 3] = 0
    } else if (lum < 110) {
      d[i] = d[i + 1] = d[i + 2] = 17
      d[i + 3] = 255
    } else {
      d[i] = d[i + 1] = d[i + 2] = 255
      d[i + 3] = 70
    }
  }
}

function pixelate(key: string, url: string, filter: PixelFilter): Promise<string> {
  let p = cache.get(key)
  if (!p) {
    p = new Promise<string>((resolve, reject) => {
      const img = new Image()
      img.onload = () => {
        const canvas = document.createElement('canvas')
        canvas.width = RES
        canvas.height = RES
        const ctx = canvas.getContext('2d')
        if (!ctx) return resolve(img.src)
        ctx.drawImage(img, 0, 0, RES, RES)
        const data = ctx.getImageData(0, 0, RES, RES)
        filter(data.data, RES, RES)
        ctx.putImageData(data, 0, 0)
        resolve(canvas.toDataURL('image/png'))
      }
      img.onerror = (e) => {
        cache.delete(key) // reintentar la próxima vez
        reject(e)
      }
      img.src = url
    })
    cache.set(key, p)
  }
  return p
}

/** Rasteriza el SVG a 20×20 px con bordes duros → se ve como pixel art al escalarlo */
export function pixelatedAvatar(id: string): Promise<string> {
  const key = avatarDef(id).id
  return pixelate(key, avatarUrl(key), hardAlpha)
}

export function pixelatedGlasses(): Promise<string> {
  return pixelate('__glasses', glassesUrl, thickFrames)
}
