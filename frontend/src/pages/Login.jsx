import React, { useState } from 'react'
import { authAPI } from '../services/api'
import useAuthStore from '../stores/authStore'

export default function Login() {
  const [formData, setFormData] = useState({
    username_or_email: '',
    password: ''
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showRegister, setShowRegister] = useState(false)

  const { login: loginStore } = useAuthStore()

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const response = await authAPI.login(
        formData.username_or_email,
        formData.password
      )

      // Guardar token y usuario en el store
      loginStore(response.access_token, response.user)

      // Redirigir al dashboard
      window.location.href = '/'
    } catch (err) {
      console.error('Error en login:', err)
      setError(
        err.response?.data?.detail ||
        'Error al iniciar sesión. Verifica tus credenciales.'
      )
    } finally {
      setLoading(false)
    }
  }

  if (showRegister) {
    return <Register onBack={() => setShowRegister(false)} />
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        {/* Logo/Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold mb-2 text-text-primary">📊 Gestión Vida</h1>
          <p className="text-text-secondary">Inicia sesión en tu cuenta</p>
        </div>

        {/* Card de Login */}
        <div className="bg-surface rounded-lg border border-border p-8 shadow-lg">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Error Message */}
            {error && (
              <div className="bg-red-500/10 border border-red-500/50 rounded-lg p-3 text-red-400 text-sm">
                {error}
              </div>
            )}

            {/* Username/Email */}
            <div>
              <label className="block text-sm font-medium mb-2 text-text-primary">
                Email o Usuario
              </label>
              <input
                type="text"
                name="username_or_email"
                value={formData.username_or_email}
                onChange={handleChange}
                required
                disabled={loading}
                className="w-full px-4 py-3 bg-card text-text-primary rounded-lg border border-border focus:border-accent focus:outline-none transition-colors disabled:opacity-50 placeholder:text-text-secondary"
                placeholder="usuario@ejemplo.com"
                autoFocus
              />
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-medium mb-2 text-text-primary">
                Contraseña
              </label>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                required
                disabled={loading}
                className="w-full px-4 py-3 bg-card text-text-primary rounded-lg border border-border focus:border-accent focus:outline-none transition-colors disabled:opacity-50 placeholder:text-text-secondary"
                placeholder="••••••••"
              />
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full px-4 py-3 bg-accent text-white hover:bg-accent/80 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg font-medium transition-colors"
            >
              {loading ? 'Iniciando sesión...' : 'Iniciar Sesión'}
            </button>
          </form>

          {/* Register Link */}
          <div className="mt-6 text-center">
            <p className="text-text-secondary text-sm">
              ¿No tienes una cuenta?{' '}
              <button
                onClick={() => setShowRegister(true)}
                className="text-accent hover:text-accent/80 font-medium"
              >
                Regístrate aquí
              </button>
            </p>
          </div>
        </div>

        {/* Footer Info */}
        <div className="mt-8 text-center text-text-secondary text-sm">
          <p>Sistema de Gestión de Vida Personal</p>
          <p className="mt-1">v1.0.0</p>
        </div>
      </div>
    </div>
  )
}

