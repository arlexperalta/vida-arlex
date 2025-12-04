import React, { useState, useEffect } from 'react'
import { proyectosAPI } from '../services/api'
import Loading from '../components/common/Loading'
import ProyectoForm from '../components/proyectos/ProyectoForm'
import FiltrosProyectos from '../components/proyectos/FiltrosProyectos'
import GraficasProyectos from '../components/proyectos/GraficasProyectos'
import ProductividadDashboard from '../components/proyectos/ProductividadDashboard'
import GanttChart from '../components/proyectos/GanttChart'
import DependenciasManager from '../components/proyectos/DependenciasManager'
import AdjuntosNotas from '../components/proyectos/AdjuntosNotas'

// Badges de estado y prioridad
const EstadoBadge = ({ estado }) => {
  const colors = {
    pendiente: 'bg-gray-500/20 text-gray-300',
    en_progreso: 'bg-blue-500/20 text-blue-400',
    completado: 'bg-green-500/20 text-green-400',
    pausado: 'bg-yellow-500/20 text-yellow-400'
  }
  return <span className={`px-2 py-1 rounded text-xs ${colors[estado]}`}>{estado.replace('_', ' ')}</span>
}

const PrioridadBadge = ({ prioridad }) => {
  const colors = {
    baja: 'bg-blue-500/20 text-blue-400',
    media: 'bg-yellow-500/20 text-yellow-400',
    alta: 'bg-orange-500/20 text-orange-400',
    urgente: 'bg-red-500/20 text-red-400'
  }
  return <span className={`px-2 py-1 rounded text-xs font-semibold ${colors[prioridad]}`}>{prioridad.toUpperCase()}</span>
}

