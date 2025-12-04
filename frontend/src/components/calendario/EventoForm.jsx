import React, { useState, useEffect } from 'react'

export default function EventoForm({ evento, onSave, onCancel }) {
  const [formData, setFormData] = useState({
    titulo: '',
    descripcion: '',
    tipo: 'evento',
    fecha_inicio: '',
    fecha_fin: '',
    todo_el_dia: false,
    ubicacion: '',
    color: '#3b82f6',
    recordatorio_minutos: null,
    notas: ''
  })

  useEffect(() => {
    if (evento) {
      // Convertir fechas ISO a formato datetime-local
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
        titulo: evento.titulo || '',
        descripcion: evento.descripcion || '',
        tipo: evento.tipo || 'evento',
        fecha_inicio: formatearFecha(evento.fecha_inicio),
        fecha_fin: formatearFecha(evento.fecha_fin),
        todo_el_dia: evento.todo_el_dia || false,
        ubicacion: evento.ubicacion || '',
        color: evento.color || '#3b82f6',
        recordatorio_minutos: evento.recordatorio_minutos || null,
        notas: evento.notas || ''
      })
    }
  }, [evento])

  const handleSubmit = (e) => {
    e.preventDefault()

    // Convertir fechas de datetime-local a ISO
    const dataParaEnviar = {
      ...formData,
      fecha_inicio: new Date(formData.fecha_inicio).toISOString(),
      fecha_fin: new Date(formData.fecha_fin).toISOString(),
      recordatorio_minutos: formData.recordatorio_minutos ? parseInt(formData.recordatorio_minutos) : null
    }

    onSave(dataParaEnviar)
  }

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }))
  }

  // Autocompletar fecha_fin si se establece fecha_inicio
  const handleFechaInicioChange = (e) => {
    const fechaInicio = e.target.value
    setFormData(prev => {
      const nuevaData = { ...prev, fecha_inicio: fechaInicio }

      // Si no hay fecha_fin o es anterior a fecha_inicio, establecer fecha_fin 1 hora después
      if (!prev.fecha_fin || prev.fecha_fin <= fechaInicio) {
        const inicio = new Date(fechaInicio)
        inicio.setHours(inicio.getHours() + 1)
        const año = inicio.getFullYear()
        const mes = String(inicio.getMonth() + 1).padStart(2, '0')
        const dia = String(inicio.getDate()).padStart(2, '0')
        const hora = String(inicio.getHours()).padStart(2, '0')
        const minutos = String(inicio.getMinutes()).padStart(2, '0')
        nuevaData.fecha_fin = `${año}-${mes}-${dia}T${hora}:${minutos}`
      }

      return nuevaData
    })
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-surface rounded-lg border border-border max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <h2 className="text-2xl font-bold mb-6">
            {evento ? 'Editar Evento' : 'Nuevo Evento'}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Título */}
            <div>
              <label className="block text-sm font-medium mb-2">
                Título *
              </label>
              <input
                type="text"
                name="titulo"
                value={formData.titulo}
                onChange={handleChange}
                required
                className="w-full px-3 py-2 bg-card rounded border border-border focus:border-accent focus:outline-none"
                placeholder="Ej: Reunión con el equipo"
              />
            </div>

            {/* Tipo */}
            <div>
              <label className="block text-sm font-medium mb-2">
                Tipo de Evento
              </label>
              <select
                name="tipo"
                value={formData.tipo}
                onChange={handleChange}
                className="w-full px-3 py-2 bg-card rounded border border-border focus:border-accent focus:outline-none"
              >
                <option value="evento">Evento</option>
                <option value="tarea">Tarea</option>
                <option value="time_block">Time Block</option>
                <option value="recordatorio">Recordatorio</option>
              </select>
            </div>

            {/* Fechas */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  Fecha y Hora de Inicio *
                </label>
                <input
                  type="datetime-local"
                  name="fecha_inicio"
                  value={formData.fecha_inicio}
                  onChange={handleFechaInicioChange}
                  required
                  className="w-full px-3 py-2 bg-card rounded border border-border focus:border-accent focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Fecha y Hora de Fin *
                </label>
                <input
                  type="datetime-local"
                  name="fecha_fin"
                  value={formData.fecha_fin}
                  onChange={handleChange}
                  required
                  className="w-full px-3 py-2 bg-card rounded border border-border focus:border-accent focus:outline-none"
                />
              </div>
            </div>

            {/* Todo el día */}
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                name="todo_el_dia"
                checked={formData.todo_el_dia}
                onChange={handleChange}
                className="w-4 h-4"
              />
              <label className="text-sm font-medium">
                Evento de todo el día
              </label>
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
                placeholder="Describe el evento..."
              />
            </div>

            {/* Ubicación */}
            <div>
              <label className="block text-sm font-medium mb-2">
                Ubicación
              </label>
              <input
                type="text"
                name="ubicacion"
                value={formData.ubicacion}
                onChange={handleChange}
                className="w-full px-3 py-2 bg-card rounded border border-border focus:border-accent focus:outline-none"
                placeholder="Ej: Sala de reuniones"
              />
            </div>

            {/* Color y Recordatorio */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  Color
                </label>
                <div className="flex gap-2">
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
                    placeholder="#3b82f6"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Recordatorio (minutos antes)
                </label>
                <select
                  name="recordatorio_minutos"
                  value={formData.recordatorio_minutos || ''}
                  onChange={handleChange}
                  className="w-full px-3 py-2 bg-card rounded border border-border focus:border-accent focus:outline-none"
                >
                  <option value="">Sin recordatorio</option>
                  <option value="5">5 minutos antes</option>
                  <option value="15">15 minutos antes</option>
                  <option value="30">30 minutos antes</option>
                  <option value="60">1 hora antes</option>
                  <option value="1440">1 día antes</option>
                </select>
              </div>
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
                rows={2}
                className="w-full px-3 py-2 bg-card rounded border border-border focus:border-accent focus:outline-none"
                placeholder="Notas adicionales..."
              />
            </div>

            {/* Botones */}
            <div className="flex gap-3 pt-4">
              <button
                type="submit"
                className="flex-1 px-6 py-3 bg-accent hover:bg-accent/80 rounded-lg font-medium transition-colors"
              >
                {evento ? 'Guardar Cambios' : 'Crear Evento'}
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
