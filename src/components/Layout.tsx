import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { usePomodoro } from '../context/PomodoroContext'
import { useTheme } from '../context/ThemeContext'
import { formatClock, formatMinutes } from '../lib/format'
import { useChatMetas, useFriends, useMyVouchers, useSentGifts } from '../hooks/useData'
import { haptic } from '../lib/haptics'
import { isUnread } from '../lib/types'
import { Avatar } from './Avatar'
import { JointStudyWatcher } from './JointStudyWatcher'
import { IconButton } from './ui/Pixel'
import { ChartBarBig, Clock, Crown, Gift, Hourglass, Logout, Mail, Moon, SettingsCog, Sun, Users } from './ui/icons'

type NavItem = { to: string; label: string; Icon: typeof Clock; end?: boolean; badge?: number }

export function Layout() {
  const { profile, publicProfile, isAdmin, logout, user } = useAuth()
  const { theme, toggle } = useTheme()
  const { status, remainingMs, mode } = usePomodoro()
  const balance = Math.max(0, (profile?.totalMinutes ?? 0) - (profile?.spentMinutes ?? 0))
  const { incoming, friends } = useFriends(user?.uid)
  const chatMetas = useChatMetas(friends.map((f) => f.id))
  const unreadChats = Object.values(chatMetas).filter((m) => isUnread(m, user?.uid ?? '')).length
  const { data: sent } = useSentGifts(user?.uid)
  const { data: received } = useMyVouchers(user?.uid)
  // Badges: regalos que ya puedo canjear o que debo entregar; solicitudes de amistad
  const giftBadge =
    received.filter((v) => v.status === 'available' && v.cost <= balance).length +
    sent.filter((v) => v.status === 'redeemed').length
  const items: NavItem[] = [
    { to: '/', label: 'Timer', Icon: Clock, end: true },
    { to: '/regalos', label: 'Regalos', Icon: Gift, badge: giftBadge },
    { to: '/amigos', label: 'Amigos', Icon: Users, badge: incoming.length },
    { to: '/chat', label: 'Chat', Icon: Mail, badge: unreadChats },
    { to: '/estadisticas', label: 'Stats', Icon: ChartBarBig },
    { to: '/ajustes', label: 'Ajustes', Icon: SettingsCog },
    ...(isAdmin ? [{ to: '/admin', label: 'Admin', Icon: Crown }] : []),
  ]

  const { pathname } = useLocation()
  const activeIndex = items.findIndex((i) => (i.end ? pathname === i.to : pathname === i.to || pathname.startsWith(`${i.to}/`)))
  // Dentro de una conversación el chat ocupa toda la pantalla en móvil
  const inConversation = /^\/chat\/[^/]+/.test(pathname)
  const typing = useTextFieldFocused()
  const hideMobileNav = inConversation || typing
  // Clave por sección: /chat y /chat/:uid comparten transición
  const section = pathname.split('/')[1] ?? ''

  // Cada página nueva empieza arriba
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [section])

  return (
    <div
      className={`polka min-h-dvh md:pb-8 ${inConversation ? 'pb-3' : 'pb-[calc(6.5rem+env(safe-area-inset-bottom))]'}`}
    >
      <header className="mx-auto max-w-6xl px-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-4 sm:pt-4">
        <div className="pixel-box flex flex-wrap items-center gap-2 bg-card px-3 py-2 sm:gap-3">
          <NavLink to="/" className="flex items-center gap-2">
            <span className="pixel-box-flat grid h-9 w-9 place-items-center bg-pink text-black">
              <Clock width={22} height={22} />
            </span>
            <span className="font-pixel text-[0.6rem] leading-tight uppercase max-[359px]:hidden sm:text-xs">
              Polkadots
              <br />
              <span className="text-pink-deep">Pomodoro</span>
            </span>
          </NavLink>

          <nav className="ml-2 hidden flex-1 items-center gap-1 md:flex" aria-label="Principal">
            {items.map(({ to, label, Icon, end, badge }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                title={label}
                className={({ isActive }) =>
                  `font-pixel flex items-center gap-1.5 px-2 py-2 text-[0.55rem] uppercase transition-colors duration-200 pointer-coarse:min-h-11 pointer-coarse:px-3 ${
                    isActive ? 'bg-ink text-card' : 'hover:bg-pink-soft'
                  }`
                }
              >
                <Icon width={18} height={18} aria-hidden />
                <span className="hidden lg:inline">{label}</span>
                <Badge n={badge} />
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            {status !== 'idle' && (
              <NavLink
                to="/"
                className={`font-pixel hidden px-2 py-1 text-[0.6rem] sm:block ${mode === 'focus' ? 'bg-pink' : 'bg-mint'} text-black`}
                title="Temporizador en curso"
              >
                {formatClock(remainingMs)}
              </NavLink>
            )}
            <span
              className="font-pixel pixel-box-flat bg-pink-soft text-pink-deep flex items-center gap-1 px-2 py-1 text-[0.5rem] sm:text-[0.55rem]"
              title="Saldo de tiempo de estudio"
            >
              <Hourglass width={14} height={14} aria-hidden className="hidden sm:block" />
              <span key={balance} className="animate-tick inline-block">{formatMinutes(balance)}</span>
            </span>
            <NavLink
              to="/ajustes"
              className="flex items-center gap-2"
              title={`${publicProfile?.displayName ?? profile?.displayName ?? user?.email ?? ''} · tu perfil`}
            >
              <Avatar id={publicProfile?.avatar} bg={publicProfile?.avatarBg} size={36} mood={status === 'running' ? (mode === 'focus' ? 'active' : 'break') : 'static'} />
            </NavLink>
            <IconButton label={theme === 'dark' ? 'Modo claro' : 'Modo oscuro'} onClick={toggle} variant="ghost">
              {theme === 'dark' ? <Sun width={20} height={20} /> : <Moon width={20} height={20} />}
            </IconButton>
            <IconButton label="Cerrar sesión" onClick={() => void logout()} variant="ghost" className="hidden md:inline-flex">
              <Logout width={20} height={20} />
            </IconButton>
          </div>
        </div>
      </header>

      <JointStudyWatcher friends={friends} metas={chatMetas} />

      <main className={`mx-auto max-w-6xl px-3 sm:px-4 ${inConversation ? 'py-3 md:py-6' : 'py-6'}`}>
        <div key={section} className="page-enter">
          <Outlet />
        </div>
      </main>

      {/* Navegación inferior en móvil: indicador que se desliza entre pestañas */}
      <nav
        className={`pixel-box bottom-safe-2 fixed inset-x-2 z-40 bg-card p-1 transition-[translate,opacity] duration-300 ease-[var(--ease-out-soft)] md:hidden ${
          hideMobileNav ? 'pointer-events-none translate-y-[calc(100%+1.5rem)] opacity-0' : ''
        }`}
        aria-label="Principal móvil"
        aria-hidden={hideMobileNav || undefined}
      >
        <div className="relative grid" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
          {activeIndex >= 0 && (
            <span
              aria-hidden
              className="absolute inset-y-0 left-0 bg-ink transition-transform duration-[420ms] ease-[var(--ease-spring)]"
              style={{ width: `${100 / items.length}%`, transform: `translateX(${activeIndex * 100}%)` }}
            />
          )}
          {items.map(({ to, label, Icon, end, badge }, i) => {
            const isActive = i === activeIndex
            const showClock = to === '/' && status !== 'idle'
            return (
              <NavLink
                key={to}
                to={to}
                end={end}
                tabIndex={hideMobileNav ? -1 : undefined}
                onClick={() => !isActive && haptic('tap')}
                className={`font-pixel relative z-10 flex min-h-13 flex-col items-center justify-center gap-1 py-1 text-[0.5rem] uppercase transition-colors duration-200 active:scale-95 ${
                  isActive ? 'text-card' : 'text-ink'
                }`}
              >
                <span className={`relative ${isActive ? 'animate-nav-pop' : ''}`}>
                  <Icon width={22} height={22} aria-hidden />
                  {!!badge && (
                    <span
                      className="animate-pop absolute -top-1 -right-2 block h-2.5 w-2.5 bg-pink-deep"
                      aria-label={`${badge} pendientes`}
                    />
                  )}
                </span>
                {showClock ? (
                  <span className={`px-0.5 tabular-nums ${mode === 'focus' ? 'bg-pink' : 'bg-mint'} text-black`}>
                    {formatClock(remainingMs)}
                  </span>
                ) : (
                  <span className="max-w-full truncate">{label}</span>
                )}
              </NavLink>
            )
          })}
        </div>
      </nav>
    </div>
  )
}

function Badge({ n }: { n?: number }) {
  if (!n) return null
  return <span className="bg-pink-deep px-1 text-[0.5rem] text-white">{n}</span>
}

/** true mientras un campo de texto tiene el foco en un dispositivo táctil (teclado abierto) */
function useTextFieldFocused() {
  const [focused, setFocused] = useState(false)
  useEffect(() => {
    if (!window.matchMedia('(pointer: coarse)').matches) return
    const isText = (el: EventTarget | null) =>
      el instanceof HTMLElement &&
      (el.tagName === 'TEXTAREA' ||
        el.isContentEditable ||
        (el.tagName === 'INPUT' && !['checkbox', 'radio', 'range', 'button', 'submit'].includes((el as HTMLInputElement).type)))
    const onIn = (e: FocusEvent) => isText(e.target) && setFocused(true)
    // Al pasar de un campo a otro, el nuevo foco llega justo después del focusout
    const onOut = () => setTimeout(() => setFocused(isText(document.activeElement)), 0)
    document.addEventListener('focusin', onIn)
    document.addEventListener('focusout', onOut)
    return () => {
      document.removeEventListener('focusin', onIn)
      document.removeEventListener('focusout', onOut)
    }
  }, [])
  return focused
}
