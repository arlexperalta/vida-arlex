import React from 'react'

export default function DashboardHeader({ data }) {
  if (!data) return null

  return (
    <div className="mb-8">
      <h1 className="text-3xl font-bold text-text-primary mb-2">
        🌅 Buenos días, {data.nombre_usuario}
      </h1>
      <p className="text-text-secondary">
        {data.dia_semana}, {new Date(data.fecha_actual).toLocaleDateString('es-ES', {
          day: 'numeric',
          month: 'long',
          year: 'numeric'
        })}
      </p>
      {data.ubicacion && (
        <p className="text-text-secondary">
          📍 {data.ubicacion} {data.clima && `- ${data.clima}`} {data.temperatura && data.temperatura}
        </p>
      )}
    </div>
  )
}
