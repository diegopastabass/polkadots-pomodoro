import { useEffect, useRef } from 'react'
import { MODE_LABEL, usePomodoro } from '../context/PomodoroContext'
import { useSettings } from '../context/SettingsContext'
import { useFullscreen } from '../hooks/useFullscreen'
import { formatClock } from '../lib/format'
import type { Mode } from '../lib/types'
import { Button, IconButton, ProgressBar } from './ui/Pixel'
import { Collapse, Expand, Forward, Pause, Play, Reload, Volume3, VolumeX } from './ui/icons'

const MODES: Mode[] = ['focus', 'short', 'long']

const MODE_BG: Record<Mode, string> = {
  focus: 'bg-pink',
  short: 'bg-mint',
  long: 'bg-lilac',
}

export function TimerCard() {
  const p = usePomodoro()
  const { settings, update } = useSettings()
  const ref = useRef<HTMLDivElement>(null)
  const fs = useFullscreen(ref)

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
          p.toggle()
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
          const m = MODES[Number(e.key) - 1]
          if (m !== p.mode && confirmLoss()) p.switchMode(m)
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

  return (
    <div
      ref={ref}
      className={
        fs.isFullscreen
          ? 'polka flex h-full w-full flex-col items-center justify-center p-6'
          : 'pixel-box bg-card'
      }
    >
      <div className={fs.isFullscreen ? 'pixel-box w-full max-w-4xl bg-card' : ''}>
        {/* Selector de modo */}
        <div className="grid grid-cols-3 border-b-4 border-ink" role="tablist" aria-label="Modo">
          {MODES.map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={p.mode === m}
              onClick={() => m !== p.mode && confirmLoss() && p.switchMode(m)}
              className={`font-pixel border-ink px-1 py-3 text-[0.5rem] uppercase not-last:border-r-4 sm:text-[0.6rem] ${
                p.mode === m ? `${MODE_BG[m]} text-black` : 'bg-card-2 hover:bg-pink-soft'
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
                className={`pixel-box-flat block h-3 w-3 ${
                  i < done ? 'bg-pink-deep' : i === done && p.mode === 'focus' ? 'animate-blink bg-pink' : 'bg-card-2'
                }`}
              />
            ))}
          </div>

          <div
            className={`font-pixel tabular-nums leading-none ${
              fs.isFullscreen ? 'text-[min(18vw,11rem)]' : 'text-5xl sm:text-7xl lg:text-8xl'
            } ${p.status === 'paused' ? 'animate-blink' : ''}`}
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
            <IconButton label="Reiniciar (R)" onClick={p.reset} variant="ghost">
              <Reload width={24} height={24} />
            </IconButton>
            <Button size="lg" onClick={p.toggle} variant={running ? 'white' : 'pink'} className="min-w-44">
              {running ? <Pause width={22} height={22} /> : <Play width={22} height={22} />}
              {running ? 'Pausa' : p.status === 'paused' ? 'Seguir' : 'Empezar'}
            </Button>
            <IconButton
              label={p.mode === 'focus' ? 'Terminar fase (N) — guarda los minutos completos' : 'Saltar descanso (N)'}
              onClick={p.skip}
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
        <p className="font-pixel mt-6 bg-ink px-2 py-1 text-[0.55rem] text-card uppercase">
          Espacio: pausa · F: salir
        </p>
      )}
    </div>
  )
}
