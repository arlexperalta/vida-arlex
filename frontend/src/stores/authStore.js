import { create } from 'zustand'
import { persist } from 'zustand/middleware'

const useAuthStore = create(
  persist(
    (set, get) => ({
      // Estado
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,

      // Acciones
      setUser: (user) => set({ user, isAuthenticated: !!user }),

      setToken: (token) => {
        set({ token })
        if (token) {
          // Guardar token en localStorage también
          localStorage.setItem('auth_token', token)
        } else {
          localStorage.removeItem('auth_token')
        }
      },

      login: (token, user) => {
        set({
          token,
          user,
          isAuthenticated: true
        })
        localStorage.setItem('auth_token', token)
      },

      logout: () => {
        set({
          user: null,
          token: null,
          isAuthenticated: false
        })
        localStorage.removeItem('auth_token')
      },

      updateUser: (userData) => {
        set((state) => ({
          user: { ...state.user, ...userData }
        }))
      },

      setLoading: (isLoading) => set({ isLoading }),

      // Verificar si el token existe al inicializar
      checkAuth: () => {
        const token = localStorage.getItem('auth_token') || get().token
        if (token) {
          set({ token, isAuthenticated: true })
          return true
        }
        return false
      }
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        token: state.token,
        user: state.user,
        isAuthenticated: state.isAuthenticated
      })
    }
  )
)

export default useAuthStore
