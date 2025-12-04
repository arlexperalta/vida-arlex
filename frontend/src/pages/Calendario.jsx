import React, { useState, useEffect } from 'react'
import { calendarioAPI } from '../services/api'
import Loading from '../components/common/Loading'
import EventoForm from '../components/calendario/EventoForm'
import EventoRecurrenteList from '../components/calendario/EventoRecurrenteList'

// Componente de Evento en lista
const EventoItem = ({ evento, onEditar, onEliminar, onCompletar }) => {
  const getColorByTipo = (tipo) => {
    const colors = {
      evento: 'bg-blue-500/20 text-blue-400',
      tarea: 'bg-green-500/20 text-green-400',
      time_block: 'bg-purple-500/20 text-purple-400',
      recordatorio: 'bg-yellow-500/20 text-yellow-400'
    }
    return colors[tipo] || 'bg-gray-500/20 text-gray-400'
  }

  const formatHora = (fecha) => {
    const d = new Date(fecha)
    return d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
  }

  const formatFecha = (fecha) => {
    const d = new Date(fecha)
    return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })
  }

  return (
    <div className="bg-surface p-4 rounded-lg border border-border hover:border-accent transition-colors">
      <div className="flex items-start justify-between mb-2">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <input
              type="checkbox"
              checked={evento.completado}
              onChange={() => onCompletar(evento.id, !evento.completado)}
              className="w-4 h-4"
            />
            <h3 className={`font-semibold ${evento.completado ? 'line-through text-text-secondary' : ''}`}>
              {evento.titulo}
            </h3>
            <span className={`px-2 py-1 rounded text-xs ${getColorByTipo(evento.tipo)}`}>
              {evento.tipo}
            </span>
          </div>
          <div className="text-sm text-text-secondary ml-6">
            {formatFecha(evento.fecha_inicio)} | {formatHora(evento.fecha_inicio)} - {formatHora(evento.fecha_fin)}
            {evento.ubicacion && <span> | 📍 {evento.ubicacion}</span>}
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => onEditar(evento)}
            className="px-3 py-1 bg-purple-500/20 hover:bg-purple-500/30 rounded text-sm"
          >
            ✏️
          </button>
          <button
            onClick={() => onEliminar(evento.id)}
            className="px-3 py-1 bg-red-500/20 hover:bg-red-500/30 rounded text-sm"
          >
            🗑️
          </button>
        </div>
      </div>
    </div>
  )
}

