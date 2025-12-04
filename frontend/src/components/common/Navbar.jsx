import React, { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import useAuthStore from '../../stores/authStore'
import { authAPI } from '../../services/api'

export default function Navbar() {
  const [showUserMenu, setShowUserMenu] = useState(false)
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()

  const pages = [
    { path: '/', name: 'Dashboard', icon: '🎮' },
    { path: '/proyectos', name: 'Proyectos', icon: '📋' },
    { path: '/calendario', name: 'Calendario', icon: '📅' },
    { path: '/finanzas', name: 'Finanzas', icon: '💰' },
    { path: '/habitos', name: 'Hábitos', icon: '🎯' },
    { path: '/objetivos', name: 'Objetivos', icon: '⭐' },
  ]

  const handleLogout = async () => {
    try {
      await authAPI.logout()
    } catch (error) {
      console.error('Error al cerrar sesión:', error)
    } finally {
      logout()
      navigate('/login')
    }
  }

  return (
    <nav className="bg-surface border-b border-border mb-6">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-2">
            <NavLink to="/" className="text-xl font-bold text-white hover:text-accent transition-colors">
              Gestión Vida
            </NavLink>
          </div>

          <div className="flex items-center gap-2">
            {pages.map((page) => (
              <NavLink
                key={page.path}
                to={page.path}
                end={page.path === '/'}
                className={({ isActive }) =>
                  `px-4 py-2 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-accent text-white'
                      : 'text-text-secondary hover:bg-card'
                  }`
                }
              >
                {page.icon} {page.name}
              </NavLink>
            ))}

            {/* User Menu */}
            <div className="relative ml-4">
              <button
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-card transition-colors"
              >
                <div className="w-8 h-8 bg-accent rounded-full flex items-center justify-center text-white font-bold">
                  {user?.username?.charAt(0).toUpperCase() || 'U'}
                </div>
                <span className="text-sm font-medium text-white">
                  {user?.username || 'Usuario'}
                </span>
              </button>

              {/* Dropdown Menu */}
              {showUserMenu && (
                <div className="absolute right-0 mt-2 w-56 bg-surface border border-border rounded-lg shadow-lg z-50">
                  <div className="p-3 border-b border-border">
                    <p className="font-medium text-white">{user?.nombre_completo || user?.username}</p>
                    <p className="text-sm text-text-secondary">{user?.email}</p>
                  </div>
                  <div className="p-2">
                    <button
                      onClick={handleLogout}
                      className="w-full px-3 py-2 text-left text-red-400 hover:bg-card rounded transition-colors flex items-center gap-2"
                    >
                      🚪 Cerrar Sesión
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Overlay para cerrar el menú al hacer click fuera */}
      {showUserMenu && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setShowUserMenu(false)}
        />
      )}
    </nav>
  )
}
