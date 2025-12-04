import React, { useState, useEffect } from 'react'
import { habitosAPI } from '../services/api'
import Loading from '../components/common/Loading'

const CATEGORIAS = {
  salud: { nombre: 'Salud', icono: '🏥', color: 'text-green-400' },
  ejercicio: { nombre: 'Ejercicio', icono: '💪', color: 'text-blue-400' },
  productividad: { nombre: 'Productividad', icono: '⚡', color: 'text-yellow-400' },
  aprendizaje: { nombre: 'Aprendizaje', icono: '📚', color: 'text-purple-400' },
  mindfulness: { nombre: 'Mindfulness', icono: '🧘', color: 'text-pink-400' },
  social: { nombre: 'Social', icono: '👥', color: 'text-cyan-400' },
  financiero: { nombre: 'Financiero', icono: '💰', color: 'text-emerald-400' },
  otro: { nombre: 'Otro', icono: '📌', color: 'text-gray-400' }
}

const HabitoCard = ({ habito, onToggle, hoyCompletado }) => {
  const [completado, setCompletado] = useState(hoyCompletado)
  const [loading, setLoading] = useState(false)
  const categoria = CATEGORIAS[habito.categoria] || CATEGORIAS.otro

  const handleToggle = async () => {
    setLoading(true)
    try {
      const resultado = await onToggle(habito.id, !completado)
      setCompletado(!completado)
      // Actualizar rachas en el habito
      habito.racha_actual = resultado.racha_actual
    } catch (error) {
      // Revertir en caso de error
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={`bg-surface p-4 rounded-lg border transition-all ${
      completado ? 'border-accent' : 'border-border'
    }`}>
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3 flex-1">
          <button
            onClick={handleToggle}
            disabled={loading}
            className={`w-12 h-12 rounded-full flex items-center justify-center text-2xl transition-all ${
              completado
                ? 'bg-accent text-white scale-110'
                : 'bg-card hover:bg-card/80 border-2 border-border'
            } ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            {loading ? '⏳' : completado ? '✓' : habito.icono || '○'}
          </button>

          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <h3 className={`font-semibold text-lg ${completado ? 'text-text-primary' : ''}`}>
                {habito.nombre}
              </h3>
              <span className={`text-sm ${categoria.color}`}>
                {categoria.icono}
              </span>
            </div>

            <div className="flex items-center gap-4 text-sm text-text-secondary">
              <div className="flex items-center gap-1">
                🔥 Racha: <span className="font-bold text-orange-400">{habito.racha_actual}</span>
              </div>
              <div>
                📊 Total: {habito.total_completados}
              </div>
              {habito.racha_maxima > 0 && (
                <div>
                  🏆 Mejor: {habito.racha_maxima}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function Habitos() {
  const [habitos, setHabitos] = useState([])
  const [stats, setStats] = useState(null)
  const [calendario, setCalendario] = useState(null)
  const [loading, setLoading] = useState(true)
  const [mostrarForm, setMostrarForm] = useState(false)
  const [filtroCategoria, setFiltroCategoria] = useState('')

  const hoy = new Date()
  const hoyISO = hoy.toISOString().split('T')[0]

  useEffect(() => {
    cargarDatos()
  }, [filtroCategoria])

  const cargarDatos = async () => {
    try {
      setLoading(true)
      const params = { activo: true, archivado: false }
      if (filtroCategoria) params.categoria = filtroCategoria

      const [dataHabitos, dataStats, dataCalendario] = await Promise.all([
        habitosAPI.getAll(params),
        habitosAPI.getStats(),
        habitosAPI.getCalendario(hoy.getFullYear(), hoy.getMonth() + 1)
      ])

      setHabitos(dataHabitos.habitos || [])
      setStats(dataStats)
      setCalendario(dataCalendario)
    } catch (error) {
      console.error('Error cargando hábitos:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleToggleHabito = async (habitoId, completado) => {
    const resultado = await habitosAPI.marcar(habitoId, {
      fecha: hoyISO,
      completado
    })
    await cargarDatos() // Recargar para actualizar stats
    return resultado
  }

  const handleCrearHabito = async () => {
    const nombre = prompt('Nombre del hábito:')
    if (!nombre) return

    const categoria = prompt(
      'Categoría (salud, ejercicio, productividad, aprendizaje, mindfulness, social, financiero, otro):'
    ) || 'otro'

    try {
      await habitosAPI.create({
        nombre,
        categoria,
        frecuencia: 'diaria',
        activo: true
      })
      await cargarDatos()
    } catch (error) {
      alert('Error al crear hábito')
    }
  }

  if (loading && habitos.length === 0) {
    return <Loading message="Cargando hábitos..." />
  }

  const habitosCompletadosHoy = calendario?.registros?.[hoyISO] || {}

  return (
    <div className="bg-background text-text-primary p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">🎯 Hábitos y Rutinas</h1>
          <p className="text-text-secondary">Construye mejores hábitos, un día a la vez</p>
        </div>

        {/* Stats */}
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-surface p-4 rounded-lg border border-border">
              <div className="text-2xl font-bold">{stats.total_habitos}</div>
              <div className="text-sm text-text-secondary">Hábitos Activos</div>
            </div>
            <div className="bg-surface p-4 rounded-lg border border-border">
              <div className="text-2xl font-bold text-green-400">{stats.habitos_completados_hoy}</div>
              <div className="text-sm text-text-secondary">Completados Hoy</div>
            </div>
            <div className="bg-surface p-4 rounded-lg border border-border">
              <div className="text-2xl font-bold text-orange-400">{stats.racha_promedio}</div>
              <div className="text-sm text-text-secondary">Racha Promedio</div>
            </div>
            {stats.mejor_racha && (
              <div className="bg-surface p-4 rounded-lg border border-accent">
                <div className="text-2xl font-bold text-accent">{stats.mejor_racha.racha_maxima}</div>
                <div className="text-sm text-text-secondary">🏆 {stats.mejor_racha.nombre}</div>
              </div>
            )}
          </div>
        )}

        {/* Toolbar */}
        <div className="bg-surface p-4 rounded-lg border border-border mb-6">
          <div className="flex flex-wrap gap-4 items-center justify-between">
            <div className="flex gap-2">
              <select
                value={filtroCategoria}
                onChange={(e) => setFiltroCategoria(e.target.value)}
                className="px-3 py-2 bg-card rounded border border-border"
              >
                <option value="">Todas las categorías</option>
                {Object.entries(CATEGORIAS).map(([key, cat]) => (
                  <option key={key} value={key}>
                    {cat.icono} {cat.nombre}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={handleCrearHabito}
              className="px-4 py-2 bg-accent hover:bg-accent/80 rounded transition-colors"
            >
              + Nuevo Hábito
            </button>
          </div>
        </div>

        {/* Lista de Hábitos para Hoy */}
        <div className="space-y-3">
          {habitos.length === 0 ? (
            <div className="text-center py-12 text-text-secondary">
              <div className="text-6xl mb-4">🎯</div>
              <p className="text-lg mb-2">No tienes hábitos activos</p>
              <p className="text-sm">Crea tu primer hábito para empezar</p>
            </div>
          ) : (
            habitos.map((habito) => (
              <HabitoCard
                key={habito.id}
                habito={habito}
                onToggle={handleToggleHabito}
                hoyCompletado={habitosCompletadosHoy[habito.id] || false}
              />
            ))
          )}
        </div>

        {/* Resumen del día */}
        {habitos.length > 0 && (
          <div className="mt-8 bg-surface p-6 rounded-lg border border-border">
            <h2 className="text-xl font-bold mb-4">📅 Resumen de Hoy</h2>
            <div className="flex items-center gap-4">
              <div className="flex-1 bg-card rounded-full h-4 overflow-hidden">
                <div
                  className="bg-accent h-full transition-all duration-500"
                  style={{
                    width: `${habitos.length > 0 ? (stats.habitos_completados_hoy / habitos.length) * 100 : 0}%`
                  }}
                />
              </div>
              <div className="text-lg font-bold">
                {stats.habitos_completados_hoy} / {habitos.length}
              </div>
            </div>
            <p className="text-sm text-text-secondary mt-2">
              {stats.habitos_completados_hoy === habitos.length && habitos.length > 0
                ? '¡Increíble! Completaste todos tus hábitos hoy 🎉'
                : stats.habitos_completados_hoy === 0
                ? 'Aún no has completado ningún hábito hoy. ¡Tú puedes!'
                : '¡Buen trabajo! Sigue así 💪'}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
