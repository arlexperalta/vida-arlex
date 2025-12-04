import React from 'react'

export default function ProximoEvento({ evento }) {
  if (!evento) {
    return (
      <div className="bg-surface p-6 rounded-lg border border-border">
        <h2 className="text-xl font-semibold mb-4">⏰ Próximo Evento</h2>
        <p className="text-text-secondary">No tienes eventos próximos</p>
      </div>
    )
  }

  return (
    <div className="bg-surface p-6 rounded-lg border border-border">
      <h2 className="text-xl font-semibold mb-4">⏰ Próximo Evento</h2>
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-text-primary">{evento.titulo}</h3>
          <p className="text-text-secondary">{evento.tiempo_hasta}</p>
        </div>
        <div className="text-3xl">📞</div>
      </div>
    </div>
  )
}
