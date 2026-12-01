// Extrae emoji de Noto (Google, Apache-2.0) a src/assets/avatars/ y el distintivo ☝️🤓 a src/assets/badge/.
// Ejecutar al cambiar la lista:  node scripts/build-avatars.mjs
// La lista con nombres y categorías vive en src/lib/avatars.ts; aquí solo los ids.
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const set = JSON.parse(readFileSync(require.resolve('@iconify-json/noto/icons.json'), 'utf8'))

export const AVATARS = [
  // gatos
  'cat-face', 'cat', 'black-cat', 'grinning-cat', 'grinning-cat-with-smiling-eyes', 'smiling-cat-with-heart-eyes',
  'cat-with-wry-smile', 'kissing-cat', 'weary-cat', 'crying-cat', 'cat-with-tears-of-joy', 'pouting-cat',
  // perros
  'dog-face', 'dog', 'poodle', 'guide-dog', 'service-dog', 'wolf',
  // mar
  'spouting-whale', 'whale', 'dolphin', 'tropical-fish', 'fish', 'blowfish', 'shark', 'octopus', 'squid',
  'jellyfish', 'crab', 'lobster', 'shrimp', 'seal', 'otter', 'turtle', 'penguin',
  // bosque y granja
  'rabbit-face', 'fox', 'bear', 'panda', 'koala', 'raccoon', 'hedgehog', 'owl', 'deer', 'chipmunk', 'sloth',
  'pig-face', 'cow-face', 'chicken', 'hatching-chick', 'duck', 'frog', 'hamster', 'mouse-face', 'monkey-face',
  // selva y fantasía
  'tiger-face', 'lion', 'polar-bear', 'elephant', 'giraffe', 'zebra', 'flamingo', 'parrot', 'honeybee',
  'butterfly', 'lady-beetle', 'snail', 'unicorn', 'dragon-face', 't-rex', 'sauropod',
]

function svgFor(name) {
  let icon = set.icons[name]
  if (!icon && set.aliases?.[name]) icon = set.icons[set.aliases[name].parent]
  if (!icon) throw new Error(`No existe ${name}`)
  const w = icon.width ?? set.width ?? 128
  const h = icon.height ?? set.height ?? 128
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${icon.body}</svg>\n`
}

const out = new URL('../src/assets/avatars/', import.meta.url)
mkdirSync(out, { recursive: true })
for (const f of readdirSync(out)) if (f.endsWith('.svg')) rmSync(new URL(f, out))
for (const name of AVATARS) writeFileSync(new URL(`${name}.svg`, out), svgFor(name))
const badge = new URL('../src/assets/badge/', import.meta.url)
mkdirSync(badge, { recursive: true })
writeFileSync(new URL('point.svg', badge), svgFor('index-pointing-up'))
writeFileSync(new URL('nerd.svg', badge), svgFor('nerd-face'))
writeFileSync(
  new URL('LICENSE.txt', out),
  'Emoji de Noto Emoji (Google) — Apache License 2.0\nhttps://github.com/googlefonts/noto-emoji\n',
)
console.log(`✓ ${AVATARS.length} avatares + distintivo ☝️🤓`)
