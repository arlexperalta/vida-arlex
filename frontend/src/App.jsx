import React, { useEffect } from 'react'
import { BrowserRouter, useLocation } from 'react-router-dom'
import Navbar from './components/common/Navbar'
import AppRoutes from './routes'
import useAuthStore from './stores/authStore'
import { authAPI } from './services/api'

// Componente para gestionar la autenticación
function AuthProvider({ children }) {
  const [loading, setLoading] = React.useState(true)
  const { token, setUser, logout, checkAuth } = useAuthStore()

  useEffect(() => {
    const verificarAuth = async () => {
      const hasToken = checkAuth()

      if (hasToken && token) {
        try {
          const userData = await authAPI.me()
          setUser(userData)
        } catch (error) {
          console.error('Token inválido:', error)
          logout()
        }
      }

      setLoading(false)
    }

    verificarAuth()
  }, [])

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="text-6xl mb-4">📊</div>
          <p className="text-text-secondary">Cargando...</p>
        </div>
      </div>
    )
  }

  return children
}

// Componente wrapper para mostrar el Navbar condicionalmente
function AppLayout() {
  const location = useLocation()
  const { isAuthenticated } = useAuthStore()
  const showNavbar = isAuthenticated && location.pathname !== '/login'

  return (
    <div className="min-h-screen bg-background">
      {showNavbar && <Navbar />}
      <AppRoutes />
    </div>
  )
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppLayout />
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
