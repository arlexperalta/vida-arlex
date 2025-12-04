import React from 'react'

const FiltrosTransacciones = ({
  filtros,
  onFiltrosChange,
  cuentas,
  categorias,
  onLimpiarFiltros
}) => {
  const handleChange = (campo, valor) => {
    onFiltrosChange({ ...filtros, [campo]: valor })
  }

  const hayFiltrosActivos = () => {
    return filtros.busqueda ||
           filtros.tipo ||
           filtros.cuenta_id ||
           filtros.categoria_id ||
           filtros.moneda ||
           filtros.fecha_desde ||
           filtros.fecha_hasta ||
           filtros.orden !== 'fecha_desc'
  }

  return (
    <div className="bg-surface p-4 rounded-lg border border-border space-y-4">
      {/* Primera fila: Búsqueda y Ordenar */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Búsqueda */}
        <div>
          <label className="block text-sm font-medium mb-2">
            Buscar
          </label>
          <input
            type="text"
            placeholder="Buscar en descripción o notas..."
            value={filtros.busqueda || ''}
            onChange={(e) => handleChange('busqueda', e.target.value)}
            className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
          />
        </div>

        {/* Ordenar por */}
        <div>
          <label className="block text-sm font-medium mb-2">
            Ordenar por
          </label>
          <select
            value={filtros.orden || 'fecha_desc'}
            onChange={(e) => handleChange('orden', e.target.value)}
            className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
          >
            <option value="fecha_desc">Fecha (más reciente)</option>
            <option value="fecha_asc">Fecha (más antigua)</option>
            <option value="monto_desc">Monto (mayor a menor)</option>
            <option value="monto_asc">Monto (menor a mayor)</option>
          </select>
        </div>
      </div>

      {/* Segunda fila: Filtros principales */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Tipo */}
        <div>
          <label className="block text-sm font-medium mb-2">
            Tipo
          </label>
          <select
            value={filtros.tipo || ''}
            onChange={(e) => handleChange('tipo', e.target.value)}
            className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
          >
            <option value="">Todos</option>
            <option value="ingreso">Ingresos</option>
            <option value="gasto">Gastos</option>
            <option value="transferencia">Transferencias</option>
          </select>
        </div>

        {/* Cuenta */}
        <div>
          <label className="block text-sm font-medium mb-2">
            Cuenta
          </label>
          <select
            value={filtros.cuenta_id || ''}
            onChange={(e) => handleChange('cuenta_id', e.target.value)}
            className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
          >
            <option value="">Todas</option>
            {cuentas?.map(cuenta => (
              <option key={cuenta.id} value={cuenta.id}>
                {cuenta.icono} {cuenta.nombre}
              </option>
            ))}
          </select>
        </div>

        {/* Categoría */}
        <div>
          <label className="block text-sm font-medium mb-2">
            Categoría
          </label>
          <select
            value={filtros.categoria_id || ''}
            onChange={(e) => handleChange('categoria_id', e.target.value)}
            className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
          >
            <option value="">Todas</option>
            {categorias?.map(categoria => (
              <option key={categoria.id} value={categoria.id}>
                {categoria.icono} {categoria.nombre}
              </option>
            ))}
          </select>
        </div>

        {/* Moneda */}
        <div>
          <label className="block text-sm font-medium mb-2">
            Moneda
          </label>
          <select
            value={filtros.moneda || ''}
            onChange={(e) => handleChange('moneda', e.target.value)}
            className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
          >
            <option value="">Todas</option>
            <option value="usd">USD</option>
            <option value="bs">Bs</option>
          </select>
        </div>
      </div>

      {/* Tercera fila: Fechas */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Fecha desde */}
        <div>
          <label className="block text-sm font-medium mb-2">
            Desde
          </label>
          <input
            type="date"
            value={filtros.fecha_desde || ''}
            onChange={(e) => handleChange('fecha_desde', e.target.value)}
            className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
          />
        </div>

        {/* Fecha hasta */}
        <div>
          <label className="block text-sm font-medium mb-2">
            Hasta
          </label>
          <input
            type="date"
            value={filtros.fecha_hasta || ''}
            onChange={(e) => handleChange('fecha_hasta', e.target.value)}
            className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
          />
        </div>
      </div>

      {/* Botón para limpiar filtros */}
      {hayFiltrosActivos() && (
        <div className="flex justify-end">
          <button
            onClick={onLimpiarFiltros}
            className="px-4 py-2 text-sm bg-background hover:bg-surface-hover border border-border rounded-lg transition-colors"
          >
            Limpiar filtros
          </button>
        </div>
      )}
    </div>
  )
}

export default FiltrosTransacciones
