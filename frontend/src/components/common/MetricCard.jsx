import React from 'react'
import { useCountUp } from '../../hooks/useCountUp'

/**
 * Card de métrica mejorada con animaciones y hover effects
 */
export default function MetricCard({
  icon,
  label,
  value,
  trend,
  onClick,
  className = '',
  isNumeric = false,
  sparklineData = null
}) {
  // Si el valor es numérico, animar el conteo
  const numericValue = isNumeric ? parseFloat(String(value).replace(/[^0-9.-]/g, '')) : 0
  const animatedValue = isNumeric ? useCountUp(numericValue, 800) : value

  // Determinar color de tendencia
  const getTrendColor = () => {
    if (!trend) return ''
    if (trend > 0) return 'text-green-400'
    if (trend < 0) return 'text-red-400'
    return 'text-gray-400'
  }

  const getTrendIcon = () => {
    if (!trend) return ''
    if (trend > 0) return '↑'
    if (trend < 0) return '↓'
    return '→'
  }

  return (
    <div
      onClick={onClick}
      className={`
        group relative overflow-hidden
        bg-surface border border-border rounded-lg p-4
        transition-all duration-300 ease-out
        ${onClick ? 'cursor-pointer hover:border-accent hover:shadow-lg hover:shadow-accent/20' : ''}
        hover:-translate-y-1
        ${className}
      `}
    >
      {/* Gradient hover effect */}
      <div className="absolute inset-0 bg-gradient-to-br from-accent/0 via-accent/0 to-accent/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

      {/* Content */}
      <div className="relative z-10">
        {/* Icon */}
        <div className="text-3xl mb-2 transform group-hover:scale-110 transition-transform duration-300">
          {icon}
        </div>

        {/* Value */}
        <div className="text-2xl font-bold text-text-primary mb-1">
          {isNumeric ? animatedValue.toLocaleString() : value}
        </div>

        {/* Label and trend */}
        <div className="flex items-center justify-between">
          <div className="text-sm text-text-secondary">{label}</div>

          {trend !== undefined && trend !== null && (
            <div className={`text-xs font-semibold flex items-center gap-1 ${getTrendColor()}`}>
              <span>{getTrendIcon()}</span>
              <span>{Math.abs(trend)}%</span>
            </div>
          )}
        </div>

        {/* Mini sparkline (si hay datos) */}
        {sparklineData && sparklineData.length > 0 && (
          <div className="mt-3 h-8 flex items-end gap-0.5">
            {sparklineData.map((point, idx) => {
              const maxValue = Math.max(...sparklineData)
              const height = (point / maxValue) * 100
              return (
                <div
                  key={idx}
                  className="flex-1 bg-accent/30 group-hover:bg-accent/50 transition-all duration-300 rounded-sm"
                  style={{ height: `${height}%` }}
                />
              )
            })}
          </div>
        )}
      </div>

      {/* Click indicator */}
      {onClick && (
        <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <div className="text-accent text-xs">→</div>
        </div>
      )}
    </div>
  )
}
