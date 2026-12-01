import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { usePomodoro } from '../context/PomodoroContext'
import { useTheme } from '../context/ThemeContext'
import { formatClock, formatMinutes } from '../lib/format'
import { useChatMetas, useFriends, useMyVouchers, useSentGifts } from '../hooks/useData'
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

  return (
    <div className="polka min-h-dvh pb-24 md:pb-8">
      <header className="mx-auto max-w-6xl px-3 pt-4 sm:px-4">
        <div className="pixel-box flex flex-wrap items-center gap-3 bg-card px-3 py-2">
          <NavLink to="/" className="flex items-center gap-2">
            <span className="pixel-box-flat grid h-9 w-9 place-items-center bg-pink text-black">
              <Clock width={22} height={22} />
            </span>
            <span className="font-pixel text-[0.65rem] leading-tight uppercase sm:text-xs">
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
                  `font-pixel flex items-center gap-1.5 px-2 py-2 text-[0.55rem] uppercase ${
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

          <div className="ml-auto flex items-center gap-2">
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
              className="font-pixel pixel-box-flat bg-pink-soft text-pink-deep hidden items-center gap-1 px-2 py-1 text-[0.55rem] sm:flex"
              title="Saldo de tiempo de estudio"
            >
              <Hourglass width={14} height={14} aria-hidden />
              {formatMinutes(balance)}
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
            <IconButton label="Cerrar sesión" onClick={() => void logout()} variant="ghost">
              <Logout width={20} height={20} />
            </IconButton>
          </div>
        </div>
      </header>

      <JointStudyWatcher friends={friends} metas={chatMetas} />

      <main className="mx-auto max-w-6xl px-3 py-6 sm:px-4">
        <Outlet />
      </main>

      {/* Navegación inferior en móvil */}
      <nav
        className="pixel-box fixed inset-x-2 bottom-2 z-40 flex justify-around bg-card px-1 py-1 md:hidden"
        aria-label="Principal móvil"
      >
        {items.map(({ to, label, Icon, end, badge }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `font-pixel flex flex-1 flex-col items-center gap-1 py-1 text-[0.45rem] uppercase ${
                isActive ? 'bg-ink text-card' : ''
              }`
            }
          >
            <span className="relative">
              <Icon width={20} height={20} aria-hidden />
              {!!badge && <span className="absolute -top-1 -right-2 block h-2.5 w-2.5 bg-pink-deep" aria-label={`${badge} pendientes`} />}
            </span>
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}

function Badge({ n }: { n?: number }) {
  if (!n) return null
  return <span className="bg-pink-deep px-1 text-[0.5rem] text-white">{n}</span>
}
