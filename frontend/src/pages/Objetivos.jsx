import React, { useState, useEffect } from 'react'
import { objetivosAPI } from '../services/api'
import Loading from '../components/common/Loading'

const TIPOS = {
  financiero: { nombre: 'Financiero', icono: '💰', color: 'text-green-400' },
  salud: { nombre: 'Salud', icono: '🏥', color: 'text-red-400' },
  carrera: { nombre: 'Carrera', icono: '💼', color: 'text-blue-400' },
  educacion: { nombre: 'Educación', icono: '📚', color: 'text-purple-400' },
  personal: { nombre: 'Personal', icono: '⭐', color: 'text-yellow-400' },
  habito: { nombre: 'Hábito', icono: '🎯', color: 'text-pink-400' },
  proyecto: { nombre: 'Proyecto', icono: '📋', color: 'text-cyan-400' },
  otro: { nombre: 'Otro', icono: '📌', color: 'text-gray-400' }
}

const ESTADOS = {
  activo: { nombre: 'Activo', color: 'bg-green-500/20 text-green-400 border-green-500/30' },
  completado: { nombre: 'Completado', color: 'bg-blue-500/20 text-blue-400 border-blue-500/30' },
  pausado: { nombre: 'Pausado', color: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30' },
  cancelado: { nombre: 'Cancelado', color: 'bg-red-500/20 text-red-400 border-red-500/30' }
}

const UNIDADES = {
  numero: 'unidades',
  porcentaje: '%',
  dinero: '$',
  horas: 'hrs',
  dias: 'días',
  kilogramos: 'kg',
  kilometros: 'km',
  items: 'items',
  otro: ''
}

const ObjetivoCard = ({ objetivo, onUpdate, onDelete }) => {
  const [editandoProgreso, setEditandoProgreso] = useState(false)
  const [nuevoValor, setNuevoValor] = useState(objetivo.valor_actual)
  const tipo = TIPOS[objetivo.tipo] || TIPOS.otro
  const estado = ESTADOS[objetivo.estado]

  const handleActualizarProgreso = async () => {
    try {
      await onUpdate(objetivo.id, parseFloat(nuevoValor))
      setEditandoProgreso(false)
    } catch (error) {
      console.error('Error actualizando progreso:', error)
    }
  }

  const diasRestantes = objetivo.dias_restantes
  const progreso = objetivo.progreso_porcentaje

  return (
    <div className="bg-surface p-6 rounded-lg border border-border hover:border-accent/50 transition-all">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="text-3xl">{objetivo.icono || tipo.icono}</div>
          <div>
            <h3 className="text-xl font-bold">{objetivo.titulo}</h3>
            <p className="text-sm text-text-secondary">{tipo.nombre}</p>
          </div>
        </div>
        <span className={`px-3 py-1 rounded-full text-xs font-medium border ${estado.color}`}>
          {estado.nombre}
        </span>
      </div>

      {objetivo.descripcion && (
        <p className="text-text-secondary mb-4">{objetivo.descripcion}</p>
      )}

      {/* Barra de progreso */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium">Progreso</span>
          <span className="text-sm font-bold text-accent">{progreso.toFixed(1)}%</span>
        </div>
        <div className="w-full bg-card rounded-full h-3 overflow-hidden">
          <div
            className="bg-accent h-full transition-all duration-500 rounded-full"
            style={{ width: `${Math.min(progreso, 100)}%` }}
          />
        </div>
        <div className="flex items-center justify-between mt-2 text-sm text-text-secondary">
          <span>
            {objetivo.valor_actual} {UNIDADES[objetivo.unidad_medida]}
          </span>
          <span>
            Meta: {objetivo.valor_objetivo} {UNIDADES[objetivo.unidad_medida]}
          </span>
        </div>
      </div>

      {/* Actualizar progreso */}
      {objetivo.estado === 'activo' && (
        <div className="mb-4">
          {editandoProgreso ? (
            <div className="flex gap-2">
              <input
                type="number"
                value={nuevoValor}
                onChange={(e) => setNuevoValor(e.target.value)}
                className="flex-1 px-3 py-2 bg-card border border-border rounded"
                step="0.1"
                min="0"
              />
              <button
                onClick={handleActualizarProgreso}
                className="px-4 py-2 bg-accent hover:bg-accent/80 rounded transition-colors"
              >
                Guardar
              </button>
              <button
                onClick={() => {
                  setEditandoProgreso(false)
                  setNuevoValor(objetivo.valor_actual)
                }}
                className="px-4 py-2 bg-card hover:bg-card/80 rounded transition-colors"
              >
                Cancelar
              </button>
            </div>
          ) : (
            <button
              onClick={() => setEditandoProgreso(true)}
              className="w-full px-4 py-2 bg-card hover:bg-accent/20 rounded transition-colors text-sm font-medium"
            >
              📊 Actualizar Progreso
            </button>
          )}
        </div>
      )}

      {/* Información adicional */}
      <div className="flex items-center justify-between text-sm text-text-secondary pt-4 border-t border-border">
        <div>
          {diasRestantes !== null && (
            <span className={objetivo.esta_vencido ? 'text-red-400 font-bold' : ''}>
              {objetivo.esta_vencido
                ? '⚠️ Vencido'
                : diasRestantes === 0
                ? '🎯 Hoy'
                : `⏰ ${diasRestantes} días restantes`}
            </span>
          )}
          {diasRestantes === null && <span>Sin fecha límite</span>}
        </div>
        <button
          onClick={() => onDelete(objetivo.id)}
          className="text-red-400 hover:text-red-300 transition-colors"
        >
          🗑️
        </button>
      </div>
    </div>
  )
}

export default function Objetivos() {
  const [objetivos, setObjetivos] = useState([])
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [filtroTipo, setFiltroTipo] = useState('')
  const [filtroEstado, setFiltroEstado] = useState('activo')
  const [mostrarForm, setMostrarForm] = useState(false)

  useEffect(() => {
    cargarDatos()
  }, [filtroTipo, filtroEstado])

  const cargarDatos = async () => {
    try {
      setLoading(true)
      const params = { archivado: false }
      if (filtroTipo) params.tipo = filtroTipo
      if (filtroEstado) params.estado = filtroEstado

      const [dataObjetivos, dataStats] = await Promise.all([
        objetivosAPI.getAll(params),
        objetivosAPI.getStats()
      ])

      setObjetivos(dataObjetivos.objetivos || [])
      setStats(dataStats)
    } catch (error) {
      console.error('Error cargando objetivos:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleCrear = async () => {
    const titulo = prompt('Título del objetivo:')
    if (!titulo) return

    const valorObjetivo = prompt('Valor objetivo (número):')
    if (!valorObjetivo) return

    try {
      await objetivosAPI.create({
        titulo,
        valor_objetivo: parseFloat(valorObjetivo),
        tipo: 'personal',
        unidad_medida: 'numero'
      })
      await cargarDatos()
    } catch (error) {
      alert('Error al crear objetivo')
    }
  }

  const handleActualizarProgreso = async (id, nuevoValor) => {
    try {
      await objetivosAPI.actualizarProgreso(id, nuevoValor)
      await cargarDatos()
    } catch (error) {
      console.error('Error actualizando progreso:', error)
      throw error
    }
  }

  const handleEliminar = async (id) => {
    if (!confirm('¿Archivar este objetivo?')) return

    try {
      await objetivosAPI.delete(id)
      await cargarDatos()
    } catch (error) {
      alert('Error al archivar objetivo')
    }
  }

  if (loading && objetivos.length === 0) {
    return <Loading message="Cargando objetivos..." />
  }

  return (
    <div className="bg-background text-text-primary p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">🎯 Objetivos y Metas</h1>
          <p className="text-text-secondary">Define y alcanza tus metas personales</p>
        </div>

        {/* Stats */}
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
            <div className="bg-surface p-4 rounded-lg border border-border">
              <div className="text-2xl font-bold">{stats.total_objetivos}</div>
              <div className="text-sm text-text-secondary">Total</div>
            </div>
            <div className="bg-surface p-4 rounded-lg border border-border">
              <div className="text-2xl font-bold text-green-400">{stats.objetivos_activos}</div>
              <div className="text-sm text-text-secondary">Activos</div>
            </div>
            <div className="bg-surface p-4 rounded-lg border border-border">
              <div className="text-2xl font-bold text-blue-400">{stats.objetivos_completados}</div>
              <div className="text-sm text-text-secondary">Completados</div>
            </div>
            <div className="bg-surface p-4 rounded-lg border border-border">
              <div className="text-2xl font-bold text-accent">{stats.promedio_progreso.toFixed(1)}%</div>
              <div className="text-sm text-text-secondary">Progreso Promedio</div>
            </div>
            <div className="bg-surface p-4 rounded-lg border border-border">
              <div className="text-2xl font-bold text-orange-400">{stats.objetivos_proximos_vencer}</div>
              <div className="text-sm text-text-secondary">Próximos a vencer</div>
            </div>
          </div>
        )}

        {/* Toolbar */}
        <div className="bg-surface p-4 rounded-lg border border-border mb-6">
          <div className="flex flex-wrap gap-4 items-center justify-between">
            <div className="flex gap-2">
              <select
                value={filtroEstado}
                onChange={(e) => setFiltroEstado(e.target.value)}
                className="px-3 py-2 bg-card rounded border border-border"
              >
                <option value="">Todos los estados</option>
                {Object.entries(ESTADOS).map(([key, estado]) => (
                  <option key={key} value={key}>
                    {estado.nombre}
                  </option>
                ))}
              </select>

              <select
                value={filtroTipo}
                onChange={(e) => setFiltroTipo(e.target.value)}
                className="px-3 py-2 bg-card rounded border border-border"
              >
                <option value="">Todos los tipos</option>
                {Object.entries(TIPOS).map(([key, tipo]) => (
                  <option key={key} value={key}>
                    {tipo.icono} {tipo.nombre}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={handleCrear}
              className="px-4 py-2 bg-accent hover:bg-accent/80 rounded transition-colors"
            >
              + Nuevo Objetivo
            </button>
          </div>
        </div>

        {/* Lista de Objetivos */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {objetivos.length === 0 ? (
            <div className="col-span-full text-center py-12 text-text-secondary">
              <div className="text-6xl mb-4">🎯</div>
              <p className="text-lg mb-2">No tienes objetivos en esta categoría</p>
              <p className="text-sm">Crea tu primer objetivo para empezar</p>
            </div>
          ) : (
            objetivos.map((objetivo) => (
              <ObjetivoCard
                key={objetivo.id}
                objetivo={objetivo}
                onUpdate={handleActualizarProgreso}
                onDelete={handleEliminar}
              />
            ))
          )}
        </div>
      </div>
    </div>
  )
}
