import React from 'react'
import MetricCard from '../common/MetricCard'

export default function ResumenDia({ metricas }) {
  if (!metricas) return null

  const stats = [
    {
      icon: '📅',
      label: 'Eventos Hoy',
      value: metricas.eventos_hoy,
      isNumeric: true,
      trend: metricas.eventos_hoy > 2 ? 15 : metricas.eventos_hoy === 0 ? -100 : 0,
      onClick: () => {/* Navigate to calendar */}
    },
    {
      icon: '💰',
      label: 'Balance Total',
      value: `$${metricas.balance_usd.toLocaleString()}`,
      isNumeric: true,
      trend: 5.2, // Esto debería venir del backend
      sparklineData: [1200, 1400, 1300, 1600, 1500, 1700, 1750], // Últimos 7 días
      onClick: () => {/* Navigate to finances */}
    },
    {
      icon: '✅',
      label: 'Hábitos Completados',
      value: `${metricas.habitos_completados}/${metricas.habitos_totales}`,
      trend: metricas.habitos_totales > 0
        ? ((metricas.habitos_completados / metricas.habitos_totales) * 100 - 60)
        : 0,
      sparklineData: [2, 3, 1, 4, 3, 2, metricas.habitos_completados], // Últimos 7 días
      onClick: () => {/* Navigate to habits */}
    },
    {
      icon: '🎯',
      label: 'Tareas Prioritarias',
      value: metricas.tareas_prioritarias,
      isNumeric: true,
      trend: metricas.tareas_prioritarias < 5 ? 10 : metricas.tareas_prioritarias > 10 ? -20 : 0,
      onClick: () => {/* Navigate to projects */}
    },
  ]

  return (
    <div>
      <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
        <span className="text-3xl">📊</span>
        Resumen del Día
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, index) => (
          <MetricCard
            key={index}
            icon={stat.icon}
            label={stat.label}
            value={stat.value}
            isNumeric={stat.isNumeric}
            trend={stat.trend}
            sparklineData={stat.sparklineData}
            onClick={stat.onClick}
          />
        ))}
      </div>
    </div>
  )
}
