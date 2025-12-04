import React from 'react'

const tipoStyles = {
  sugerencia: 'bg-blue-500/10 border-blue-500/30',
  alerta: 'bg-yellow-500/10 border-yellow-500/30',
  felicitacion: 'bg-green-500/10 border-green-500/30',
}

export default function InsightsIA({ insights }) {
  if (!insights || insights.length === 0) return null

  return (
    <div className="bg-surface p-6 rounded-lg border border-border">
      <h2 className="text-xl font-semibold mb-4">🤖 Insights de IA</h2>
      <div className="space-y-3">
        {insights.map((insight, index) => (
          <div
            key={index}
            className={`p-4 rounded border ${tipoStyles[insight.tipo] || tipoStyles.sugerencia}`}
          >
            <div className="flex items-start gap-3">
              <div className="text-2xl flex-shrink-0">{insight.emoji}</div>
              <p className="text-text-primary">{insight.mensaje}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
