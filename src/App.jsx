import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { LangProvider }   from './context/LangContext'
import { AuthProvider, useAuth } from './context/AuthContext'
import Navbar     from './components/Navbar'
import Footer     from './components/Footer'
import Toast      from './components/Toast'
import Home       from './pages/Home'
import Editor     from './pages/Editor'
import Community  from './pages/Community'
import Challenges from './pages/Challenges'
import Profile     from './pages/Profile'
import UserProfile from './pages/UserProfile'
import AICreate   from './pages/AICreate'
import Dashboard  from './pages/Dashboard'
import Settings   from './pages/Settings'
import Login      from './pages/Login'
import Register   from './pages/Register'

/** Redirect logged-in users away from auth pages */
function PublicRoute({ children }) {
  const { isLoggedIn, loading } = useAuth()
  if (loading) return <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', color:'var(--clr-primary)', fontSize:'2rem' }}>⟳</div>
  return isLoggedIn ? <Navigate to="/" replace /> : children
}

/** Require login — redirect to /login with return state */
function ProtectedRoute({ children }) {
  const { isLoggedIn, loading } = useAuth()
  const location = useLocation()
  if (loading) return <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', color:'var(--clr-primary)', fontSize:'2rem' }}>⟳</div>
  return isLoggedIn ? children : <Navigate to="/login" state={{ from: location.pathname }} replace />
}

function AppShell() {
  return (
    <>
      <Navbar />
      <Toast />
      <Routes>
        {/* Public */}
        <Route path="/"           element={<Home />} />
        <Route path="/community"  element={<Community />} />
        <Route path="/challenges" element={<Challenges />} />

        {/* Auth only */}
        <Route path="/login"    element={<PublicRoute><Login /></PublicRoute>} />
        <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />

        {/* Protected */}
        <Route path="/editor"     element={<ProtectedRoute><Editor /></ProtectedRoute>} />
        <Route path="/ai-create"  element={<ProtectedRoute><AICreate /></ProtectedRoute>} />
        <Route path="/profile"             element={<ProtectedRoute><Profile /></ProtectedRoute>} />
        <Route path="/profile/:username"  element={<UserProfile />} />
        <Route path="/dashboard"  element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/settings"   element={<ProtectedRoute><Settings /></ProtectedRoute>} />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Footer />
    </>
  )
}

export default function App() {
  return (
    <LangProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppShell />
        </BrowserRouter>
      </AuthProvider>
    </LangProvider>
  )
}
