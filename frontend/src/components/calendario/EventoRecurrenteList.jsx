import React, { useState, useEffect } from 'react'
import { calendarioAPI } from '../../services/api'
import Loading from '../common/Loading'
import EventoRecurrenteForm from './EventoRecurrenteForm'

const FrecuenciaIconos = {
  diaria: '📅',
  semanal: '📆',
  mensual: '🗓️',
  anual: '📖',
  personalizada: '⚙️'
}

const FrecuenciaNombres = {
  diaria: 'Diaria',
  semanal: 'Semanal',
  mensual: 'Mensual',
  anual: 'Anual',
  personalizada: 'Personalizada'
}

const TipoColores = {
  evento: 'bg-blue-500/20 text-blue-400',
  tarea: 'bg-green-500/20 text-green-400',
  time_block: 'bg-purple-500/20 text-purple-400',
  recordatorio: 'bg-yellow-500/20 text-yellow-400'
}

const EventoRecurrenteItem = ({ recurrente, onEditar, onEliminar, onGenerar, onToggleActivo }) => {
  const [generando, setGenerando] = useState(false)
  const [mensaje, setMensaje] = useState('')

  const formatFecha = (fecha) => {
    if (!fecha) return 'Sin límite'
    return new Date(fecha).toLocaleDateString('es-ES', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    })
  }

  const handleGenerar = async () => {
    if (!confirm('¿Generar las próximas ocurrencias de este evento? Se crearán los eventos individuales en el calendario.')) {
      return
    }

    setGenerando(true)
    setMensaje('')
    try {
      const resultado = await onGenerar(recurrente.id)
      setMensaje(`✓ ${resultado.mensaje}`)
      setTimeout(() => setMensaje(''), 3000)
    } catch (error) {
      setMensaje('✗ Error al generar ocurrencias')
      setTimeout(() => setMensaje(''), 3000)
    } finally {
      setGenerando(false)
    }
  }

  return (
    <div className={`bg-surface p-4 rounded-lg border transition-all ${
      recurrente.activo ? 'border-border hover:border-accent' : 'border-border/50 opacity-60'
    }`}>
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-2xl">
              {FrecuenciaIconos[recurrente.frecuencia] || '📅'}
            </span>
            <h3 className="font-semibold text-lg">
              {recurrente.titulo}
            </h3>
            <span className={`px-2 py-1 rounded text-xs ${TipoColores[recurrente.tipo]}`}>
              {recurrente.tipo}
            </span>
            {!recurrente.activo && (
              <span className="px-2 py-1 rounded text-xs bg-gray-500/20 text-gray-400">
                Inactivo
              </span>
            )}
          </div>

          <div className="text-sm text-text-secondary space-y-1 ml-8">
            <div className="flex items-center gap-2">
              <span className="font-medium">
                {FrecuenciaNombres[recurrente.frecuencia]}
              </span>
              {recurrente.intervalo > 1 && (
                <span>• Cada {recurrente.intervalo} {recurrente.frecuencia}s</span>
              )}
            </div>
            <div>
              📅 Desde: {formatFecha(recurrente.fecha_inicio)}
              {recurrente.fecha_fin && ` → Hasta: ${formatFecha(recurrente.fecha_fin)}`}
              {recurrente.num_ocurrencias && ` • ${recurrente.num_ocurrencias} ocurrencias`}
            </div>
            <div>
              📊 Ocurrencias creadas: <span className="font-medium">{recurrente.num_ocurrencias_creadas}</span>
            </div>
          </div>

          {mensaje && (
            <div className={`mt-2 ml-8 text-sm ${mensaje.startsWith('✓') ? 'text-green-400' : 'text-red-400'}`}>
              {mensaje}
            </div>
          )}
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => onToggleActivo(recurrente)}
            className={`px-3 py-1 rounded text-sm transition-colors ${
              recurrente.activo
                ? 'bg-yellow-500/20 hover:bg-yellow-500/30 text-yellow-400'
                : 'bg-green-500/20 hover:bg-green-500/30 text-green-400'
            }`}
            title={recurrente.activo ? 'Desactivar' : 'Activar'}
          >
            {recurrente.activo ? '⏸️' : '▶️'}
          </button>
          <button
            onClick={handleGenerar}
            disabled={generando || !recurrente.activo}
            className="px-3 py-1 bg-blue-500/20 hover:bg-blue-500/30 disabled:opacity-50 disabled:cursor-not-allowed rounded text-sm transition-colors"
            title="Generar ocurrencias"
          >
            {generando ? '⏳' : '🔄'}
          </button>
          <button
            onClick={() => onEditar(recurrente)}
            className="px-3 py-1 bg-purple-500/20 hover:bg-purple-500/30 rounded text-sm transition-colors"
            title="Editar"
          >
            ✏️
          </button>
          <button
            onClick={() => onEliminar(recurrente)}
            className="px-3 py-1 bg-red-500/20 hover:bg-red-500/30 rounded text-sm transition-colors"
            title="Eliminar"
          >
            🗑️
          </button>
        </div>
      </div>
    </div>
  )
}