export default function Calendario() {
  const [eventos, setEventos] = useState([])
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [vista, setVista] = useState('mes') // mes, semana, lista
  const [fechaActual, setFechaActual] = useState(new Date())
  const [filtroTipo, setFiltroTipo] = useState('')
  const [mostrarForm, setMostrarForm] = useState(false)
  const [eventoEditando, setEventoEditando] = useState(null)
  const [mostrarRecurrentes, setMostrarRecurrentes] = useState(false)

  useEffect(() => {
    cargarDatos()
  }, [vista, fechaActual, filtroTipo])

  const cargarDatos = async () => {
    try {
      setLoading(true)
      const year = fechaActual.getFullYear()
      const month = fechaActual.getMonth() + 1

      let dataEventos
      if (vista === 'mes') {
        dataEventos = await calendarioAPI.getMes(year, month)
      } else {
        dataEventos = await calendarioAPI.getAll({
          tipo: filtroTipo || undefined
        })
      }

      const dataStats = await calendarioAPI.getStats()

      setEventos(dataEventos.eventos || [])
      setStats(dataStats)
    } catch (error) {
      console.error('Error cargando eventos:', error)
    } finally {
      setLoading(false)
    }
  }

  const cambiarMes = (direccion) => {
    const nuevaFecha = new Date(fechaActual)
    nuevaFecha.setMonth(nuevaFecha.getMonth() + direccion)
    setFechaActual(nuevaFecha)
  }

  const eliminarEvento = async (id) => {
    if (!confirm('¿Eliminar este evento?')) return
    try {
      await calendarioAPI.delete(id)
      await cargarDatos()
    } catch (error) {
      console.error('Error eliminando evento:', error)
    }
  }

  const completarEvento = async (id, completado) => {
    try {
      await calendarioAPI.completar(id, completado)
      await cargarDatos()
    } catch (error) {
      console.error('Error completando evento:', error)
    }
  }

  const guardarEvento = async (formData) => {
    try {
      if (eventoEditando) {
        // Actualizar evento existente
        await calendarioAPI.update(eventoEditando.id, formData)
      } else {
        // Crear nuevo evento
        await calendarioAPI.create(formData)
      }
      setMostrarForm(false)
      setEventoEditando(null)
      await cargarDatos()
    } catch (error) {
      console.error('Error guardando evento:', error)
      alert('Error al guardar el evento. Por favor, intenta de nuevo.')
    }
  }

  const editarEvento = (evento) => {
    setEventoEditando(evento)
    setMostrarForm(true)
  }

  if (loading && eventos.length === 0) return <Loading message="Cargando calendario..." />

  const nombreMes = fechaActual.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })

  return (
    <div className="bg-background text-text-primary p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">📅 Calendario</h1>
          <p className="text-text-secondary">Gestiona tus eventos y horarios</p>
        </div>

        {/* Stats */}
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
            <div className="bg-surface p-4 rounded-lg border border-border">
              <div className="text-2xl font-bold">{stats.total_eventos}</div>
              <div className="text-sm text-text-secondary">Total Eventos</div>
            </div>
            <div className="bg-surface p-4 rounded-lg border border-border">
              <div className="text-2xl font-bold text-blue-400">{stats.eventos_hoy}</div>
              <div className="text-sm text-text-secondary">Hoy</div>
            </div>
            <div className="bg-surface p-4 rounded-lg border border-border">
              <div className="text-2xl font-bold text-green-400">{stats.eventos_semana}</div>
              <div className="text-sm text-text-secondary">Esta Semana</div>
            </div>
            <div className="bg-surface p-4 rounded-lg border border-border">
              <div className="text-2xl font-bold text-purple-400">{stats.eventos_mes}</div>
              <div className="text-sm text-text-secondary">Este Mes</div>
            </div>
            <div className="bg-surface p-4 rounded-lg border border-border">
              <div className="text-2xl font-bold text-red-400">{stats.eventos_pendientes}</div>
              <div className="text-sm text-text-secondary">Pendientes</div>
            </div>
          </div>
        )}

        {/* Toolbar */}
        <div className="bg-surface p-4 rounded-lg border border-border mb-6">
          <div className="flex flex-wrap gap-4 items-center justify-between">
            <div className="flex gap-2">
              <button
                onClick={() => setVista('mes')}
                className={`px-4 py-2 rounded ${vista === 'mes' ? 'bg-accent' : 'bg-card'}`}
              >
                Mes
              </button>
              <button
                onClick={() => setVista('lista')}
                className={`px-4 py-2 rounded ${vista === 'lista' ? 'bg-accent' : 'bg-card'}`}
              >
                Lista
              </button>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => cambiarMes(-1)}
                className="px-3 py-2 bg-card hover:bg-card/80 rounded"
              >
                ←
              </button>
              <span className="font-semibold capitalize">{nombreMes}</span>
              <button
                onClick={() => cambiarMes(1)}
                className="px-3 py-2 bg-card hover:bg-card/80 rounded"
              >
                →
              </button>
              <button
                onClick={() => setFechaActual(new Date())}
                className="px-4 py-2 bg-accent/20 hover:bg-accent/30 rounded"
              >
                Hoy
              </button>
            </div>

            <div className="flex gap-2">
              <select
                value={filtroTipo}
                onChange={(e) => setFiltroTipo(e.target.value)}
                className="px-3 py-2 bg-card rounded border border-border"
              >
                <option value="">Todos los tipos</option>
                <option value="evento">Evento</option>
                <option value="tarea">Tarea</option>
                <option value="time_block">Time Block</option>
                <option value="recordatorio">Recordatorio</option>
              </select>

              <button
                onClick={() => setMostrarRecurrentes(true)}
                className="px-4 py-2 bg-purple-500/20 hover:bg-purple-500/30 text-purple-400 rounded transition-colors flex items-center gap-2"
                title="Gestionar eventos recurrentes"
              >
                ⟳ Recurrentes
              </button>

              <button
                onClick={() => {
                  setEventoEditando(null)
                  setMostrarForm(true)
                }}
                className="px-4 py-2 bg-accent hover:bg-accent/80 rounded transition-colors"
              >
                + Nuevo Evento
              </button>
            </div>
          </div>
        </div>

        {/* Vista Lista */}
        {vista === 'lista' && (
          <div className="space-y-3">
            {eventos.map((evento) => (
              <EventoItem
                key={evento.id}
                evento={evento}
                onEditar={editarEvento}
                onEliminar={eliminarEvento}
                onCompletar={completarEvento}
              />
            ))}
            {eventos.length === 0 && (
              <div className="text-center py-12 text-text-secondary">
                <p>No hay eventos para mostrar</p>
              </div>
            )}
          </div>
        )}

        {/* Vista Mes */}
        {vista === 'mes' && (
          <div className="bg-surface rounded-lg border border-border p-6">
            <div className="mb-4">
              <h2 className="text-xl font-bold capitalize mb-4">{nombreMes}</h2>
              <div className="text-text-secondary mb-4">
                {eventos.length} eventos este mes
              </div>
            </div>
            <div className="space-y-3">
              {eventos.map((evento) => (
                <EventoItem
                  key={evento.id}
                  evento={evento}
                  onEditar={editarEvento}
                  onEliminar={eliminarEvento}
                  onCompletar={completarEvento}
                />
              ))}
              {eventos.length === 0 && (
                <div className="text-center py-12 text-text-secondary">
                  <p>No hay eventos en {nombreMes}</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Formulario Modal */}
        {mostrarForm && (
          <EventoForm
            evento={eventoEditando}
            onSave={guardarEvento}
            onCancel={() => {
              setMostrarForm(false)
              setEventoEditando(null)
            }}
          />
        )}

        {/* Gestión de Eventos Recurrentes */}
        {mostrarRecurrentes && (
          <EventoRecurrenteList
            onClose={() => setMostrarRecurrentes(false)}
            onActualizar={cargarDatos}
          />
        )}
      </div>
    </div>
  )
}
