// Sonidos 8-bit sintetizados con Web Audio (sin archivos de audio)

let ctx: AudioContext | null = null

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) return null
    ctx = new AC()
  }
  return ctx
}

/** Llamar tras un gesto del usuario para que el navegador permita el audio luego */
export function unlockAudio() {
  const c = getCtx()
  if (c && c.state === 'suspended') void c.resume()
}

function tone(c: AudioContext, freq: number, start: number, dur: number, volume: number, type: OscillatorType = 'square') {
  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, start)
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume * 0.25), start + 0.01)
  gain.gain.setValueAtTime(Math.max(0.0002, volume * 0.25), start + dur * 0.7)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + dur)
  osc.connect(gain).connect(c.destination)
  osc.start(start)
  osc.stop(start + dur + 0.02)
}

type Note = [freq: number, beats: number]

const MELODIES: Record<string, Note[]> = {
  // Fin de foco: arpegio ascendente alegre
  focusEnd: [[523.25, 1], [659.25, 1], [783.99, 1], [1046.5, 2], [0, 1], [783.99, 1], [1046.5, 3]],
  // Fin de descanso: "¡a trabajar!"
  breakEnd: [[783.99, 1], [783.99, 1], [0, 1], [987.77, 1], [1174.66, 3]],
  // Canje de vale: fanfarria tipo moneda
  reward: [[987.77, 1], [1318.51, 4], [0, 1], [1046.5, 1], [1318.51, 1], [1567.98, 4]],
  click: [[880, 0.5]],
}

export function playMelody(name: keyof typeof MELODIES, volume = 0.5) {
  const c = getCtx()
  if (!c || volume <= 0) return
  if (c.state === 'suspended') void c.resume()
  const beat = 0.09
  let t = c.currentTime + 0.02
  for (const [freq, beats] of MELODIES[name]) {
    const dur = beats * beat
    if (freq > 0) tone(c, freq, t, dur, volume)
    t += dur
  }
}

export function playTick(volume = 0.5) {
  const c = getCtx()
  if (!c || volume <= 0) return
  tone(c, 1800, c.currentTime, 0.015, volume * 0.25, 'triangle')
}
