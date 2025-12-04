import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import Dashboard from '../pages/Dashboard'
import Proyectos from '../pages/Proyectos'
import Calendario from '../pages/Calendario'
import Finanzas from '../pages/Finanzas'
import Habitos from '../pages/Habitos'
import Objetivos from '../pages/Objetivos'
import Login from '../pages/Login'
import useAuthStore from '../stores/authStore'

// Componente de ruta protegida
function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuthStore()

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  return children
}

// Componente de ruta pública (solo para no autenticados)
function PublicRoute({ children }) {
  const { isAuthenticated } = useAuthStore()

  if (isAuthenticated) {
    return <Navigate to="/" replace />
  }

  return children
}

export default function AppRoutes() {
  return (
    <Routes>
      {/* Ruta pública - Login */}
      <Route
        path="/login"
        element={
          <PublicRoute>
            <Login />
          </PublicRoute>
        }
      />

      {/* Rutas protegidas */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/proyectos"
        element={
          <ProtectedRoute>
            <Proyectos />
          </ProtectedRoute>
        }
      />

      <Route
        path="/calendario"
        element={
          <ProtectedRoute>
            <Calendario />
          </ProtectedRoute>
        }
      />

      <Route
        path="/finanzas"
        element={
          <ProtectedRoute>
            <Finanzas />
          </ProtectedRoute>
        }
      />

      <Route
        path="/habitos"
        element={
          <ProtectedRoute>
            <Habitos />
          </ProtectedRoute>
        }
      />

      <Route
        path="/objetivos"
        element={
          <ProtectedRoute>
            <Objetivos />
          </ProtectedRoute>
        }
      />

      {/* Ruta 404 - redirigir al dashboard */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export { ProtectedRoute, PublicRoute }
