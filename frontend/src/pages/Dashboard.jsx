import React, { useState, useEffect } from 'react'
import { dashboardAPI } from '../services/api'
import Loading from '../components/common/Loading'
import DashboardHeader from '../components/dashboard/DashboardHeader'
import ResumenDia from '../components/dashboard/ResumenDia'
import ProximoEvento from '../components/dashboard/ProximoEvento'
import TareasPrioritarias from '../components/dashboard/TareasPrioritarias'
import MetricasSemana from '../components/dashboard/MetricasSemana'
import InsightsIA from '../components/dashboard/InsightsIA'
import ObjetivosProgreso from '../components/dashboard/ObjetivosProgreso'
import HabitosHoy from '../components/dashboard/HabitosHoy'

export default function Dashboard() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    loadDashboard()
  }, [])

  const loadDashboard = async () => {
    try {
      setLoading(true)
      const dashboardData = await dashboardAPI.getSummary()
      setData(dashboardData)
      setError(null)
    } catch (err) {
      console.error('Error loading dashboard:', err)
      setError('Error al cargar el dashboard. Por favor, intenta de nuevo.')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return <Loading message="Cargando tu dashboard..." />
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background text-text-primary p-8">
        <div className="max-w-7xl mx-auto">
          <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-6 text-center">
            <h2 className="text-2xl font-bold mb-2">Error</h2>
            <p className="text-red-400">{error}</p>
            <button
              onClick={loadDashboard}
              className="mt-4 px-6 py-2 bg-accent hover:bg-accent/80 rounded-lg transition-colors"
            >
              Reintentar
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-background text-text-primary p-8">
        <div className="max-w-7xl mx-auto text-center">
          <p className="text-text-secondary">No hay datos disponibles</p>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-background text-text-primary p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <DashboardHeader data={data} />

        <div className="grid grid-cols-1 gap-6">
          {/* Resumen del día */}
          <ResumenDia metricas={data.metricas_dia} />

          {/* Próximo evento + Tareas */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ProximoEvento evento={data.proximo_evento} />
            <TareasPrioritarias tareas={data.tareas_prioritarias} />
          </div>

          {/* Hábitos de hoy + Insights */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <HabitosHoy />
            <InsightsIA insights={data.insights_ia} />
          </div>

          {/* Métricas semanales */}
          <MetricasSemana metricas={data.metricas_semana} />

          {/* Progreso de objetivos */}
          <ObjetivosProgreso objetivos={data.objetivos_clave} />
        </div>

        {/* Footer con última actualización */}
        <div className="mt-8 text-center text-sm text-text-secondary">
          <p>Última actualización: {new Date().toLocaleTimeString('es-ES')}</p>
          <button
            onClick={loadDashboard}
            className="mt-2 text-accent hover:text-accent/80 transition-colors"
          >
            🔄 Actualizar
          </button>
        </div>
      </div>
    </div>
  )
}
