import React, { useState, useEffect } from 'react'
import { useCountUp } from '../../hooks/useCountUp'

function ProgressBar({ objetivo }) {
  const [width, setWidth] = useState(0)
  const animatedProgress = useCountUp(objetivo.progreso, 1200)

  useEffect(() => {
    // Animación de la barra de progreso
    const timer = setTimeout(() => {
      setWidth(objetivo.progreso)
    }, 100)
    return () => clearTimeout(timer)
  }, [objetivo.progreso])

  // Color dinámico basado en el progreso
  const getProgressColor = (progress) => {
    if (progress >= 80) return 'bg-green-500'
    if (progress >= 50) return 'bg-accent'
    if (progress >= 25) return 'bg-yellow-500'
    return 'bg-red-500'
  }

  const getGlowColor = (progress) => {
    if (progress >= 80) return 'shadow-green-500/50'
    if (progress >= 50) return 'shadow-accent/50'
    if (progress >= 25) return 'shadow-yellow-500/50'
    return 'shadow-red-500/50'
  }

  return (
    <div className="group cursor-pointer hover:scale-[1.02] transition-transform duration-300">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className="text-2xl transform group-hover:scale-110 transition-transform duration-300">
            {objetivo.emoji}
          </span>
          <span className="font-medium text-white">{objetivo.titulo}</span>
        </div>
        <span className="text-sm font-bold text-accent px-2 py-1 bg-accent/10 rounded-md">
          {animatedProgress}%
        </span>
      </div>

      {/* Barra de progreso */}
      <div className="relative w-full bg-card rounded-full h-4 overflow-hidden shadow-inner">
        <div
          className={`h-full rounded-full transition-all duration-1000 ease-out ${getProgressColor(objetivo.progreso)} ${getGlowColor(objetivo.progreso)} shadow-lg`}
          style={{ width: `${width}%` }}
        >
          {/* Efecto de brillo */}
          <div className="h-full w-full bg-gradient-to-r from-transparent via-white/20 to-transparent animate-shimmer" />
        </div>

        {/* Marcadores cada 25% */}
        {[25, 50, 75].map((marker) => (
          <div
            key={marker}
            className="absolute top-0 bottom-0 w-px bg-border/30"
            style={{ left: `${marker}%` }}
          />
        ))}
      </div>

      {/* Valores */}
      <div className="flex justify-between mt-2 text-sm">
        <span className="text-text-secondary">
          <span className="font-semibold text-white">{objetivo.valor_actual.toLocaleString()}</span>
          {' '}actual
        </span>
        <span className="text-text-secondary">
          meta{' '}
          <span className="font-semibold text-white">{objetivo.valor_objetivo.toLocaleString()}</span>
        </span>
      </div>
    </div>
  )
}

export default function ObjetivosProgreso({ objetivos }) {
  if (!objetivos || objetivos.length === 0) return null

  return (
    <div>
      <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
        <span className="text-3xl">🎯</span>
        Progreso de Objetivos Clave
      </h2>
      <div className="bg-surface p-6 rounded-lg border border-border">
        <div className="space-y-6">
          {objetivos.map((objetivo, index) => (
            <div
              key={objetivo.id}
              style={{ animationDelay: `${index * 100}ms` }}
              className="animate-fadeIn"
            >
              <ProgressBar objetivo={objetivo} />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
