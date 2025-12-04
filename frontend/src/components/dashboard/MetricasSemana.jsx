import React from 'react'
import MetricCard from '../common/MetricCard'

export default function MetricasSemana({ metricas }) {
  if (!metricas) return null

  const stats = [
    {
      icon: '📈',
      label: 'Productividad',
      value: `${metricas.productividad}%`,
      isNumeric: true,
      trend: metricas.productividad > 70 ? 12 : metricas.productividad < 30 ? -8 : 0,
      sparklineData: [45, 55, 60, 50, 65, 70, metricas.productividad],
    },
    {
      icon: '😴',
      label: 'Sueño Promedio',
      value: `${metricas.promedio_sueno}h`,
      trend: metricas.promedio_sueno >= 7 ? 5 : -10,
      sparklineData: [6.5, 7, 6, 7.5, 7, 6.5, metricas.promedio_sueno],
    },
    {
      icon: '💪',
      label: 'Días de Ejercicio',
      value: `${metricas.dias_ejercicio}/5`,
      isNumeric: true,
      trend: metricas.dias_ejercicio >= 4 ? 20 : metricas.dias_ejercicio < 2 ? -15 : 0,
      sparklineData: [3, 4, 2, 5, 3, 4, metricas.dias_ejercicio],
    },
    {
      icon: '💸',
      label: 'Gastos Semanales',
      value: `$${metricas.gastos_totales}`,
      isNumeric: true,
      trend: metricas.gastos_totales > 500 ? -12 : 8,
      sparklineData: [200, 350, 400, 250, 300, 450, metricas.gastos_totales],
    },
    {
      icon: '📚',
      label: 'Tiempo de Lectura',
      value: `${metricas.tiempo_lectura} min`,
      isNumeric: true,
      trend: metricas.tiempo_lectura > 100 ? 18 : 0,
      sparklineData: [30, 45, 60, 40, 55, 70, metricas.tiempo_lectura],
    },
    {
      icon: '🎯',
      label: 'Progreso Objetivos',
      value: `${metricas.progreso_objetivos}%`,
      isNumeric: true,
      trend: metricas.progreso_objetivos > 50 ? 10 : -5,
      sparklineData: [10, 15, 18, 20, 22, 25, metricas.progreso_objetivos],
    },
  ]

  return (
    <div>
      <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
        <span className="text-3xl">📊</span>
        Métricas Semanales
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {stats.map((stat, index) => (
          <MetricCard
            key={index}
            icon={stat.icon}
            label={stat.label}
            value={stat.value}
            isNumeric={stat.isNumeric}
            trend={stat.trend}
            sparklineData={stat.sparklineData}
          />
        ))}
      </div>
    </div>
  )
}
