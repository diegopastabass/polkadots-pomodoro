import { useEffect, useMemo, useRef, useState } from 'react'
import { MODE_LABEL, usePomodoro } from '../context/PomodoroContext'
import { useSettings } from '../context/SettingsContext'
import { useFullscreen } from '../hooks/useFullscreen'
import { formatClock } from '../lib/format'
import { haptic } from '../lib/haptics'
import type { Mode } from '../lib/types'
import { Button, IconButton, ProgressBar } from './ui/Pixel'
import { Collapse, Expand, Forward, Pause, Play, Reload, Volume3, VolumeX } from './ui/icons'

const MODES: Mode[] = ['focus', 'short', 'long']

const MODE_BG: Record<Mode, string> = {
  focus: 'bg-pink',
  short: 'bg-mint',
  long: 'bg-lilac',
}

const CONFETTI_COLORS = ['bg-pink-deep', 'bg-pink', 'bg-butter', 'bg-mint', 'bg-lilac', 'bg-sky']

export function TimerCard() {
  const p = usePomodoro()
  const { settings, update } = useSettings()
  const ref = useRef<HTMLDivElement>(null)
  const fs = useFullscreen(ref)

  // Celebración (momento "peak") al completar un pomodoro de foco por tiempo
  const [seenCompletions, setSeenCompletions] = useState(p.completions)
  const [party, setParty] = useState<number | null>(null)
  if (p.completions !== seenCompletions) {
    setSeenCompletions(p.completions)
    if (p.completions > seenCompletions) setParty(p.completions)
  }
  useEffect(() => {
    if (party === null) return
    haptic('success')
    const t = setTimeout(() => setParty(null), 2300)
    return () => clearTimeout(t)
  }, [party])

  function changeMode(m: Mode) {
    if (m === p.mode || !confirmLoss()) return
    haptic('toggle')
    p.switchMode(m)
  }
  function toggleTimer() {
    haptic('toggle')
    p.toggle()
  }

  function confirmLoss(): boolean {
    if (p.status === 'idle' || p.mode !== 'focus' || p.focusElapsedMin < 1) return true
    return window.confirm(`Llevas ${p.focusElapsedMin} min de foco. Si cambias de modo se perderán. ¿Continuar?`)
  }

  // Atajos de teclado
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      if (el.closest('input, textarea, select, [contenteditable="true"]') || e.metaKey || e.ctrlKey || e.altKey) return
      switch (e.key.toLowerCase()) {
        case ' ':
          e.preventDefault()
          toggleTimer()
          break
        case 'r':
          p.reset()
          break
        case 'n':
          p.skip()
          break
        case 'f':
          void fs.toggle()
          break
        case 'm':
          update({ sound: !settings.sound })
          break
        case '1':
        case '2':
        case '3': {
          changeMode(MODES[Number(e.key) - 1])
          break
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const running = p.status === 'running'
  const longEvery = Math.max(1, settings.longEvery)
  const done = p.cycle % longEvery
  const modeIndex = MODES.indexOf(p.mode)

  return (
    <div
      ref={ref}
      className={
        fs.isFullscreen
          ? 'polka flex h-full w-full flex-col items-center justify-center p-6'
          : 'pixel-box bg-card'
      }
    >
      {party !== null && <Celebration key={party} />}
      <div className={fs.isFullscreen ? 'pixel-box w-full max-w-4xl bg-card' : ''}>
        {/* Selector de modo */}
        <div className="relative grid grid-cols-3 border-b-4 border-ink bg-card-2" role="tablist" aria-label="Modo">
          {/* Fondo que se desliza al modo activo */}
          <span
            aria-hidden
            className={`absolute inset-y-0 left-0 w-1/3 transition-[translate,background-color] duration-[420ms] ease-[var(--ease-spring)] ${MODE_BG[p.mode]}`}
            style={{ translate: `${modeIndex * 100}% 0` }}
          />
          {MODES.map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={p.mode === m}
              onClick={() => changeMode(m)}
              className={`font-pixel relative min-h-12 border-ink px-1 py-3 text-[0.5rem] uppercase transition-colors duration-200 not-last:border-r-4 sm:text-[0.6rem] ${
                p.mode === m ? 'text-black' : 'hover:bg-pink-soft/60'
              }`}
            >
              {MODE_LABEL[m]}
            </button>
          ))}
        </div>

        <div className={`flex flex-col items-center gap-5 px-4 ${fs.isFullscreen ? 'py-12' : 'py-8'}`}>
          {/* Indicador de ciclo */}
          <div className="flex items-center gap-2" aria-label={`Pomodoro ${done + 1} de ${longEvery}`}>
            {Array.from({ length: longEvery }, (_, i) => (
              <span
                key={i}
                className={`pixel-box-flat block h-3 w-3 transition-colors duration-500 ${
                  i < done ? 'bg-pink-deep animate-pop' : i === done && p.mode === 'focus' ? 'animate-blink bg-pink' : 'bg-card-2'
                }`}
              />
            ))}
          </div>

          <div
            key={`${p.mode}-${p.status === 'running'}`}
            className={`font-pixel animate-tick tabular-nums leading-none ${
              fs.isFullscreen ? 'text-[min(18vw,11rem)]' : 'text-5xl sm:text-7xl lg:text-8xl'
            } ${p.status === 'paused' ? '!animate-blink' : ''}`}
            aria-live="off"
            role="timer"
          >
            {formatClock(p.remainingMs)}
          </div>

          <ProgressBar
            value={p.progress}
            segments={fs.isFullscreen ? 32 : 24}
            color={p.mode === 'focus' ? 'bg-pink-deep' : p.mode === 'short' ? 'bg-mint' : 'bg-lilac'}
            className="w-full max-w-xl"
            label="Progreso de la fase"
          />

          <p className="text-muted min-h-6 text-center text-xl">
            {p.mode === 'focus'
              ? p.activeTaskTitle
                ? <>Trabajando en: <span className="text-ink">{p.activeTaskTitle}</span></>
                : '¡Tú puedes! Concéntrate un ratito.'
              : 'Respira, estírate y toma agua.'}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <IconButton
              label="Reiniciar (R)"
              onClick={() => {
                haptic('tap')
                p.reset()
              }}
              variant="ghost"
            >
              <Reload width={24} height={24} />
            </IconButton>
            <span className="relative inline-flex">
              {p.status === 'idle' && <span aria-hidden className="animate-breathe pointer-events-none absolute inset-1" />}
              <Button size="lg" onClick={toggleTimer} variant={running ? 'white' : 'pink'} className="min-w-44">
                <span key={String(running)} className="animate-pop inline-flex">
                  {running ? <Pause width={22} height={22} /> : <Play width={22} height={22} />}
                </span>
                {running ? 'Pausa' : p.status === 'paused' ? 'Seguir' : 'Empezar'}
              </Button>
            </span>
            <IconButton
              label={p.mode === 'focus' ? 'Terminar fase (N) — guarda los minutos completos' : 'Saltar descanso (N)'}
              onClick={() => {
                haptic('tap')
                p.skip()
              }}
              variant="ghost"
            >
              <Forward width={24} height={24} />
            </IconButton>
          </div>

          <div className="flex items-center gap-2">
            <IconButton label={settings.sound ? 'Silenciar (M)' : 'Activar sonido (M)'} onClick={() => update({ sound: !settings.sound })}>
              {settings.sound ? <Volume3 width={20} height={20} /> : <VolumeX width={20} height={20} />}
            </IconButton>
            {fs.supported && (
              <IconButton label={fs.isFullscreen ? 'Salir de pantalla completa (F)' : 'Pantalla completa (F)'} onClick={() => void fs.toggle()}>
                {fs.isFullscreen ? <Collapse width={20} height={20} /> : <Expand width={20} height={20} />}
              </IconButton>
            )}
          </div>
        </div>
      </div>
      {fs.isFullscreen && (
        <p className="font-pixel mt-6 bg-ink px-2 py-1 text-[0.55rem] text-card uppercase pointer-coarse:hidden">
          Espacio: pausa · F: salir
        </p>
      )}
    </div>
  )
}