// Componente de Registro (inline para simplificar)
function Register({ onBack }) {
  const [formData, setFormData] = useState({
    email: '',
    username: '',
    nombre_completo: '',
    password: '',
    confirmPassword: ''
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)

  const { login: loginStore } = useAuthStore()

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    // Validar que las contraseñas coincidan
    if (formData.password !== formData.confirmPassword) {
      setError('Las contraseñas no coinciden')
      return
    }

    // Validar contraseña fuerte
    if (formData.password.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres')
      return
    }

    if (!/[A-Z]/.test(formData.password)) {
      setError('La contraseña debe contener al menos una mayúscula')
      return
    }

    if (!/[a-z]/.test(formData.password)) {
      setError('La contraseña debe contener al menos una minúscula')
      return
    }

    if (!/[0-9]/.test(formData.password)) {
      setError('La contraseña debe contener al menos un número')
      return
    }

    setLoading(true)

    try {
      // Registrar usuario
      await authAPI.register({
        email: formData.email,
        username: formData.username,
        nombre_completo: formData.nombre_completo || undefined,
        password: formData.password
      })

      // Auto-login después del registro
      const loginResponse = await authAPI.login(formData.username, formData.password)
      loginStore(loginResponse.access_token, loginResponse.user)

      setSuccess(true)

      // Redirigir al dashboard
      setTimeout(() => {
        window.location.href = '/'
      }, 1500)
    } catch (err) {
      console.error('Error en registro:', err)
      setError(
        err.response?.data?.detail ||
        'Error al registrar usuario. Verifica los datos e intenta de nuevo.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold mb-2 text-text-primary">📊 Gestión Vida</h1>
          <p className="text-text-secondary">Crea tu cuenta</p>
        </div>

        {/* Card de Registro */}
        <div className="bg-surface rounded-lg border border-border p-8 shadow-lg">
          {success ? (
            <div className="text-center py-8">
              <div className="text-6xl mb-4">✅</div>
              <h2 className="text-2xl font-bold mb-2 text-text-primary">¡Registro exitoso!</h2>
              <p className="text-text-secondary">
                Redirigiendo al dashboard...
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Error Message */}
              {error && (
                <div className="bg-red-500/10 border border-red-500/50 rounded-lg p-3 text-red-400 text-sm">
                  {error}
                </div>
              )}

              {/* Email */}
              <div>
                <label className="block text-sm font-medium mb-2 text-text-primary">
                  Email *
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  disabled={loading}
                  className="w-full px-4 py-2 bg-card text-text-primary rounded-lg border border-border focus:border-accent focus:outline-none transition-colors disabled:opacity-50 placeholder:text-text-secondary"
                  placeholder="tu@email.com"
                />
              </div>

              {/* Username */}
              <div>
                <label className="block text-sm font-medium mb-2 text-text-primary">
                  Nombre de Usuario *
                </label>
                <input
                  type="text"
                  name="username"
                  value={formData.username}
                  onChange={handleChange}
                  required
                  disabled={loading}
                  minLength={3}
                  className="w-full px-4 py-2 bg-card text-text-primary rounded-lg border border-border focus:border-accent focus:outline-none transition-colors disabled:opacity-50 placeholder:text-text-secondary"
                  placeholder="usuario123"
                />
              </div>

              {/* Nombre Completo */}
              <div>
                <label className="block text-sm font-medium mb-2 text-text-primary">
                  Nombre Completo (opcional)
                </label>
                <input
                  type="text"
                  name="nombre_completo"
                  value={formData.nombre_completo}
                  onChange={handleChange}
                  disabled={loading}
                  className="w-full px-4 py-2 bg-card text-text-primary rounded-lg border border-border focus:border-accent focus:outline-none transition-colors disabled:opacity-50 placeholder:text-text-secondary"
                  placeholder="Juan Pérez"
                />
              </div>

              {/* Password */}
              <div>
                <label className="block text-sm font-medium mb-2 text-text-primary">
                  Contraseña *
                </label>
                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                  disabled={loading}
                  minLength={8}
                  className="w-full px-4 py-2 bg-card text-text-primary rounded-lg border border-border focus:border-accent focus:outline-none transition-colors disabled:opacity-50 placeholder:text-text-secondary"
                  placeholder="Min. 8 caracteres"
                />
                <p className="text-xs text-text-secondary mt-1">
                  Debe contener mayúscula, minúscula y número
                </p>
              </div>

              {/* Confirm Password */}
              <div>
                <label className="block text-sm font-medium mb-2 text-text-primary">
                  Confirmar Contraseña *
                </label>
                <input
                  type="password"
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  required
                  disabled={loading}
                  className="w-full px-4 py-2 bg-card text-text-primary rounded-lg border border-border focus:border-accent focus:outline-none transition-colors disabled:opacity-50 placeholder:text-text-secondary"
                  placeholder="Repite la contraseña"
                />
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full px-4 py-3 bg-accent text-white hover:bg-accent/80 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg font-medium transition-colors mt-6"
              >
                {loading ? 'Creando cuenta...' : 'Crear Cuenta'}
              </button>
            </form>
          )}

          {/* Back to Login */}
          {!success && (
            <div className="mt-6 text-center">
              <p className="text-text-secondary text-sm">
                ¿Ya tienes cuenta?{' '}
                <button
                  onClick={onBack}
                  className="text-accent hover:text-accent/80 font-medium"
                >
                  Inicia sesión
                </button>
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
