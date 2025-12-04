import React, { useState, useEffect } from 'react'

export default function ProyectoForm({ proyecto, onSave, onCancel }) {
  const [formData, setFormData] = useState({
    nombre: '',
    descripcion: '',
    estado: 'pendiente',
    prioridad: 'media',
    fecha_inicio: '',
    fecha_fin: '',
    progreso: 0,
    etiquetas: [],
    subtareas: []
  })

  const [nuevaSubtarea, setNuevaSubtarea] = useState('')
  const [nuevaEtiqueta, setNuevaEtiqueta] = useState('')

  useEffect(() => {
    if (proyecto) {
      setFormData({
        nombre: proyecto.nombre || '',
        descripcion: proyecto.descripcion || '',
        estado: proyecto.estado || 'pendiente',
        prioridad: proyecto.prioridad || 'media',
        fecha_inicio: proyecto.fecha_inicio || '',
        fecha_fin: proyecto.fecha_fin || '',
        progreso: proyecto.progreso || 0,
        etiquetas: proyecto.etiquetas || [],
        subtareas: proyecto.subtareas || []
      })
    }
  }, [proyecto])

  const handleSubmit = (e) => {
    e.preventDefault()
    onSave(formData)
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const agregarSubtarea = () => {
    if (!nuevaSubtarea.trim()) return

    setFormData(prev => ({
      ...prev,
      subtareas: [
        ...prev.subtareas,
        {
          nombre: nuevaSubtarea,
          completada: false,
          temp_id: Date.now() // ID temporal para subtareas nuevas
        }
      ]
    }))
    setNuevaSubtarea('')
  }

  const eliminarSubtarea = (index) => {
    setFormData(prev => ({
      ...prev,
      subtareas: prev.subtareas.filter((_, i) => i !== index)
    }))
  }

  const toggleSubtarea = (index) => {
    setFormData(prev => ({
      ...prev,
      subtareas: prev.subtareas.map((subtarea, i) =>
        i === index ? { ...subtarea, completada: !subtarea.completada } : subtarea
      )
    }))
  }

  const agregarEtiqueta = () => {
    if (!nuevaEtiqueta.trim()) return
    if (formData.etiquetas.includes(nuevaEtiqueta.trim())) return // Evitar duplicados

    setFormData(prev => ({
      ...prev,
      etiquetas: [...prev.etiquetas, nuevaEtiqueta.trim()]
    }))
    setNuevaEtiqueta('')
  }

  const eliminarEtiqueta = (etiqueta) => {
    setFormData(prev => ({
      ...prev,
      etiquetas: prev.etiquetas.filter(e => e !== etiqueta)
    }))
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-surface rounded-lg border border-border max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <h2 className="text-2xl font-bold mb-6">
            {proyecto ? 'Editar Proyecto' : 'Nuevo Proyecto'}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Nombre */}
            <div>
              <label className="block text-sm font-medium mb-2">
                Nombre del Proyecto *
              </label>
              <input
                type="text"
                name="nombre"
                value={formData.nombre}
                onChange={handleChange}
                required
                className="w-full px-3 py-2 bg-card rounded border border-border focus:border-accent focus:outline-none"
                placeholder="Ej: Implementar sistema de autenticación"
              />
            </div>

            {/* Descripción */}
            <div>
              <label className="block text-sm font-medium mb-2">
                Descripción
              </label>
              <textarea
                name="descripcion"
                value={formData.descripcion}
                onChange={handleChange}
                rows={3}
                className="w-full px-3 py-2 bg-card rounded border border-border focus:border-accent focus:outline-none"
                placeholder="Describe el proyecto..."
              />
            </div>

            {/* Estado y Prioridad */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  Estado
                </label>
                <select
                  name="estado"
                  value={formData.estado}
                  onChange={handleChange}
                  className="w-full px-3 py-2 bg-card rounded border border-border focus:border-accent focus:outline-none"
                >
                  <option value="pendiente">Pendiente</option>
                  <option value="en_progreso">En Progreso</option>
                  <option value="completado">Completado</option>
                  <option value="pausado">Pausado</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Prioridad
                </label>
                <select
                  name="prioridad"
                  value={formData.prioridad}
                  onChange={handleChange}
                  className="w-full px-3 py-2 bg-card rounded border border-border focus:border-accent focus:outline-none"
                >
                  <option value="baja">Baja</option>
                  <option value="media">Media</option>
                  <option value="alta">Alta</option>
                  <option value="urgente">Urgente</option>
                </select>
              </div>
            </div>

            {/* Fechas */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  Fecha de Inicio
                </label>
                <input
                  type="date"
                  name="fecha_inicio"
                  value={formData.fecha_inicio}
                  onChange={handleChange}
                  className="w-full px-3 py-2 bg-card rounded border border-border focus:border-accent focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Fecha de Fin
                </label>
                <input
                  type="date"
                  name="fecha_fin"
                  value={formData.fecha_fin}
                  onChange={handleChange}
                  className="w-full px-3 py-2 bg-card rounded border border-border focus:border-accent focus:outline-none"
                />
              </div>
            </div>

            {/* Progreso */}
            <div>
              <label className="block text-sm font-medium mb-2">
                Progreso: {formData.progreso}%
              </label>
              <input
                type="range"
                name="progreso"
                min="0"
                max="100"
                value={formData.progreso}
                onChange={handleChange}
                className="w-full"
              />
            </div>

            {/* Etiquetas */}
            <div>
              <label className="block text-sm font-medium mb-2">
                Etiquetas
              </label>

              <div className="flex gap-2 mb-3">
                <input
                  type="text"
                  value={nuevaEtiqueta}
                  onChange={(e) => setNuevaEtiqueta(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), agregarEtiqueta())}
                  placeholder="Nueva etiqueta..."
                  className="flex-1 px-3 py-2 bg-card rounded border border-border focus:border-accent focus:outline-none"
                />
                <button
                  type="button"
                  onClick={agregarEtiqueta}
                  className="px-4 py-2 bg-accent hover:bg-accent/80 rounded transition-colors"
                >
                  Agregar
                </button>
              </div>

              {formData.etiquetas.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {formData.etiquetas.map((etiqueta, index) => (
                    <span
                      key={index}
                      className="inline-flex items-center gap-1 px-3 py-1 bg-blue-500/20 text-blue-400 rounded-full text-sm"
                    >
                      {etiqueta}
                      <button
                        type="button"
                        onClick={() => eliminarEtiqueta(etiqueta)}
                        className="hover:text-blue-300"
                      >
                        ✕
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Subtareas */}
            <div>
              <label className="block text-sm font-medium mb-2">
                Subtareas
              </label>

              <div className="flex gap-2 mb-3">
                <input
                  type="text"
                  value={nuevaSubtarea}
                  onChange={(e) => setNuevaSubtarea(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), agregarSubtarea())}
                  placeholder="Nueva subtarea..."
                  className="flex-1 px-3 py-2 bg-card rounded border border-border focus:border-accent focus:outline-none"
                />
                <button
                  type="button"
                  onClick={agregarSubtarea}
                  className="px-4 py-2 bg-accent hover:bg-accent/80 rounded transition-colors"
                >
                  Agregar
                </button>
              </div>

              {formData.subtareas.length > 0 && (
                <div className="space-y-2 max-h-48 overflow-y-auto bg-card rounded border border-border p-3">
                  {formData.subtareas.map((subtarea, index) => (
                    <div key={subtarea.id || subtarea.temp_id || index} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={subtarea.completada}
                        onChange={() => toggleSubtarea(index)}
                        className="w-4 h-4"
                      />
                      <span className={`flex-1 ${subtarea.completada ? 'line-through text-text-secondary' : ''}`}>
                        {subtarea.nombre}
                      </span>
                      <button
                        type="button"
                        onClick={() => eliminarSubtarea(index)}
                        className="text-red-400 hover:text-red-300"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Botones */}
            <div className="flex gap-3 pt-4">
              <button
                type="submit"
                className="flex-1 px-6 py-3 bg-accent hover:bg-accent/80 rounded-lg font-medium transition-colors"
              >
                {proyecto ? 'Guardar Cambios' : 'Crear Proyecto'}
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
