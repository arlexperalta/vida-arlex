import React, { useState, useEffect } from 'react'

const DIAS_SEMANA = [
  { value: 0, label: 'Lun', nombre: 'Lunes' },
  { value: 1, label: 'Mar', nombre: 'Martes' },
  { value: 2, label: 'Mié', nombre: 'Miércoles' },
  { value: 3, label: 'Jue', nombre: 'Jueves' },
  { value: 4, label: 'Vie', nombre: 'Viernes' },
  { value: 5, label: 'Sáb', nombre: 'Sábado' },
  { value: 6, label: 'Dom', nombre: 'Domingo' }
]

export default function EventoRecurrenteForm({ eventoRecurrente, onSave, onCancel }) {
  const [formData, setFormData] = useState({
    titulo: '',
    descripcion: '',
    tipo: 'evento',
    frecuencia: 'semanal',
    intervalo: 1,
    dias_semana: [],
    dia_mes: null,
    fecha_inicio: '',
    fecha_fin: null,
    num_ocurrencias: null,
    hora_inicio: '09:00',
    hora_fin: '10:00',
    todo_el_dia: false,
    ubicacion: '',
    color: '#3b82f6',
    recordatorio_minutos: null,
    notas: '',
    proyecto_id: null,
    excepciones: [],
    activo: true
  })

  const [tipoFin, setTipoFin] = useState('nunca') // nunca, fecha, num_ocurrencias

  useEffect(() => {
    if (eventoRecurrente) {
      const formatearFecha = (fechaISO) => {
        if (!fechaISO) return ''
        const fecha = new Date(fechaISO)
        const año = fecha.getFullYear()
        const mes = String(fecha.getMonth() + 1).padStart(2, '0')
        const dia = String(fecha.getDate()).padStart(2, '0')
        return `${año}-${mes}-${dia}`
      }

      setFormData({
        titulo: eventoRecurrente.titulo || '',
        descripcion: eventoRecurrente.descripcion || '',
        tipo: eventoRecurrente.tipo || 'evento',
        frecuencia: eventoRecurrente.frecuencia || 'semanal',
        intervalo: eventoRecurrente.intervalo || 1,
        dias_semana: eventoRecurrente.dias_semana || [],
        dia_mes: eventoRecurrente.dia_mes || null,
        fecha_inicio: formatearFecha(eventoRecurrente.fecha_inicio),
        fecha_fin: eventoRecurrente.fecha_fin ? formatearFecha(eventoRecurrente.fecha_fin) : null,
        num_ocurrencias: eventoRecurrente.num_ocurrencias || null,
        hora_inicio: eventoRecurrente.hora_inicio || '09:00',
        hora_fin: eventoRecurrente.hora_fin || '10:00',
        todo_el_dia: eventoRecurrente.todo_el_dia || false,
        ubicacion: eventoRecurrente.ubicacion || '',
        color: eventoRecurrente.color || '#3b82f6',
        recordatorio_minutos: eventoRecurrente.recordatorio_minutos || null,
        notas: eventoRecurrente.notas || '',
        proyecto_id: eventoRecurrente.proyecto_id || null,
        excepciones: eventoRecurrente.excepciones || [],
        activo: eventoRecurrente.activo !== undefined ? eventoRecurrente.activo : true
      })

      // Determinar tipo de fin
      if (eventoRecurrente.fecha_fin) {
        setTipoFin('fecha')
      } else if (eventoRecurrente.num_ocurrencias) {
        setTipoFin('num_ocurrencias')
      } else {
        setTipoFin('nunca')
      }
    }
  }, [eventoRecurrente])

  const handleSubmit = (e) => {
    e.preventDefault()

    // Preparar datos según tipo de fin
    const dataParaEnviar = {
      ...formData,
      fecha_inicio: new Date(formData.fecha_inicio).toISOString(),
      fecha_fin: tipoFin === 'fecha' && formData.fecha_fin ? new Date(formData.fecha_fin).toISOString() : null,
      num_ocurrencias: tipoFin === 'num_ocurrencias' ? parseInt(formData.num_ocurrencias) : null,
      dia_mes: formData.dia_mes ? parseInt(formData.dia_mes) : null,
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

  const toggleDiaSemana = (dia) => {
    setFormData(prev => {
      const dias = prev.dias_semana.includes(dia)
        ? prev.dias_semana.filter(d => d !== dia)
        : [...prev.dias_semana, dia].sort()
      return { ...prev, dias_semana: dias }
    })
  }

  const getFrecuenciaDescripcion = () => {
    const { frecuencia, intervalo, dias_semana, dia_mes } = formData

    if (frecuencia === 'diaria') {
      return intervalo === 1 ? 'Todos los días' : `Cada ${intervalo} días`
    }

    if (frecuencia === 'semanal') {
      const diasSeleccionados = DIAS_SEMANA
        .filter(d => dias_semana.includes(d.value))
        .map(d => d.label)
        .join(', ')
      const cada = intervalo === 1 ? 'Cada' : `Cada ${intervalo}`
      return `${cada} semana${intervalo > 1 ? 's' : ''}${diasSeleccionados ? ': ' + diasSeleccionados : ''}`
    }

    if (frecuencia === 'mensual') {
      const cada = intervalo === 1 ? 'Cada mes' : `Cada ${intervalo} meses`
      const dia = dia_mes ? ` el día ${dia_mes}` : ''
      return `${cada}${dia}`
    }

    if (frecuencia === 'anual') {
      return intervalo === 1 ? 'Cada año' : `Cada ${intervalo} años`
    }

    return 'Personalizada'
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 overflow-y-auto">
      <div className="bg-surface rounded-lg border border-border max-w-3xl w-full max-h-[90vh] overflow-y-auto my-8">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold">
              {eventoRecurrente ? 'Editar Evento Recurrente' : 'Nuevo Evento Recurrente'}
            </h2>
            <button
              onClick={onCancel}
              className="text-text-secondary hover:text-text-primary"
            >
              ✕
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Título y Tipo */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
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
                  placeholder="Ej: Reunión de equipo"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Tipo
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
                rows={2}
                className="w-full px-3 py-2 bg-card rounded border border-border focus:border-accent focus:outline-none"
                placeholder="Describe el evento..."
              />
            </div>

            {/* Sección de Recurrencia */}
            <div className="border-t border-border pt-6">
              <h3 className="text-lg font-semibold mb-4">⟳ Patrón de Recurrencia</h3>

              {/* Frecuencia e Intervalo */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Frecuencia *
                  </label>
                  <select
                    name="frecuencia"
                    value={formData.frecuencia}
                    onChange={handleChange}
                    required
                    className="w-full px-3 py-2 bg-card rounded border border-border focus:border-accent focus:outline-none"
                  >
                    <option value="diaria">Diaria</option>
                    <option value="semanal">Semanal</option>
                    <option value="mensual">Mensual</option>
                    <option value="anual">Anual</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Cada cuántas unidades
                  </label>
                  <input
                    type="number"
                    name="intervalo"
                    value={formData.intervalo}
                    onChange={handleChange}
                    min="1"
                    max="100"
                    required
                    className="w-full px-3 py-2 bg-card rounded border border-border focus:border-accent focus:outline-none"
                  />
                </div>
              </div>

              {/* Días de la semana (solo para frecuencia semanal) */}
              {formData.frecuencia === 'semanal' && (
                <div className="mb-4">
                  <label className="block text-sm font-medium mb-2">
                    Días de la semana
                  </label>
                  <div className="flex gap-2 flex-wrap">
                    {DIAS_SEMANA.map((dia) => (
                      <button
                        key={dia.value}
                        type="button"
                        onClick={() => toggleDiaSemana(dia.value)}
                        className={`px-3 py-2 rounded text-sm transition-colors ${
                          formData.dias_semana.includes(dia.value)
                            ? 'bg-accent text-white'
                            : 'bg-card hover:bg-card/80'
                        }`}
                      >
                        {dia.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Día del mes (solo para frecuencia mensual) */}
              {formData.frecuencia === 'mensual' && (
                <div className="mb-4">
                  <label className="block text-sm font-medium mb-2">
                    Día del mes (1-31)
                  </label>
                  <input
                    type="number"
                    name="dia_mes"
                    value={formData.dia_mes || ''}
                    onChange={handleChange}
                    min="1"
                    max="31"
                    className="w-full px-3 py-2 bg-card rounded border border-border focus:border-accent focus:outline-none"
                    placeholder="Dejar vacío para usar el día de la fecha de inicio"
                  />
                </div>
              )}

              {/* Resumen del patrón */}
              <div className="bg-accent/10 border border-accent/30 rounded-lg p-3 mb-4">
                <div className="text-sm text-accent font-medium">
                  📅 Resumen: {getFrecuenciaDescripcion()}
                </div>
              </div>

              {/* Rango de fechas */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Fecha de inicio *
                  </label>
                  <input
                    type="date"
                    name="fecha_inicio"
                    value={formData.fecha_inicio}
                    onChange={handleChange}
                    required
                    className="w-full px-3 py-2 bg-card rounded border border-border focus:border-accent focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Termina
                  </label>
                  <select
                    value={tipoFin}
                    onChange={(e) => setTipoFin(e.target.value)}
                    className="w-full px-3 py-2 bg-card rounded border border-border focus:border-accent focus:outline-none"
                  >
                    <option value="nunca">Nunca</option>
                    <option value="fecha">En fecha específica</option>
                    <option value="num_ocurrencias">Después de N ocurrencias</option>
                  </select>
                </div>
              </div>

              {tipoFin === 'fecha' && (
                <div className="mb-4">
                  <label className="block text-sm font-medium mb-2">
                    Fecha de fin
                  </label>
                  <input
                    type="date"
                    name="fecha_fin"
                    value={formData.fecha_fin || ''}
                    onChange={handleChange}
                    min={formData.fecha_inicio}
                    className="w-full px-3 py-2 bg-card rounded border border-border focus:border-accent focus:outline-none"
                  />
                </div>
              )}

              {tipoFin === 'num_ocurrencias' && (
                <div className="mb-4">
                  <label className="block text-sm font-medium mb-2">
                    Número de ocurrencias
                  </label>
                  <input
                    type="number"
                    name="num_ocurrencias"
                    value={formData.num_ocurrencias || ''}
                    onChange={handleChange}
                    min="1"
                    max="365"
                    className="w-full px-3 py-2 bg-card rounded border border-border focus:border-accent focus:outline-none"
                    placeholder="Ej: 10"
                  />
                </div>
              )}
            </div>

            {/* Horarios */}
            <div className="border-t border-border pt-6">
              <h3 className="text-lg font-semibold mb-4">🕐 Horarios</h3>

              <div className="flex items-center gap-2 mb-4">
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

              {!formData.todo_el_dia && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Hora de inicio *
                    </label>
                    <input
                      type="time"
                      name="hora_inicio"
                      value={formData.hora_inicio}
                      onChange={handleChange}
                      required
                      className="w-full px-3 py-2 bg-card rounded border border-border focus:border-accent focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Hora de fin *
                    </label>
                    <input
                      type="time"
                      name="hora_fin"
                      value={formData.hora_fin}
                      onChange={handleChange}
                      required
                      className="w-full px-3 py-2 bg-card rounded border border-border focus:border-accent focus:outline-none"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Detalles adicionales */}
            <div className="border-t border-border pt-6">
              <h3 className="text-lg font-semibold mb-4">📍 Detalles</h3>

              <div className="space-y-4">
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
                      Recordatorio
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
                    Notas adicionales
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

                {/* Activo */}
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    name="activo"
                    checked={formData.activo}
                    onChange={handleChange}
                    className="w-4 h-4"
                  />
                  <label className="text-sm font-medium">
                    Recurrencia activa (si se desactiva, no se generarán nuevas ocurrencias)
                  </label>
                </div>
              </div>
            </div>

            {/* Botones */}
            <div className="flex gap-3 pt-4 border-t border-border">
              <button
                type="submit"
                className="flex-1 px-6 py-3 bg-accent hover:bg-accent/80 rounded-lg font-medium transition-colors"
              >
                {eventoRecurrente ? 'Guardar Cambios' : 'Crear Evento Recurrente'}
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
