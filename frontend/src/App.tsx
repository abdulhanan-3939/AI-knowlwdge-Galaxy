// Main App Router
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { useEffect } from 'react'
import { supabase } from './lib/supabase'
import { useAuthStore } from './stores'
import LandingPage from './pages/LandingPage'
import AuthPage from './pages/AuthPage'
import DashboardPage from './pages/DashboardPage'
import GalaxyPage from './pages/GalaxyPage'
import QuizPage from './pages/QuizPage'
import ChatPage from './pages/ChatPage'
import ProgressPage from './pages/ProgressPage'

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { session, loading } = useAuthStore()
  if (loading) return (
    <div className="min-h-screen bg-space-bg flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="w-16 h-16 rounded-full border-2 border-space-blue/30 border-t-space-blue animate-spin" />
        <p className="text-space-muted text-sm">Entering the galaxy...</p>
      </div>
    </div>
  )
  if (!session) return <Navigate to="/auth" replace />
  return <>{children}</>
}

export default function App() {
  const { setSession, setUser, setLoading } = useAuthStore()

  useEffect(() => {
    // Initialize auth state
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setUser(session?.user as any)
      setLoading(false)
    })

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      setUser(session?.user as any)
      setLoading(false)
    })

    return () => subscription.unsubscribe()
  }, [])

  return (
    <BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#0F172A',
            color: '#fff',
            border: '1px solid rgba(0,229,255,0.2)',
            borderRadius: '12px',
            fontSize: '14px',
          },
          success: { iconTheme: { primary: '#00FFB2', secondary: '#0F172A' } },
          error: { iconTheme: { primary: '#FF4FD8', secondary: '#0F172A' } },
        }}
      />
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/dashboard" element={
          <ProtectedRoute><DashboardPage /></ProtectedRoute>
        } />
        <Route path="/galaxy/:docId" element={
          <ProtectedRoute><GalaxyPage /></ProtectedRoute>
        } />
        <Route path="/quiz/:docId" element={
          <ProtectedRoute><QuizPage /></ProtectedRoute>
        } />
        <Route path="/chat/:docId" element={
          <ProtectedRoute><ChatPage /></ProtectedRoute>
        } />
        <Route path="/progress" element={
          <ProtectedRoute><ProgressPage /></ProtectedRoute>
        } />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
