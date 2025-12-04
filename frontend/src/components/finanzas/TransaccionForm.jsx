import React, { useState, useEffect } from 'react'

export default function TransaccionForm({ transaccion, cuentas, categorias, onSave, onCancel }) {
  const [formData, setFormData] = useState({
    tipo: 'gasto',
    monto: '',
    moneda: 'usd',
    cuenta_id: '',
    cuenta_destino_id: '',
    categoria_id: '',
    descripcion: '',
    fecha: '',
    notas: '',
    foto_recibo: '',
    tasa_cambio: ''
  })
  const [previewImagen, setPreviewImagen] = useState(null)

  useEffect(() => {
    if (transaccion) {
      const formatearFecha = (fechaISO) => {
        if (!fechaISO) return ''
        const fecha = new Date(fechaISO)
        const año = fecha.getFullYear()
        const mes = String(fecha.getMonth() + 1).padStart(2, '0')
        const dia = String(fecha.getDate()).padStart(2, '0')
        const hora = String(fecha.getHours()).padStart(2, '0')
        const minutos = String(fecha.getMinutes()).padStart(2, '0')
        return `${año}-${mes}-${dia}T${hora}:${minutos}`
      }

      setFormData({
        tipo: transaccion.tipo || 'gasto',
        monto: transaccion.monto || '',
        moneda: transaccion.moneda || 'usd',
        cuenta_id: transaccion.cuenta_id || '',
        cuenta_destino_id: transaccion.cuenta_destino_id || '',
        categoria_id: transaccion.categoria_id || '',
        descripcion: transaccion.descripcion || '',
        fecha: formatearFecha(transaccion.fecha),
        notas: transaccion.notas || '',
        foto_recibo: transaccion.foto_recibo || '',
        tasa_cambio: transaccion.tasa_cambio || ''
      })

      // Establecer preview si hay foto
      if (transaccion.foto_recibo) {
        setPreviewImagen(transaccion.foto_recibo)
      }
    } else {
      // Valores por defecto para nueva transacción
      const ahora = new Date()
      const año = ahora.getFullYear()
      const mes = String(ahora.getMonth() + 1).padStart(2, '0')
      const dia = String(ahora.getDate()).padStart(2, '0')
      const hora = String(ahora.getHours()).padStart(2, '0')
      const minutos = String(ahora.getMinutes()).padStart(2, '0')

      setFormData(prev => ({
        ...prev,
        fecha: `${año}-${mes}-${dia}T${hora}:${minutos}`,
        cuenta_id: cuentas.length > 0 ? cuentas[0].id : ''
      }))
    }
  }, [transaccion, cuentas])

  const handleSubmit = (e) => {
    e.preventDefault()

    // Validaciones
    if (formData.tipo !== 'transferencia' && !formData.categoria_id) {
      alert('Debes seleccionar una categoría para ingresos y gastos')
      return
    }

    if (formData.tipo === 'transferencia' && !formData.cuenta_destino_id) {
      alert('Debes seleccionar una cuenta destino para transferencias')
      return
    }

    if (formData.tipo === 'transferencia' && formData.cuenta_id === formData.cuenta_destino_id) {
      alert('La cuenta origen y destino no pueden ser la misma')
      return
    }

    const dataParaEnviar = {
      tipo: formData.tipo,
      monto: parseFloat(formData.monto),
      moneda: formData.moneda,
      cuenta_id: formData.cuenta_id,
      descripcion: formData.descripcion,
      fecha: new Date(formData.fecha).toISOString(),
      notas: formData.notas || null,
      foto_recibo: formData.foto_recibo || null,
      tasa_cambio: formData.tasa_cambio ? parseFloat(formData.tasa_cambio) : null,
    }

    // Agregar campos según tipo
    if (formData.tipo === 'transferencia') {
      dataParaEnviar.cuenta_destino_id = formData.cuenta_destino_id
      dataParaEnviar.categoria_id = null
    } else {
      dataParaEnviar.categoria_id = formData.categoria_id
      dataParaEnviar.cuenta_destino_id = null
    }

    onSave(dataParaEnviar)
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const handleTipoChange = (e) => {
    const nuevoTipo = e.target.value
    setFormData(prev => ({
      ...prev,
      tipo: nuevoTipo,
      // Limpiar campos que no aplican
      categoria_id: nuevoTipo === 'transferencia' ? '' : prev.categoria_id,
      cuenta_destino_id: nuevoTipo !== 'transferencia' ? '' : prev.cuenta_destino_id
    }))
  }

  // Filtrar categorías según el tipo de transacción
  const categoriasFiltradas = categorias.filter(cat => {
    if (formData.tipo === 'ingreso') return cat.tipo === 'ingreso'
    if (formData.tipo === 'gasto') return cat.tipo === 'gasto'
    return false
  })

  const handleImagenChange = (e) => {
    const file = e.target.files[0]
    if (file) {
      // Validar que sea una imagen
      if (!file.type.startsWith('image/')) {
        alert('Por favor selecciona un archivo de imagen válido')
        return
      }

      // Validar tamaño máximo (5MB)
      if (file.size > 5 * 1024 * 1024) {
        alert('La imagen no debe superar los 5MB')
        return
      }

      // Convertir a base64
      const reader = new FileReader()
      reader.onloadend = () => {
        const base64String = reader.result
        setFormData(prev => ({
          ...prev,
          foto_recibo: base64String
        }))
        setPreviewImagen(base64String)
      }
      reader.readAsDataURL(file)
    }
  }

  const eliminarImagen = () => {
    setFormData(prev => ({
      ...prev,
      foto_recibo: ''
    }))
    setPreviewImagen(null)
  }

  const getColorTipo = (tipo) => {
    const colores = {
      ingreso: 'border-green-500',
      gasto: 'border-red-500',
      transferencia: 'border-blue-500'
    }
    return colores[tipo] || 'border-accent'
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className={`bg-surface rounded-lg border-2 ${getColorTipo(formData.tipo)} max-w-2xl w-full max-h-[90vh] overflow-y-auto`}>
        <div className="p-6">
          <h2 className="text-2xl font-bold mb-6">
            {transaccion ? 'Editar Transacción' : 'Nueva Transacción'}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Tipo de Transacción */}
            <div>
              <label className="block text-sm font-medium mb-2">
                Tipo de Transacción *
              </label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => handleTipoChange({ target: { value: 'ingreso' } })}
                  className={`px-4 py-3 rounded-lg border-2 transition-colors ${
                    formData.tipo === 'ingreso'
                      ? 'border-green-500 bg-green-500/20 text-green-400'
                      : 'border-border bg-card hover:bg-card/80'
                  }`}
                >
                  ⬆️ Ingreso
                </button>
                <button
                  type="button"
                  onClick={() => handleTipoChange({ target: { value: 'gasto' } })}
                  className={`px-4 py-3 rounded-lg border-2 transition-colors ${
                    formData.tipo === 'gasto'
                      ? 'border-red-500 bg-red-500/20 text-red-400'
                      : 'border-border bg-card hover:bg-card/80'
                  }`}
                >
                  ⬇️ Gasto
                </button>
                <button
                  type="button"
                  onClick={() => handleTipoChange({ target: { value: 'transferencia' } })}
                  className={`px-4 py-3 rounded-lg border-2 transition-colors ${
                    formData.tipo === 'transferencia'
                      ? 'border-blue-500 bg-blue-500/20 text-blue-400'
                      : 'border-border bg-card hover:bg-card/80'
                  }`}
                >
                  ↔️ Transferencia
                </button>
              </div>
            </div>

            {/* Monto y Moneda */}
            <div className="grid grid-cols-3 gap-4">
              <div className="col-span-2">
                <label className="block text-sm font-medium mb-2">
                  Monto *
                </label>
                <input
                  type="number"
                  name="monto"
                  value={formData.monto}
                  onChange={handleChange}
                  step="0.01"
                  min="0.01"
                  required
                  className="w-full px-3 py-2 bg-card rounded border border-border focus:border-accent focus:outline-none"
                  placeholder="0.00"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Moneda *
                </label>
                <select
                  name="moneda"
                  value={formData.moneda}
                  onChange={handleChange}
                  className="w-full px-3 py-2 bg-card rounded border border-border focus:border-accent focus:outline-none"
                >
                  <option value="usd">💵 USD</option>
                  <option value="bs">🪙 Bs</option>
                </select>
              </div>
            </div>

            {/* Cuenta Origen */}
            <div>
              <label className="block text-sm font-medium mb-2">
                {formData.tipo === 'transferencia' ? 'Cuenta Origen *' : 'Cuenta *'}
              </label>
              <select
                name="cuenta_id"
                value={formData.cuenta_id}
                onChange={handleChange}
                required
                className="w-full px-3 py-2 bg-card rounded border border-border focus:border-accent focus:outline-none"
              >
                <option value="">Seleccionar cuenta...</option>
                {cuentas.map((cuenta) => (
                  <option key={cuenta.id} value={cuenta.id}>
                    {cuenta.icono || '💰'} {cuenta.nombre} ({cuenta.moneda.toUpperCase()}) - {cuenta.moneda === 'usd' ? '$' : 'Bs.'} {cuenta.saldo_actual.toFixed(2)}
                  </option>
                ))}
              </select>
            </div>

            {/* Cuenta Destino (solo transferencias) */}
            {formData.tipo === 'transferencia' && (
              <div>
                <label className="block text-sm font-medium mb-2">
                  Cuenta Destino *
                </label>
                <select
                  name="cuenta_destino_id"
                  value={formData.cuenta_destino_id}
                  onChange={handleChange}
                  required
                  className="w-full px-3 py-2 bg-card rounded border border-border focus:border-accent focus:outline-none"
                >
                  <option value="">Seleccionar cuenta destino...</option>
                  {cuentas
                    .filter(c => c.id !== formData.cuenta_id)
                    .map((cuenta) => (
                      <option key={cuenta.id} value={cuenta.id}>
                        {cuenta.icono || '💰'} {cuenta.nombre} ({cuenta.moneda.toUpperCase()}) - {cuenta.moneda === 'usd' ? '$' : 'Bs.'} {cuenta.saldo_actual.toFixed(2)}
                      </option>
                    ))}
                </select>
              </div>
            )}

            {/* Categoría (solo ingresos y gastos) */}
            {formData.tipo !== 'transferencia' && (
              <div>
                <label className="block text-sm font-medium mb-2">
                  Categoría *
                </label>
                <select
                  name="categoria_id"
                  value={formData.categoria_id}
                  onChange={handleChange}
                  required
                  className="w-full px-3 py-2 bg-card rounded border border-border focus:border-accent focus:outline-none"
                >
                  <option value="">Seleccionar categoría...</option>
                  {categoriasFiltradas.map((categoria) => (
                    <option key={categoria.id} value={categoria.id}>
                      {categoria.icono || '📁'} {categoria.nombre}
                    </option>
                  ))}
                </select>
                {categoriasFiltradas.length === 0 && (
                  <p className="text-xs text-yellow-500 mt-1">
                    No hay categorías de {formData.tipo}. Debes crear una primero.
                  </p>
                )}
              </div>
            )}

            {/* Descripción */}
            <div>
              <label className="block text-sm font-medium mb-2">
                Descripción *
              </label>
              <input
                type="text"
                name="descripcion"
                value={formData.descripcion}
                onChange={handleChange}
                required
                maxLength={300}
                className="w-full px-3 py-2 bg-card rounded border border-border focus:border-accent focus:outline-none"
                placeholder="Ej: Pago de supermercado, Salario mensual..."
              />
            </div>

            {/* Fecha */}
            <div>
              <label className="block text-sm font-medium mb-2">
                Fecha y Hora *
              </label>
              <input
                type="datetime-local"
                name="fecha"
                value={formData.fecha}
                onChange={handleChange}
                required
                className="w-full px-3 py-2 bg-card rounded border border-border focus:border-accent focus:outline-none"
              />
            </div>

            {/* Tasa de Cambio */}
            <div>
              <label className="block text-sm font-medium mb-2">
                Tasa de Cambio (Bs/USD) - Opcional
              </label>
              <input
                type="number"
                name="tasa_cambio"
                value={formData.tasa_cambio}
                onChange={handleChange}
                step="0.01"
                min="0"
                className="w-full px-3 py-2 bg-card rounded border border-border focus:border-accent focus:outline-none"
                placeholder="Ej: 36.50"
              />
              <p className="text-xs text-text-secondary mt-1">
                Registra la tasa de cambio del momento para referencia
              </p>
            </div>

            {/* Foto del Recibo */}
            <div>
              <label className="block text-sm font-medium mb-2">
                Foto del Recibo - Opcional
              </label>
              {!previewImagen ? (
                <div className="flex items-center gap-3">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImagenChange}
                    className="hidden"
                    id="foto-recibo-input"
                  />
                  <label
                    htmlFor="foto-recibo-input"
                    className="px-4 py-2 bg-card hover:bg-card/80 rounded border border-border cursor-pointer transition-colors"
                  >
                    📷 Seleccionar Imagen
                  </label>
                  <span className="text-sm text-text-secondary">
                    JPG, PNG, GIF (Máx. 5MB)
                  </span>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="relative inline-block">
                    <img
                      src={previewImagen}
                      alt="Preview del recibo"
                      className="max-w-full h-48 object-contain rounded border border-border"
                    />
                    <button
                      type="button"
                      onClick={eliminarImagen}
                      className="absolute top-2 right-2 px-2 py-1 bg-red-500 hover:bg-red-600 rounded text-white text-sm"
                    >
                      ✕ Eliminar
                    </button>
                  </div>
                  <p className="text-xs text-text-secondary">
                    Haz clic en "Eliminar" para cambiar la imagen
                  </p>
                </div>
              )}
            </div>

            {/* Notas */}
            <div>
              <label className="block text-sm font-medium mb-2">
                Notas Adicionales
              </label>
              <textarea
                name="notas"
                value={formData.notas}
                onChange={handleChange}
                rows={3}
                className="w-full px-3 py-2 bg-card rounded border border-border focus:border-accent focus:outline-none"
                placeholder="Agrega detalles adicionales sobre esta transacción..."
              />
            </div>

            {/* Botones */}
            <div className="flex gap-3 pt-4">
              <button
                type="submit"
                className="flex-1 px-6 py-3 bg-accent hover:bg-accent/80 rounded-lg font-medium transition-colors"
              >
                {transaccion ? 'Guardar Cambios' : 'Registrar Transacción'}
              </button>
              <button
                type="button"
                onClick={onCancel}
                className="px-6 py-3 bg-card hover:bg-card/80 rounded-lg font-medium transition-colors"
              >
                Cancelar
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
