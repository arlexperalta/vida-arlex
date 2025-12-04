import React from 'react'

const FiltrosProyectos = ({
  filtros,
  onFiltrosChange,
  etiquetasDisponibles = [],
  onLimpiarFiltros
}) => {
  const handleChange = (campo, valor) => {
    onFiltrosChange({ ...filtros, [campo]: valor })
  }

  const hayFiltrosActivos = () => {
    return filtros.buscar ||
           filtros.estado ||
           filtros.prioridad ||
           filtros.etiqueta ||
           filtros.orden !== 'fecha_desc'
  }

  return (
    <div className="bg-surface p-4 rounded-lg border border-border space-y-4">
      {/* Primera fila: Búsqueda y Ordenar */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Búsqueda */}
        <div>
          <label className="block text-sm font-medium mb-2">
            🔍 Buscar
          </label>
          <input
            type="text"
            placeholder="Buscar en nombre, descripción o notas..."
            value={filtros.buscar || ''}
            onChange={(e) => handleChange('buscar', e.target.value)}
            className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
          />
        </div>

        {/* Ordenar por */}
        <div>
          <label className="block text-sm font-medium mb-2">
            📊 Ordenar por
          </label>
          <select
            value={filtros.orden || 'fecha_desc'}
            onChange={(e) => handleChange('orden', e.target.value)}
            className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
          >
            <option value="fecha_desc">Fecha (más reciente)</option>
            <option value="fecha_asc">Fecha (más antigua)</option>
            <option value="nombre_asc">Nombre (A-Z)</option>
            <option value="nombre_desc">Nombre (Z-A)</option>
            <option value="prioridad">Prioridad (mayor a menor)</option>
            <option value="progreso">Progreso (mayor a menor)</option>
          </select>
        </div>
      </div>

      {/* Segunda fila: Filtros principales */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Estado */}
        <div>
          <label className="block text-sm font-medium mb-2">
            📌 Estado
          </label>
          <select
            value={filtros.estado || ''}
            onChange={(e) => handleChange('estado', e.target.value)}
            className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
          >
            <option value="">Todos</option>
            <option value="pendiente">Pendiente</option>
            <option value="en_progreso">En Progreso</option>
            <option value="completado">Completado</option>
            <option value="pausado">Pausado</option>
          </select>
        </div>

        {/* Prioridad */}
        <div>
          <label className="block text-sm font-medium mb-2">
            ⚡ Prioridad
          </label>
          <select
            value={filtros.prioridad || ''}
            onChange={(e) => handleChange('prioridad', e.target.value)}
            className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
          >
            <option value="">Todas</option>
            <option value="baja">Baja</option>
            <option value="media">Media</option>
            <option value="alta">Alta</option>
            <option value="urgente">Urgente</option>
          </select>
        </div>

        {/* Etiqueta */}
        <div>
          <label className="block text-sm font-medium mb-2">
            🏷️ Etiqueta
          </label>
          <select
            value={filtros.etiqueta || ''}
            onChange={(e) => handleChange('etiqueta', e.target.value)}
            className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
          >
            <option value="">Todas</option>
            {etiquetasDisponibles.map((etiqueta, index) => (
              <option key={index} value={etiqueta}>
                {etiqueta}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Botón para limpiar filtros */}
      {hayFiltrosActivos() && (
        <div className="flex justify-end">
          <button
            onClick={onLimpiarFiltros}
            className="px-4 py-2 text-sm bg-background hover:bg-surface-hover border border-border rounded-lg transition-colors"
          >
            🗑️ Limpiar filtros
          </button>
        </div>
      )}
    </div>
  )
}

export default FiltrosProyectos