/** Confeti pixel + insignia al completar un pomodoro */
function Celebration() {
  const bits = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => {
        // Pseudoaleatorio determinista para que el render sea puro
        const r = (n: number) => {
          const x = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453
          return x - Math.floor(x)
        }
        const angle = (i / 28) * Math.PI * 2 + r(1) * 0.6
        const dist = 90 + r(2) * 120
        return {
          dx: Math.cos(angle) * dist,
          dy: Math.sin(angle) * dist - 40,
          rot: (r(3) - 0.5) * 540,
          delay: r(4) * 120,
          size: r(5) > 0.6 ? 10 : 6,
          color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        }
      }),
    [],
  )
  return (
    <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden" aria-hidden>
      {bits.map((b, i) => (
        <span
          key={i}
          className={`confetti-bit ${b.color}`}
          style={
            {
              width: b.size,
              height: b.size,
              animationDelay: `${b.delay}ms`,
              '--dx': `${b.dx}px`,
              '--dy': `${b.dy}px`,
              '--rot': `${b.rot}deg`,
            } as React.CSSProperties
          }
        />
      ))}
      <div className="celebrate-badge pixel-box font-pixel bg-butter px-3 py-2 text-center text-[0.6rem] whitespace-nowrap text-black uppercase">
        ¡+1 pomodoro! 🍅
      </div>
    </div>
  )
}
