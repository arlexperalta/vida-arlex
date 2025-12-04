import React, { useState, useEffect } from 'react'
import { habitosAPI } from '../../services/api'

export default function HabitosHoy() {
  const [habitos, setHabitos] = useState([])
  const [loading, setLoading] = useState(true)
  const [calendario, setCalendario] = useState(null)

  const hoy = new Date()
  const hoyISO = hoy.toISOString().split('T')[0]

  useEffect(() => {
    cargarHabitos()
  }, [])

  const cargarHabitos = async () => {
    try {
      setLoading(true)
      const [dataHabitos, dataCalendario] = await Promise.all([
        habitosAPI.getAll({ activo: true, archivado: false }),
        habitosAPI.getCalendario(hoy.getFullYear(), hoy.getMonth() + 1)
      ])
      setHabitos(dataHabitos.habitos?.slice(0, 6) || []) // Solo primeros 6 hábitos
      setCalendario(dataCalendario)
    } catch (error) {
      console.error('Error cargando hábitos:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleToggle = async (habitoId, completado) => {
    try {
      await habitosAPI.marcar(habitoId, {
        fecha: hoyISO,
        completado: !completado
      })
      await cargarHabitos() // Recargar
    } catch (error) {
      console.error('Error al marcar hábito:', error)
    }
  }

  if (loading) {
    return (
      <div className="bg-surface p-6 rounded-lg border border-border">
        <h2 className="text-xl font-semibold mb-4">🎯 Hábitos de Hoy</h2>
        <div className="text-center text-text-secondary py-4">Cargando...</div>
      </div>
    )
  }

  const habitosCompletados = calendario?.registros?.[hoyISO] || {}

  if (habitos.length === 0) {
    return (
      <div className="bg-surface p-6 rounded-lg border border-border">
        <h2 className="text-xl font-semibold mb-4">🎯 Hábitos de Hoy</h2>
        <div className="text-center text-text-secondary py-4">
          No tienes hábitos configurados
        </div>
      </div>
    )
  }

  return (
    <div className="bg-surface p-6 rounded-lg border border-border">
      <h2 className="text-xl font-semibold mb-4">🎯 Hábitos de Hoy</h2>
      <div className="space-y-2">
        {habitos.map((habito) => {
          const completado = habitosCompletados[habito.id] || false
          return (
            <div
              key={habito.id}
              className={`flex items-center justify-between p-3 rounded transition-all ${
                completado ? 'bg-accent/10 border border-accent/30' : 'bg-card'
              }`}
            >
              <div className="flex items-center gap-3 flex-1">
                <button
                  onClick={() => handleToggle(habito.id, completado)}
                  className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${
                    completado
                      ? 'bg-accent text-white'
                      : 'bg-background border-2 border-border hover:border-accent'
                  }`}
                >
                  {completado ? '✓' : ''}
                </button>
                <span className={`font-medium ${completado ? 'line-through text-text-secondary' : ''}`}>
                  {habito.icono || '○'} {habito.nombre}
                </span>
              </div>
              {habito.racha_actual > 0 && (
                <div className="text-sm">
                  <span className="text-orange-400">🔥 {habito.racha_actual}</span>
                </div>
              )}
            </div>
          )
        })}
      </div>
      {habitos.length >= 6 && (
        <div className="mt-4 text-center">
          <a
            href="/habitos"
            className="text-sm text-accent hover:text-accent/80 transition-colors"
          >
            Ver todos los hábitos →
          </a>
        </div>
      )}
    </div>
  )
}
