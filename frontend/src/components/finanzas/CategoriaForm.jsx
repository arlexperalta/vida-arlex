import React, { useState, useEffect } from 'react'

export default function CategoriaForm({ categoria, onSave, onCancel }) {
  const [formData, setFormData] = useState({
    nombre: '',
    tipo: 'gasto',
    icono: '',
    color: '#10b981'
  })

  useEffect(() => {
    if (categoria) {
      setFormData({
        nombre: categoria.nombre || '',
        tipo: categoria.tipo || 'gasto',
        icono: categoria.icono || '',
        color: categoria.color || '#10b981'
      })
    }
  }, [categoria])

  const handleSubmit = (e) => {
    e.preventDefault()
    onSave(formData)
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const handleTipoChange = (nuevoTipo) => {
    setFormData(prev => ({
      ...prev,
      tipo: nuevoTipo,
      // Cambiar color por defecto según tipo
      color: nuevoTipo === 'ingreso' ? '#10b981' : '#ef4444'
    }))
  }

  const coloresPredefinidos = [
    '#ef4444', // Rojo
    '#f59e0b', // Naranja
    '#eab308', // Amarillo
    '#22c55e', // Verde
    '#10b981', // Verde esmeralda
    '#06b6d4', // Cyan
    '#3b82f6', // Azul
    '#8b5cf6', // Violeta
    '#ec4899', // Rosa
    '#f97316', // Naranja oscuro
  ]

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-surface rounded-lg border border-border max-w-xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <h2 className="text-2xl font-bold mb-6">
            {categoria ? 'Editar Categoría' : 'Nueva Categoría'}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Tipo de Categoría */}
            <div>
              <label className="block text-sm font-medium mb-2">
                Tipo de Categoría *
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleTipoChange('ingreso')}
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
                  onClick={() => handleTipoChange('gasto')}
                  className={`px-4 py-3 rounded-lg border-2 transition-colors ${
                    formData.tipo === 'gasto'
                      ? 'border-red-500 bg-red-500/20 text-red-400'
                      : 'border-border bg-card hover:bg-card/80'
                  }`}
                >
                  ⬇️ Gasto
                </button>
              </div>
            </div>

            {/* Nombre */}
            <div>
              <label className="block text-sm font-medium mb-2">
                Nombre de la Categoría *
              </label>
              <input
                type="text"
                name="nombre"
                value={formData.nombre}
                onChange={handleChange}
                required
                maxLength={100}
                className="w-full px-3 py-2 bg-card rounded border border-border focus:border-accent focus:outline-none"
                placeholder="Ej: Comida, Transporte, Salario..."
              />
            </div>

            {/* Icono */}
            <div>
              <label className="block text-sm font-medium mb-2">
                Icono
              </label>
              <select
                name="icono"
                value={formData.icono}
                onChange={handleChange}
                className="w-full px-3 py-2 bg-card rounded border border-border focus:border-accent focus:outline-none text-lg"
              >
                <option value="">Sin icono</option>
                <optgroup label="💰 Dinero">
                  <option value="💰">💰 Bolsa de dinero</option>
                  <option value="💵">💵 Dólar</option>
                  <option value="💴">💴 Yen</option>
                  <option value="💶">💶 Euro</option>
                  <option value="💷">💷 Libra</option>
                  <option value="🪙">🪙 Moneda</option>
                  <option value="💳">💳 Tarjeta</option>
                  <option value="🏦">🏦 Banco</option>
                </optgroup>
                <optgroup label="🍔 Comida y Bebida">
                  <option value="🍔">🍔 Hamburguesa</option>
                  <option value="🍕">🍕 Pizza</option>
                  <option value="🍿">🍿 Palomitas</option>
                  <option value="🥗">🥗 Ensalada</option>
                  <option value="☕">☕ Café</option>
                  <option value="🍺">🍺 Cerveza</option>
                  <option value="🍷">🍷 Vino</option>
                  <option value="🍰">🍰 Pastel</option>
                </optgroup>
                <optgroup label="🚗 Transporte">
                  <option value="🚗">🚗 Auto</option>
                  <option value="🚕">🚕 Taxi</option>
                  <option value="🚌">🚌 Bus</option>
                  <option value="🚇">🚇 Metro</option>
                  <option value="✈️">✈️ Avión</option>
                  <option value="⛽">⛽ Gasolina</option>
                </optgroup>
                <optgroup label="🏠 Hogar">
                  <option value="🏠">🏠 Casa</option>
                  <option value="🔌">🔌 Electricidad</option>
                  <option value="💡">💡 Luz</option>
                  <option value="🚿">🚿 Agua</option>
                  <option value="🛋️">🛋️ Muebles</option>
                </optgroup>
                <optgroup label="💼 Trabajo y Educación">
                  <option value="💼">💼 Trabajo</option>
                  <option value="📚">📚 Libros</option>
                  <option value="🎓">🎓 Educación</option>
                  <option value="✏️">✏️ Útiles</option>
                  <option value="💻">💻 Computadora</option>
                </optgroup>
                <optgroup label="🎮 Entretenimiento">
                  <option value="🎮">🎮 Videojuegos</option>
                  <option value="🎬">🎬 Cine</option>
                  <option value="🎵">🎵 Música</option>
                  <option value="🎸">🎸 Instrumentos</option>
                  <option value="🎨">🎨 Arte</option>
                </optgroup>
                <optgroup label="👕 Ropa y Accesorios">
                  <option value="👕">👕 Ropa</option>
                  <option value="👟">👟 Zapatos</option>
                  <option value="👜">👜 Bolsos</option>
                  <option value="💄">💄 Cosméticos</option>
                </optgroup>
                <optgroup label="🏥 Salud">
                  <option value="🏥">🏥 Hospital</option>
                  <option value="💊">💊 Medicinas</option>
                  <option value="💉">💉 Vacunas</option>
                  <option value="🦷">🦷 Dentista</option>
                  <option value="👓">👓 Lentes</option>
                </optgroup>
                <optgroup label="🏆 Otros">
                  <option value="🏆">🏆 Premios</option>
                  <option value="🎁">🎁 Regalos</option>
                  <option value="💐">💐 Flores</option>
                  <option value="🐾">🐾 Mascotas</option>
                  <option value="📱">📱 Teléfono</option>
                  <option value="📺">📺 TV</option>
                  <option value="🎯">🎯 Objetivos</option>
                  <option value="⚡">⚡ Urgente</option>
                </optgroup>
              </select>
              <p className="text-xs text-text-secondary mt-1">
                Selecciona un icono para identificar fácilmente la categoría
              </p>
            </div>

            {/* Color */}
            <div>
              <label className="block text-sm font-medium mb-2">
                Color
              </label>

              {/* Selector de color con input */}
              <div className="flex gap-2 mb-3">
                <input
                  type="color"
                  name="color"
                  value={formData.color}
                  onChange={handleChange}
                  className="w-16 h-10 bg-card rounded border border-border cursor-pointer"
                />
                <input
                  type="text"
                  value={formData.color}
                  onChange={(e) => setFormData(prev => ({ ...prev, color: e.target.value }))}
                  className="flex-1 px-3 py-2 bg-card rounded border border-border focus:border-accent focus:outline-none"
                  placeholder="#10b981"
                />
              </div>

              {/* Colores predefinidos */}
              <div className="grid grid-cols-10 gap-2">
                {coloresPredefinidos.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setFormData(prev => ({ ...prev, color }))}
                    className={`w-8 h-8 rounded border-2 transition-all ${
                      formData.color === color ? 'border-white scale-110' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: color }}
                    title={color}
                  />
                ))}
              </div>
            </div>

            {/* Preview */}
            <div className="p-4 bg-card rounded border border-border">
              <p className="text-xs text-text-secondary mb-2">Vista previa:</p>
              <div className="flex items-center gap-2">
                <span className="text-2xl">{formData.icono || '📁'}</span>
                <span className="font-medium">{formData.nombre || 'Nombre de categoría'}</span>
                <div
                  className="w-4 h-4 rounded ml-auto"
                  style={{ backgroundColor: formData.color }}
                />
              </div>
            </div>

            {/* Botones */}
            <div className="flex gap-3 pt-4">
              <button
                type="submit"
                className="flex-1 px-6 py-3 bg-accent hover:bg-accent/80 rounded-lg font-medium transition-colors"
              >
                {categoria ? 'Guardar Cambios' : 'Crear Categoría'}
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