export default function EventoRecurrenteList({ onClose, onActualizar }) {
  const [recurrentes, setRecurrentes] = useState([])
  const [loading, setLoading] = useState(true)
  const [filtroTipo, setFiltroTipo] = useState('')
  const [filtroActivo, setFiltroActivo] = useState(null)
  const [mostrarForm, setMostrarForm] = useState(false)
  const [recurrenteEditando, setRecurrenteEditando] = useState(null)

  useEffect(() => {
    cargarRecurrentes()
  }, [filtroTipo, filtroActivo])

  const cargarRecurrentes = async () => {
    try {
      setLoading(true)
      const params = {}
      if (filtroTipo) params.tipo = filtroTipo
      if (filtroActivo !== null) params.activo = filtroActivo

      const data = await calendarioAPI.getRecurrentes(params)
      setRecurrentes(data)
    } catch (error) {
      console.error('Error cargando eventos recurrentes:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleGuardar = async (formData) => {
    try {
      if (recurrenteEditando) {
        await calendarioAPI.updateRecurrente(recurrenteEditando.id, formData)
      } else {
        await calendarioAPI.createRecurrente(formData)
      }
      setMostrarForm(false)
      setRecurrenteEditando(null)
      await cargarRecurrentes()
      if (onActualizar) onActualizar()
    } catch (error) {
      console.error('Error guardando evento recurrente:', error)
      alert('Error al guardar el evento recurrente. Verifica los datos e intenta de nuevo.')
    }
  }

  const handleEliminar = async (recurrente) => {
    const eliminarOcurrencias = confirm(
      `¿Eliminar "${recurrente.titulo}"?\n\n` +
      `Este evento recurrente tiene ${recurrente.num_ocurrencias_creadas} ocurrencias creadas.\n` +
      `¿Deseas eliminar también todas las ocurrencias en el calendario?\n\n` +
      `Presiona "Aceptar" para eliminar TODO o "Cancelar" para solo eliminar la regla de recurrencia.`
    )

    if (eliminarOcurrencias === null) return // Usuario canceló

    try {
      await calendarioAPI.deleteRecurrente(recurrente.id, eliminarOcurrencias)
      await cargarRecurrentes()
      if (onActualizar) onActualizar()
    } catch (error) {
      console.error('Error eliminando evento recurrente:', error)
      alert('Error al eliminar el evento recurrente.')
    }
  }

  const handleGenerar = async (id) => {
    const resultado = await calendarioAPI.generarOcurrencias(id)
    await cargarRecurrentes()
    if (onActualizar) onActualizar()
    return resultado
  }

  const handleToggleActivo = async (recurrente) => {
    try {
      await calendarioAPI.updateRecurrente(recurrente.id, {
        activo: !recurrente.activo
      })
      await cargarRecurrentes()
    } catch (error) {
      console.error('Error actualizando estado:', error)
      alert('Error al actualizar el estado del evento recurrente.')
    }
  }

  const handleEditar = (recurrente) => {
    setRecurrenteEditando(recurrente)
    setMostrarForm(true)
  }

  if (loading && recurrentes.length === 0) {
    return <Loading message="Cargando eventos recurrentes..." />
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-40">
      <div className="bg-background rounded-lg border border-border max-w-6xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-border">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-2xl font-bold">⟳ Eventos Recurrentes</h2>
              <p className="text-text-secondary text-sm mt-1">
                Gestiona eventos que se repiten automáticamente
              </p>
            </div>
            <button
              onClick={onClose}
              className="text-text-secondary hover:text-text-primary text-2xl"
            >
              ✕
            </button>
          </div>

          {/* Filtros y Acciones */}
          <div className="flex flex-wrap gap-3 items-center">
            <select
              value={filtroTipo}
              onChange={(e) => setFiltroTipo(e.target.value)}
              className="px-3 py-2 bg-surface rounded border border-border"
            >
              <option value="">Todos los tipos</option>
              <option value="evento">Eventos</option>
              <option value="tarea">Tareas</option>
              <option value="time_block">Time Blocks</option>
              <option value="recordatorio">Recordatorios</option>
            </select>

            <select
              value={filtroActivo === null ? '' : filtroActivo ? 'true' : 'false'}
              onChange={(e) => setFiltroActivo(e.target.value === '' ? null : e.target.value === 'true')}
              className="px-3 py-2 bg-surface rounded border border-border"
            >
              <option value="">Todos los estados</option>
              <option value="true">Solo activos</option>
              <option value="false">Solo inactivos</option>
            </select>

            <div className="flex-1"></div>

            <button
              onClick={() => {
                setRecurrenteEditando(null)
                setMostrarForm(true)
              }}
              className="px-4 py-2 bg-accent hover:bg-accent/80 rounded transition-colors"
            >
              + Nuevo Evento Recurrente
            </button>
          </div>
        </div>

        {/* Lista */}
        <div className="flex-1 overflow-y-auto p-6">
          {recurrentes.length === 0 ? (
            <div className="text-center py-12 text-text-secondary">
              <div className="text-6xl mb-4">📅</div>
              <p className="text-lg mb-2">No hay eventos recurrentes</p>
              <p className="text-sm">
                Crea un evento recurrente para que se genere automáticamente en tu calendario
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {recurrentes.map((recurrente) => (
                <EventoRecurrenteItem
                  key={recurrente.id}
                  recurrente={recurrente}
                  onEditar={handleEditar}
                  onEliminar={handleEliminar}
                  onGenerar={handleGenerar}
                  onToggleActivo={handleToggleActivo}
                />
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-border bg-surface">
          <div className="flex items-center justify-between text-sm text-text-secondary">
            <div>
              <span className="font-medium">{recurrentes.length}</span> evento(s) recurrente(s)
            </div>
            <button
              onClick={onClose}
              className="px-4 py-2 bg-card hover:bg-card/80 rounded transition-colors"
            >
              Cerrar
            </button>
          </div>
        </div>
      </div>

      {/* Formulario Modal */}
      {mostrarForm && (
        <EventoRecurrenteForm
          eventoRecurrente={recurrenteEditando}
          onSave={handleGuardar}
          onCancel={() => {
            setMostrarForm(false)
            setRecurrenteEditando(null)
          }}
        />
      )}
    </div>
  )
}
