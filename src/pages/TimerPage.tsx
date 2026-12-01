import { Link } from 'react-router-dom'
import { ActivityPanel } from '../components/ActivityPanel'
import { TaskList } from '../components/TaskList'
import { TimerCard } from '../components/TimerCard'
import { VoucherCard } from '../components/VoucherCard'
import { Card, Empty, ProgressBar } from '../components/ui/Pixel'
import { Fire, Gift, Hourglass, Trophy } from '../components/ui/icons'
import { useAuth } from '../context/AuthContext'
import { useSettings } from '../context/SettingsContext'
import { useMyVouchers, useSessions } from '../hooks/useData'
import { useStats } from '../hooks/useStats'
import { formatMinutes } from '../lib/format'

export function TimerPage() {
  const { user, profile } = useAuth()
  const { settings } = useSettings()
  const { data: vouchers } = useMyVouchers(user?.uid)
  const { data: sessions } = useSessions(user?.uid, 30)
  const stats = useStats(sessions)
  const balance = Math.max(0, (profile?.totalMinutes ?? 0) - (profile?.spentMinutes ?? 0))
  const goals = vouchers.filter((v) => v.status === 'available').sort((a, b) => a.cost - b.cost)

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="stagger flex min-w-0 flex-col gap-6">
        <TimerCard />
        <TaskList />
      </div>

      <aside className="stagger flex flex-col gap-6">
        <Card title="Hoy" icon={<Hourglass width={16} height={16} />}>
          <div className="grid grid-cols-3 gap-2 text-center">
            <Stat value={formatMinutes(stats.todayMinutes)} label="estudiado" />
            <Stat value={String(stats.todayPomodoros)} label="pomodoros" />
            <Stat value={`${stats.streak}`} label={stats.streak === 1 ? 'día racha' : 'días racha'} icon={<Fire width={14} height={14} />} />
          </div>
          <div className="mt-4">
            <div className="mb-1 flex justify-between text-lg">
              <span>Meta diaria</span>
              <span className="font-pixel text-[0.55rem]">
                {formatMinutes(stats.todayMinutes)} / {formatMinutes(settings.dailyGoalMin)}
              </span>
            </div>
            <ProgressBar value={stats.todayMinutes / Math.max(1, settings.dailyGoalMin)} segments={16} label="Meta diaria" />
          </div>
        </Card>

        <ActivityPanel limit={5} />

        <Card
          title="Objetivos"
          icon={<Trophy width={16} height={16} />}
          tone="pink"
          action={
            <Link to="/regalos" className="font-pixel text-[0.5rem] underline">
              Ver todos
            </Link>
          }
        >
          <div className="pixel-box-flat mb-4 bg-card px-3 py-2 text-center">
            <div className="text-muted text-lg leading-none">Saldo para canjear</div>
            <div key={balance} className="font-pixel text-pink-deep animate-tick mt-1 text-lg">{formatMinutes(balance)}</div>
          </div>
          {goals.length === 0 ? (
            <Empty icon={<Gift width={32} height={32} />}>
              Aún no te han enviado regalos. ¡Agrega amigos y motívense entre ustedes!
            </Empty>
          ) : (
            <div className="stagger flex flex-col gap-4">
              {goals.slice(0, 3).map((v) => (
                <VoucherCard key={v.id} voucher={v} balance={balance} compact />
              ))}
              {goals.length > 3 && (
                <Link to="/regalos" className="font-pixel text-center text-[0.55rem] underline">
                  +{goals.length - 3} regalos más
                </Link>
              )}
            </div>
          )}
        </Card>
      </aside>
    </div>
  )
}

function Stat({ value, label, icon }: { value: string; label: string; icon?: React.ReactNode }) {
  return (
    <div className="pixel-box-flat bg-card-2 px-1 py-2">
      <div key={value} className="font-pixel animate-tick flex items-center justify-center gap-1 text-[0.7rem]">
        {icon}
        {value}
      </div>
      <div className="text-muted text-base leading-none">{label}</div>
    </div>
  )
}
