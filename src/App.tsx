import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { Spinner } from './components/ui/Pixel'
import { AuthProvider, useAuth } from './context/AuthContext'
import { PomodoroProvider } from './context/PomodoroContext'
import { SettingsProvider } from './context/SettingsContext'
import { ThemeProvider } from './context/ThemeContext'
import { ToastProvider } from './context/ToastContext'
import { AdminPage } from './pages/AdminPage'
import { LoginPage } from './pages/LoginPage'
import { SettingsPage } from './pages/SettingsPage'
import { StatsPage } from './pages/StatsPage'
import { TimerPage } from './pages/TimerPage'
import { ChatPage } from './pages/ChatPage'
import { FriendsPage } from './pages/FriendsPage'
import { GiftsPage } from './pages/GiftsPage'
import { WelcomePage } from './pages/WelcomePage'

function AppRoutes() {
  const { user, loading, isAdmin, publicProfile, publicProfileLoaded } = useAuth()

  if (loading || (user && !publicProfileLoaded)) {
    return (
      <div className="polka grid min-h-dvh place-items-center">
        <div className="pixel-box bg-card">
          <Spinner label="Cargando" />
        </div>
      </div>
    )
  }

  if (!user) {
    return (
      <Routes>
        <Route path="*" element={<LoginPage />} />
      </Routes>
    )
  }

  if (!publicProfile) return <WelcomePage />

  return (
    <SettingsProvider key={user.uid}>
      <PomodoroProvider key={user.uid}>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<TimerPage />} />
            <Route path="regalos" element={<GiftsPage />} />
            <Route path="amigos" element={<FriendsPage />} />
            <Route path="chat" element={<ChatPage />} />
            <Route path="chat/:uid" element={<ChatPage />} />
            <Route path="vales" element={<Navigate to="/regalos" replace />} />
            <Route path="estadisticas" element={<StatsPage />} />
            <Route path="ajustes" element={<SettingsPage />} />
            <Route path="admin" element={isAdmin ? <AdminPage /> : <Navigate to="/" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </PomodoroProvider>
    </SettingsProvider>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  )
}
