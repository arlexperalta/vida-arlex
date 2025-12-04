import React, { useState, useEffect } from 'react'
import {
  PieChart, Pie, Cell, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend
} from 'recharts'
import { proyectosAPI } from '../../services/api'

export default function GraficasProyectos() {
  const [loading, setLoading] = useState(true)
  const [datos, setDatos] = useState(null)

  useEffect(() => {
    cargarDatos()
  }, [])

  const cargarDatos = async () => {
    try {
      setLoading(true)
      const data = await proyectosAPI.getGraficas()
      setDatos(data)
    } catch (error) {
      console.error('Error cargando gráficas:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-accent"></div>
      </div>
    )
  }

  if (!datos) {
    return (
      <div className="text-center text-text-secondary py-8">
        No hay datos disponibles para mostrar
      </div>
    )
  }

  const RADIAN = Math.PI / 180
  const renderCustomizedLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }) => {
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5
    const x = cx + radius * Math.cos(-midAngle * RADIAN)
    const y = cy + radius * Math.sin(-midAngle * RADIAN)

    if (percent === 0) return null

    return (
      <text
        x={x}
        y={y}
        fill="white"
        textAnchor={x > cx ? 'start' : 'end'}
        dominantBaseline="central"
        className="text-xs font-semibold"
      >
        {`${(percent * 100).toFixed(0)}%`}
      </text>
    )
  }

  return (
    <div className="space-y-6">
      {/* Primera fila: Estado y Prioridad */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Gráfica de Estado */}
        <div className="bg-surface p-6 rounded-lg border border-border">
          <h3 className="text-lg font-semibold mb-4">Distribución por Estado</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={datos.por_estado}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={renderCustomizedLabel}
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
              >
                {datos.por_estado.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1F2937',
                  border: '1px solid #374151',
                  borderRadius: '0.5rem'
                }}
              />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Gráfica de Prioridad */}
        <div className="bg-surface p-6 rounded-lg border border-border">
          <h3 className="text-lg font-semibold mb-4">Distribución por Prioridad</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={datos.por_prioridad}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis
                dataKey="name"
                stroke="#9CA3AF"
                style={{ fontSize: '0.875rem' }}
              />
              <YAxis
                stroke="#9CA3AF"
                style={{ fontSize: '0.875rem' }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1F2937',
                  border: '1px solid #374151',
                  borderRadius: '0.5rem'
                }}
              />
              <Bar dataKey="cantidad" radius={[8, 8, 0, 0]}>
                {datos.por_prioridad.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Segunda fila: Progreso de Proyectos */}
      {datos.progreso_proyectos && datos.progreso_proyectos.length > 0 && (
        <div className="bg-surface p-6 rounded-lg border border-border">
          <h3 className="text-lg font-semibold mb-4">Progreso de Proyectos Activos (Top 10)</h3>
          <ResponsiveContainer width="100%" height={400}>
            <BarChart
              data={datos.progreso_proyectos}
              layout="vertical"
              margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis
                type="number"
                domain={[0, 100]}
                stroke="#9CA3AF"
                style={{ fontSize: '0.875rem' }}
              />
              <YAxis
                type="category"
                dataKey="nombre"
                width={200}
                stroke="#9CA3AF"
                style={{ fontSize: '0.75rem' }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1F2937',
                  border: '1px solid #374151',
                  borderRadius: '0.5rem'
                }}
                formatter={(value) => `${value}%`}
              />
              <Bar
                dataKey="progreso"
                fill="#8B5CF6"
                radius={[0, 8, 8, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Tercera fila: Etiquetas */}
      {datos.por_etiqueta && datos.por_etiqueta.length > 0 && (
        <div className="bg-surface p-6 rounded-lg border border-border">
          <h3 className="text-lg font-semibold mb-4">Etiquetas Más Usadas</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={datos.por_etiqueta}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis
                dataKey="name"
                stroke="#9CA3AF"
                style={{ fontSize: '0.875rem' }}
                angle={-45}
                textAnchor="end"
                height={100}
              />
              <YAxis
                stroke="#9CA3AF"
                style={{ fontSize: '0.875rem' }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1F2937',
                  border: '1px solid #374151',
                  borderRadius: '0.5rem'
                }}
              />
              <Bar
                dataKey="cantidad"
                fill="#3B82F6"
                radius={[8, 8, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Mensaje si no hay proyectos activos */}
      {(!datos.progreso_proyectos || datos.progreso_proyectos.length === 0) && (
        <div className="bg-surface p-6 rounded-lg border border-border text-center text-text-secondary">
          No hay proyectos activos en este momento
        </div>
      )}
    </div>
  )
}
