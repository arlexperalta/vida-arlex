import React from 'react'

const prioridadColors = {
  urgente: 'bg-red-500/20 text-red-400',
  alta: 'bg-orange-500/20 text-orange-400',
  media: 'bg-yellow-500/20 text-yellow-400',
  baja: 'bg-blue-500/20 text-blue-400',
}

export default function TareasPrioritarias({ tareas }) {
  if (!tareas || tareas.length === 0) {
    return (
      <div className="bg-surface p-6 rounded-lg border border-border">
        <h2 className="text-xl font-semibold mb-4">🎯 Tareas Prioritarias Hoy</h2>
        <p className="text-text-secondary">No tienes tareas prioritarias</p>
      </div>
    )
  }

  return (
    <div className="bg-surface p-6 rounded-lg border border-border">
      <h2 className="text-xl font-semibold mb-4">🎯 Tareas Prioritarias Hoy</h2>
      <div className="space-y-3">
        {tareas.map((tarea) => (
          <div
            key={tarea.id}
            className="p-3 bg-card rounded border border-border hover:border-accent transition-colors"
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <p className="font-medium text-text-primary">{tarea.nombre}</p>
                {tarea.proyecto && (
                  <p className="text-sm text-text-secondary mt-1">{tarea.proyecto}</p>
                )}
              </div>
              <span className={`px-2 py-1 rounded text-xs font-semibold ${prioridadColors[tarea.prioridad] || prioridadColors.media}`}>
                {tarea.prioridad.toUpperCase()}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
