import React from 'react'
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts'

// Gráfica de líneas: Ingresos vs Gastos por Mes
export const GraficaIngresosGastos = ({ datos }) => {
  if (!datos || datos.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-text-secondary">
        No hay datos disponibles
      </div>
    )
  }

  return (
    <div className="w-full h-80">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={datos}
          margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
          <XAxis
            dataKey="mes"
            stroke="#9ca3af"
            style={{ fontSize: '0.875rem' }}
          />
          <YAxis
            stroke="#9ca3af"
            style={{ fontSize: '0.875rem' }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#1f2937',
              border: '1px solid #374151',
              borderRadius: '0.5rem',
              color: '#f3f4f6'
            }}
            formatter={(value) => `$${value.toFixed(2)}`}
          />
          <Legend
            wrapperStyle={{ fontSize: '0.875rem' }}
          />
          <Line
            type="monotone"
            dataKey="ingresos_usd"
            stroke="#10b981"
            strokeWidth={2}
            name="Ingresos"
            dot={{ fill: '#10b981', r: 4 }}
            activeDot={{ r: 6 }}
          />
          <Line
            type="monotone"
            dataKey="gastos_usd"
            stroke="#ef4444"
            strokeWidth={2}
            name="Gastos"
            dot={{ fill: '#ef4444', r: 4 }}
            activeDot={{ r: 6 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

// Gráfica de barras: Balance Mensual
export const GraficaBalanceMensual = ({ datos }) => {
  if (!datos || datos.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-text-secondary">
        No hay datos disponibles
      </div>
    )
  }

  return (
    <div className="w-full h-80">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={datos}
          margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
          <XAxis
            dataKey="mes"
            stroke="#9ca3af"
            style={{ fontSize: '0.875rem' }}
          />
          <YAxis
            stroke="#9ca3af"
            style={{ fontSize: '0.875rem' }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#1f2937',
              border: '1px solid #374151',
              borderRadius: '0.5rem',
              color: '#f3f4f6'
            }}
            formatter={(value) => `$${value.toFixed(2)}`}
          />
          <Legend wrapperStyle={{ fontSize: '0.875rem' }} />
          <Bar
            dataKey="balance_usd"
            fill="#3b82f6"
            name="Balance"
            radius={[8, 8, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

// Gráfica de pastel: Gastos por Categoría
export const GraficaGastosPorCategoria = ({ datos }) => {
  if (!datos || datos.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-text-secondary">
        No hay gastos en este período
      </div>
    )
  }

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload
      const total = datos.reduce((sum, item) => sum + item.valor, 0)
      const porcentaje = ((data.valor / total) * 100).toFixed(1)

      return (
        <div className="bg-surface p-3 rounded-lg border border-border shadow-lg">
          <p className="font-semibold flex items-center gap-2">
            {data.icono && <span>{data.icono}</span>}
            {data.nombre}
          </p>
          <p className="text-sm text-text-secondary mt-1">
            ${data.valor.toFixed(2)} ({porcentaje}%)
          </p>
        </div>
      )
    }
    return null
  }

  const CustomLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }) => {
    const RADIAN = Math.PI / 180
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5
    const x = cx + radius * Math.cos(-midAngle * RADIAN)
    const y = cy + radius * Math.sin(-midAngle * RADIAN)

    if (percent < 0.05) return null // No mostrar etiqueta si es menos del 5%

    return (
      <text
        x={x}
        y={y}
        fill="white"
        textAnchor={x > cx ? 'start' : 'end'}
        dominantBaseline="central"
        style={{ fontSize: '0.875rem', fontWeight: 'bold' }}
      >
        {`${(percent * 100).toFixed(0)}%`}
      </text>
    )
  }

  return (
    <div className="w-full h-80">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={datos}
            dataKey="valor"
            nameKey="nombre"
            cx="50%"
            cy="50%"
            outerRadius={100}
            label={CustomLabel}
            labelLine={false}
          >
            {datos.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip content={<CustomTooltip />} />
        </PieChart>
      </ResponsiveContainer>

      {/* Leyenda personalizada */}
      <div className="mt-4 grid grid-cols-2 gap-2 max-h-32 overflow-y-auto">
        {datos.map((item, index) => (
          <div key={index} className="flex items-center gap-2 text-sm">
            <div
              className="w-3 h-3 rounded"
              style={{ backgroundColor: item.color }}
            />
            <span className="truncate">
              {item.icono && <span className="mr-1">{item.icono}</span>}
              {item.nombre}
            </span>
            <span className="ml-auto text-text-secondary">
              ${item.valor.toFixed(0)}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

// Gráfica de pastel: Ingresos por Categoría
export const GraficaIngresosPorCategoria = ({ datos }) => {
  if (!datos || datos.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-text-secondary">
        No hay ingresos en este período
      </div>
    )
  }

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload
      const total = datos.reduce((sum, item) => sum + item.valor, 0)
      const porcentaje = ((data.valor / total) * 100).toFixed(1)

      return (
        <div className="bg-surface p-3 rounded-lg border border-border shadow-lg">
          <p className="font-semibold flex items-center gap-2">
            {data.icono && <span>{data.icono}</span>}
            {data.nombre}
          </p>
          <p className="text-sm text-text-secondary mt-1">
            ${data.valor.toFixed(2)} ({porcentaje}%)
          </p>
        </div>
      )
    }
    return null
  }

  const CustomLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }) => {
    const RADIAN = Math.PI / 180
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5
    const x = cx + radius * Math.cos(-midAngle * RADIAN)
    const y = cy + radius * Math.sin(-midAngle * RADIAN)

    if (percent < 0.05) return null

    return (
      <text
        x={x}
        y={y}
        fill="white"
        textAnchor={x > cx ? 'start' : 'end'}
        dominantBaseline="central"
        style={{ fontSize: '0.875rem', fontWeight: 'bold' }}
      >
        {`${(percent * 100).toFixed(0)}%`}
      </text>
    )
  }

  return (
    <div className="w-full h-80">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={datos}
            dataKey="valor"
            nameKey="nombre"
            cx="50%"
            cy="50%"
            outerRadius={100}
            label={CustomLabel}
            labelLine={false}
          >
            {datos.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip content={<CustomTooltip />} />
        </PieChart>
      </ResponsiveContainer>

      {/* Leyenda personalizada */}
      <div className="mt-4 grid grid-cols-2 gap-2 max-h-32 overflow-y-auto">
        {datos.map((item, index) => (
          <div key={index} className="flex items-center gap-2 text-sm">
            <div
              className="w-3 h-3 rounded"
              style={{ backgroundColor: item.color }}
            />
            <span className="truncate">
              {item.icono && <span className="mr-1">{item.icono}</span>}
              {item.nombre}
            </span>
            <span className="ml-auto text-text-secondary">
              ${item.valor.toFixed(0)}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
