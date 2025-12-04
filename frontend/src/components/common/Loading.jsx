import React from 'react'

export default function Loading({ message = 'Cargando...' }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[400px]">
      <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-accent mb-4"></div>
      <p className="text-text-secondary">{message}</p>
    </div>
  )
}