export default function Proyectos() {
  const [proyectos, setProyectos] = useState([])
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [filtros, setFiltros] = useState({
    buscar: '',
    estado: '',
    prioridad: '',
    etiqueta: '',
    orden: 'fecha_desc'
  })
  const [mostrarFiltros, setMostrarFiltros] = useState(false)
  const [mostrarGraficas, setMostrarGraficas] = useState(false)
  const [vista, setVista] = useState('grid') // grid, list, productividad, gantt, dependencias, adjuntos
  const [mostrarForm, setMostrarForm] = useState(false)
  const [proyectoEditando, setProyectoEditando] = useState(null)
  const [proyectoSeleccionado, setProyectoSeleccionado] = useState(null) // Para Gantt, Dependencias, Adjuntos/Notas
  const [etiquetasDisponibles, setEtiquetasDisponibles] = useState([])

  useEffect(() => {
    cargarDatos()
  }, [filtros])

  const cargarDatos = async () => {
    try {
      setLoading(true)

      // Construir parámetros desde el objeto filtros
      const params = {}
      if (filtros.estado) params.estado = filtros.estado
      if (filtros.prioridad) params.prioridad = filtros.prioridad
      if (filtros.buscar) params.buscar = filtros.buscar
      if (filtros.etiqueta) params.etiqueta = filtros.etiqueta
      if (filtros.orden) params.orden = filtros.orden

      const [dataProyectos, dataStats] = await Promise.all([
        proyectosAPI.getAll(params),
        proyectosAPI.getStats()
      ])

      setProyectos(dataProyectos.proyectos || [])
      setStats(dataStats)

      // Extraer etiquetas únicas de todos los proyectos
      const todasEtiquetas = new Set()
      dataProyectos.proyectos?.forEach(proyecto => {
        if (proyecto.etiquetas && Array.isArray(proyecto.etiquetas)) {
          proyecto.etiquetas.forEach(etiqueta => todasEtiquetas.add(etiqueta))
        }
      })
      setEtiquetasDisponibles(Array.from(todasEtiquetas).sort())
    } catch (error) {
      console.error('Error cargando proyectos:', error)
    } finally {
      setLoading(false)
    }
  }

  const eliminarProyecto = async (id) => {
    if (!confirm('¿Eliminar este proyecto y todas sus subtareas?')) return
    try {
      await proyectosAPI.delete(id)
      await cargarDatos()
    } catch (error) {
      console.error('Error eliminando proyecto:', error)
    }
  }

  const cambiarEstado = async (id, estado) => {
    try {
      await proyectosAPI.updateEstado(id, estado)
      await cargarDatos()
    } catch (error) {
      console.error('Error cambiando estado:', error)
    }
  }

  const guardarProyecto = async (formData) => {
    try {
      let proyectoId

      if (proyectoEditando) {
        // Actualizar proyecto existente
        await proyectosAPI.update(proyectoEditando.id, formData)
        proyectoId = proyectoEditando.id
      } else {
        // Crear nuevo proyecto
        const nuevoProyecto = await proyectosAPI.create(formData)
        proyectoId = nuevoProyecto.id
      }

      // Crear subtareas si hay alguna nueva
      if (formData.subtareas && formData.subtareas.length > 0) {
        for (const subtarea of formData.subtareas) {
          // Solo crear subtareas que no tienen ID (son nuevas)
          if (!subtarea.id && subtarea.temp_id) {
            await proyectosAPI.createSubtarea(proyectoId, {
              nombre: subtarea.nombre,
              completada: subtarea.completada || false
            })
          }
        }
      }

      setMostrarForm(false)
      setProyectoEditando(null)
      await cargarDatos()
    } catch (error) {
      console.error('Error guardando proyecto:', error)
      alert('Error al guardar el proyecto. Por favor, intenta de nuevo.')
    }
  }

  const editarProyecto = (proyecto) => {
    setProyectoEditando(proyecto)
    setMostrarForm(true)
  }

  const limpiarFiltros = () => {
    setFiltros({
      buscar: '',
      estado: '',
      prioridad: '',
      etiqueta: '',
      orden: 'fecha_desc'
    })
  }

  const exportarCSV = async () => {
    try {
      // Construir los mismos parámetros que se usan para la lista
      const params = {}
      if (filtros.estado) params.estado = filtros.estado
      if (filtros.prioridad) params.prioridad = filtros.prioridad
      if (filtros.buscar) params.buscar = filtros.buscar
      if (filtros.etiqueta) params.etiqueta = filtros.etiqueta
      if (filtros.orden) params.orden = filtros.orden

      const blob = await proyectosAPI.exportarCSV(params)

      // Crear URL temporal y descargar
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `proyectos_${new Date().toISOString().split('T')[0]}.csv`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
    } catch (error) {
      console.error('Error exportando proyectos:', error)
      alert('Error al exportar proyectos. Por favor, intenta de nuevo.')
    }
  }

  if (loading && proyectos.length === 0) return <Loading message="Cargando proyectos..." />

  return (
    <div className="bg-background text-text-primary p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">📋 Proyectos</h1>
          <p className="text-text-secondary">Gestiona tus proyectos y tareas</p>
        </div>

        {/* Stats */}
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
            <div className="bg-surface p-4 rounded-lg border border-border">
              <div className="text-2xl font-bold">{stats.total}</div>
              <div className="text-sm text-text-secondary">Total</div>
            </div>
            <div className="bg-surface p-4 rounded-lg border border-border">
              <div className="text-2xl font-bold text-gray-400">{stats.pendientes}</div>
              <div className="text-sm text-text-secondary">Pendientes</div>
            </div>
            <div className="bg-surface p-4 rounded-lg border border-border">
              <div className="text-2xl font-bold text-blue-400">{stats.en_progreso}</div>
              <div className="text-sm text-text-secondary">En Progreso</div>
            </div>
            <div className="bg-surface p-4 rounded-lg border border-border">
              <div className="text-2xl font-bold text-green-400">{stats.completados}</div>
              <div className="text-sm text-text-secondary">Completados</div>
            </div>
            <div className="bg-surface p-4 rounded-lg border border-border">
              <div className="text-2xl font-bold text-accent">{stats.progreso_promedio}%</div>
              <div className="text-sm text-text-secondary">Progreso</div>
            </div>
          </div>
        )}

        {/* Tabs de Navegación */}
        <div className="bg-surface rounded-lg border border-border mb-6">
          <div className="flex items-center overflow-x-auto border-b border-border">
            <button
              onClick={() => setVista('grid')}
              className={`px-6 py-3 font-medium transition-colors whitespace-nowrap ${
                vista === 'grid' ? 'border-b-2 border-accent text-accent' : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              📋 Proyectos
            </button>
            <button
              onClick={() => setVista('productividad')}
              className={`px-6 py-3 font-medium transition-colors whitespace-nowrap ${
                vista === 'productividad' ? 'border-b-2 border-accent text-accent' : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              📊 Productividad
            </button>
            <button
              onClick={() => {
                if (proyectos.length > 0) {
                  setProyectoSeleccionado(proyectos[0].id);
                  setVista('gantt');
                } else {
                  alert('Crea un proyecto primero para ver el diagrama de Gantt');
                }
              }}
              className={`px-6 py-3 font-medium transition-colors whitespace-nowrap ${
                vista === 'gantt' ? 'border-b-2 border-accent text-accent' : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              📅 Gantt
            </button>
            <button
              onClick={() => {
                if (proyectos.length > 0) {
                  setProyectoSeleccionado(proyectos[0].id);
                  setVista('dependencias');
                } else {
                  alert('Crea un proyecto primero para gestionar dependencias');
                }
              }}
              className={`px-6 py-3 font-medium transition-colors whitespace-nowrap ${
                vista === 'dependencias' ? 'border-b-2 border-accent text-accent' : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              🔗 Dependencias
            </button>
            <button
              onClick={() => {
                if (proyectos.length > 0) {
                  setProyectoSeleccionado(proyectos[0].id);
                  setVista('adjuntos');
                } else {
                  alert('Crea un proyecto primero para gestionar adjuntos y notas');
                }
              }}
              className={`px-6 py-3 font-medium transition-colors whitespace-nowrap ${
                vista === 'adjuntos' ? 'border-b-2 border-accent text-accent' : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              📎 Adjuntos & Notas
            </button>
          </div>

          {/* Toolbar - Solo visible en vista de proyectos */}
          {vista === 'grid' && (
            <div className="p-4">
              <div className="flex flex-wrap gap-4 items-center justify-between">
                <div className="flex gap-2 items-center flex-wrap">
                  <button
                    onClick={() => setMostrarFiltros(!mostrarFiltros)}
                    className={`px-4 py-2 rounded ${mostrarFiltros ? 'bg-blue-500/20 text-blue-400' : 'bg-card'}`}
                  >
                    {mostrarFiltros ? '🔼 Ocultar Filtros' : '🔽 Mostrar Filtros'}
                  </button>

                  <button
                    onClick={() => setMostrarGraficas(!mostrarGraficas)}
                    className={`px-4 py-2 rounded ${mostrarGraficas ? 'bg-purple-500/20 text-purple-400' : 'bg-card'}`}
                  >
                    {mostrarGraficas ? '📊 Ocultar Gráficas' : '📊 Ver Gráficas'}
                  </button>

                  <div className="text-sm text-text-secondary">
                    {proyectos.length} proyecto{proyectos.length !== 1 ? 's' : ''}
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={exportarCSV}
                    className="px-4 py-2 bg-green-500/20 hover:bg-green-500/30 text-green-400 rounded transition-colors flex items-center gap-2"
                  >
                    <span>📥</span>
                    <span>Exportar CSV</span>
                  </button>

                  <button
                    onClick={() => {
                      setProyectoEditando(null)
                      setMostrarForm(true)
                    }}
                    className="px-4 py-2 bg-accent hover:bg-accent/80 rounded transition-colors"
                  >
                    + Nuevo Proyecto
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Filtros */}
        {mostrarFiltros && (
          <div className="mb-6">
            <FiltrosProyectos
              filtros={filtros}
              onFiltrosChange={setFiltros}
              etiquetasDisponibles={etiquetasDisponibles}
              onLimpiarFiltros={limpiarFiltros}
            />
          </div>
        )}

        {/* Gráficas */}
        {mostrarGraficas && (
          <div className="mb-6">
            <GraficasProyectos />
          </div>
        )}

        {/* Vista de Productividad */}
        {vista === 'productividad' && <ProductividadDashboard />}

        {/* Vista de Gantt */}
        {vista === 'gantt' && (
          <div className="space-y-4">
            {/* Selector de proyecto */}
            <div className="bg-surface p-4 rounded-lg border border-border">
              <label className="block text-sm font-medium mb-2">Seleccionar Proyecto:</label>
              <select
                value={proyectoSeleccionado || ''}
                onChange={(e) => setProyectoSeleccionado(e.target.value)}
                className="w-full md:w-1/2 px-3 py-2 bg-card border border-border rounded"
              >
                {proyectos.map(proyecto => (
                  <option key={proyecto.id} value={proyecto.id}>
                    {proyecto.nombre} ({proyecto.subtareas?.length || 0} subtareas)
                  </option>
                ))}
              </select>
            </div>
            {proyectoSeleccionado && <GanttChart proyectoId={proyectoSeleccionado} />}
          </div>
        )}

        {/* Vista de Dependencias */}
        {vista === 'dependencias' && (
          <div className="space-y-4">
            {/* Selector de proyecto */}
            <div className="bg-surface p-4 rounded-lg border border-border">
              <label className="block text-sm font-medium mb-2">Seleccionar Proyecto:</label>
              <select
                value={proyectoSeleccionado || ''}
                onChange={(e) => setProyectoSeleccionado(e.target.value)}
                className="w-full md:w-1/2 px-3 py-2 bg-card border border-border rounded"
              >
                {proyectos.map(proyecto => (
                  <option key={proyecto.id} value={proyecto.id}>
                    {proyecto.nombre} ({proyecto.subtareas?.length || 0} subtareas)
                  </option>
                ))}
              </select>
            </div>
            {proyectoSeleccionado && (
              <DependenciasManager
                proyectoId={proyectoSeleccionado}
                subtareas={proyectos.find(p => p.id === proyectoSeleccionado)?.subtareas || []}
                onDependenciaCreada={cargarDatos}
                onDependenciaEliminada={cargarDatos}
              />
            )}
          </div>
        )}

        {/* Vista de Adjuntos y Notas */}
        {vista === 'adjuntos' && (
          <div className="space-y-4">
            {/* Selector de proyecto */}
            <div className="bg-surface p-4 rounded-lg border border-border">
              <label className="block text-sm font-medium mb-2">Seleccionar Proyecto:</label>
              <select
                value={proyectoSeleccionado || ''}
                onChange={(e) => setProyectoSeleccionado(e.target.value)}
                className="w-full md:w-1/2 px-3 py-2 bg-card border border-border rounded"
              >
                {proyectos.map(proyecto => (
                  <option key={proyecto.id} value={proyecto.id}>
                    {proyecto.nombre}
                  </option>
                ))}
              </select>
            </div>
            {proyectoSeleccionado && <AdjuntosNotas proyectoId={proyectoSeleccionado} />}
          </div>
        )}

        {/* Vista Grid */}
        {vista === 'grid' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {proyectos.map((proyecto) => (
              <div key={proyecto.id} className="bg-surface p-6 rounded-lg border border-border hover:border-accent transition-colors">
                <div className="flex justify-between items-start mb-4">
                  <h3 className="text-lg font-semibold">{proyecto.nombre}</h3>
                  <div className="flex gap-2">
                    <EstadoBadge estado={proyecto.estado} />
                    <PrioridadBadge prioridad={proyecto.prioridad} />
                  </div>
                </div>

                {proyecto.descripcion && (
                  <p className="text-text-secondary text-sm mb-4 line-clamp-2">{proyecto.descripcion}</p>
                )}

                {proyecto.etiquetas && proyecto.etiquetas.length > 0 && (
                  <div className="flex flex-wrap gap-1 mb-4">
                    {proyecto.etiquetas.map((etiqueta, idx) => (
                      <span key={idx} className="px-2 py-0.5 bg-blue-500/20 text-blue-400 rounded-full text-xs">
                        {etiqueta}
                      </span>
                    ))}
                  </div>
                )}

                <div className="mb-4">
                  <div className="flex justify-between text-sm mb-1">
                    <span>Progreso</span>
                    <span className="font-semibold">{proyecto.progreso}%</span>
                  </div>
                  <div className="w-full bg-card rounded-full h-2">
                    <div className="bg-accent h-2 rounded-full transition-all" style={{ width: `${proyecto.progreso}%` }} />
                  </div>
                </div>

                {proyecto.subtareas && proyecto.subtareas.length > 0 && (
                  <div className="text-sm text-text-secondary mb-4">
                    {proyecto.subtareas.filter(s => s.completada).length}/{proyecto.subtareas.length} subtareas completadas
                  </div>
                )}

                <div className="flex gap-2">
                  <button onClick={() => editarProyecto(proyecto)} className="flex-1 px-3 py-1 bg-purple-500/20 hover:bg-purple-500/30 rounded text-sm">
                    ✏️ Editar
                  </button>
                  <button onClick={() => cambiarEstado(proyecto.id, 'en_progreso')} className="flex-1 px-3 py-1 bg-blue-500/20 hover:bg-blue-500/30 rounded text-sm">
                    Iniciar
                  </button>
                  <button onClick={() => cambiarEstado(proyecto.id, 'completado')} className="flex-1 px-3 py-1 bg-green-500/20 hover:bg-green-500/30 rounded text-sm">
                    ✓
                  </button>
                  <button onClick={() => eliminarProyecto(proyecto.id)} className="px-3 py-1 bg-red-500/20 hover:bg-red-500/30 rounded text-sm">
                    🗑️
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Vista Lista */}
        {vista === 'list' && (
          <div className="space-y-2">
            {proyectos.map((proyecto) => (
              <div key={proyecto.id} className="bg-surface p-4 rounded-lg border border-border hover:border-accent transition-colors flex items-center gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <h3 className="text-lg font-semibold">{proyecto.nombre}</h3>
                    <EstadoBadge estado={proyecto.estado} />
                    <PrioridadBadge prioridad={proyecto.prioridad} />
                  </div>
                  {proyecto.descripcion && (
                    <p className="text-text-secondary text-sm mt-1">{proyecto.descripcion}</p>
                  )}
                  {proyecto.etiquetas && proyecto.etiquetas.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {proyecto.etiquetas.map((etiqueta, idx) => (
                        <span key={idx} className="px-2 py-0.5 bg-blue-500/20 text-blue-400 rounded-full text-xs">
                          {etiqueta}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-accent">{proyecto.progreso}%</div>
                  <div className="text-xs text-text-secondary">
                    {proyecto.subtareas?.length || 0} subtareas
                  </div>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => editarProyecto(proyecto)} className="px-3 py-2 bg-purple-500/20 hover:bg-purple-500/30 rounded">
                    ✏️
                  </button>
                  <button onClick={() => cambiarEstado(proyecto.id, 'completado')} className="px-3 py-2 bg-green-500/20 hover:bg-green-500/30 rounded">
                    ✓
                  </button>
                  <button onClick={() => eliminarProyecto(proyecto.id)} className="px-3 py-2 bg-red-500/20 hover:bg-red-500/30 rounded">
                    🗑️
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {proyectos.length === 0 && !loading && (
          <div className="text-center py-12 text-text-secondary">
            <p>No hay proyectos. ¡Crea tu primer proyecto!</p>
          </div>
        )}

        {/* Formulario Modal */}
        {mostrarForm && (
          <ProyectoForm
            proyecto={proyectoEditando}
            onSave={guardarProyecto}
            onCancel={() => {
              setMostrarForm(false)
              setProyectoEditando(null)
            }}
          />
        )}
      </div>
    </div>
  )
}
