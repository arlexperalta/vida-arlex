import React, { useState, useEffect } from 'react'
import { finanzasAPI } from '../services/api'
import Loading from '../components/common/Loading'
import CuentaForm from '../components/finanzas/CuentaForm'
import TransaccionForm from '../components/finanzas/TransaccionForm'
import CategoriaForm from '../components/finanzas/CategoriaForm'
import FiltrosTransacciones from '../components/finanzas/FiltrosTransacciones'
import Presupuestos from '../components/finanzas/Presupuestos'
import MetasAhorro from '../components/finanzas/MetasAhorro'
import AnalisisAvanzado from '../components/finanzas/AnalisisAvanzado'
import {
  GraficaIngresosGastos,
  GraficaBalanceMensual,
  GraficaGastosPorCategoria,
  GraficaIngresosPorCategoria
} from '../components/finanzas/Graficas'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8001'

// Componente modal para visualizar detalles de cuenta
const ModalDetalleCuenta = ({ cuenta, transacciones, onClose, onEditar, onVerTransaccion }) => {
  const getIconoTipo = (tipo) => {
    const iconos = {
      efectivo: '💵',
      banco: '🏦',
      ahorro: '🐷',
      inversion: '📈',
      credito: '💳'
    }
    return iconos[tipo] || '💰'
  }

  // Filtrar transacciones de esta cuenta
  const transaccionesCuenta = transacciones.filter(t =>
    t.cuenta_id === cuenta.id || t.cuenta_destino_id === cuenta.id
  )

  // Calcular estadísticas
  const ingresos = transaccionesCuenta
    .filter(t => t.tipo === 'ingreso' || (t.tipo === 'transferencia' && t.cuenta_destino_id === cuenta.id))
    .reduce((sum, t) => sum + t.monto, 0)

  const gastos = transaccionesCuenta
    .filter(t => t.tipo === 'gasto' || (t.tipo === 'transferencia' && t.cuenta_id === cuenta.id))
    .reduce((sum, t) => sum + t.monto, 0)

  const balance = cuenta.saldo_actual - cuenta.saldo_inicial

  const formatFecha = (fecha) => {
    const d = new Date(fecha)
    return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50" onClick={onClose}>
      <div className="bg-surface rounded-lg border border-border max-w-4xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="p-6">
          {/* Header */}
          <div className="flex items-start justify-between mb-6 pb-6 border-b border-border">
            <div className="flex items-center gap-4">
              <div
                className="w-16 h-16 rounded-full flex items-center justify-center text-3xl"
                style={{ backgroundColor: cuenta.color + '20', borderWidth: '3px', borderColor: cuenta.color }}
              >
                {cuenta.icono || getIconoTipo(cuenta.tipo)}
              </div>
              <div>
                <h2 className="text-2xl font-bold">{cuenta.nombre}</h2>
                <p className="text-sm text-text-secondary capitalize">{cuenta.tipo} • {cuenta.moneda.toUpperCase()}</p>
                {cuenta.descripcion && (
                  <p className="text-sm text-text-secondary mt-1 italic">{cuenta.descripcion}</p>
                )}
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  onEditar(cuenta)
                  onClose()
                }}
                className="px-3 py-2 bg-purple-500/20 hover:bg-purple-500/30 rounded transition-colors"
              >
                ✏️ Editar
              </button>
              <button
                onClick={onClose}
                className="px-3 py-2 bg-red-500/20 hover:bg-red-500/30 rounded transition-colors"
              >
                ✕
              </button>
            </div>
          </div>

          {/* Estadísticas */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-card p-4 rounded-lg border border-border">
              <p className="text-sm text-text-secondary mb-1">💰 Saldo Actual</p>
              <p className="text-2xl font-bold text-accent">
                {cuenta.moneda === 'usd' ? '$' : 'Bs.'} {cuenta.saldo_actual.toFixed(2)}
              </p>
            </div>
            <div className="bg-card p-4 rounded-lg border border-border">
              <p className="text-sm text-text-secondary mb-1">📊 Balance</p>
              <p className={`text-2xl font-bold ${balance >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                {balance >= 0 ? '+' : ''}{cuenta.moneda === 'usd' ? '$' : 'Bs.'} {balance.toFixed(2)}
              </p>
            </div>
            <div className="bg-card p-4 rounded-lg border border-border">
              <p className="text-sm text-text-secondary mb-1">⬆️ Ingresos</p>
              <p className="text-2xl font-bold text-green-400">
                +{cuenta.moneda === 'usd' ? '$' : 'Bs.'} {ingresos.toFixed(2)}
              </p>
            </div>
            <div className="bg-card p-4 rounded-lg border border-border">
              <p className="text-sm text-text-secondary mb-1">⬇️ Gastos</p>
              <p className="text-2xl font-bold text-red-400">
                -{cuenta.moneda === 'usd' ? '$' : 'Bs.'} {gastos.toFixed(2)}
              </p>
            </div>
          </div>

          {/* Transacciones */}
          <div>
            <h3 className="text-xl font-bold mb-4">
              📜 Historial de Transacciones ({transaccionesCuenta.length})
            </h3>
            {transaccionesCuenta.length > 0 ? (
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {transaccionesCuenta.map((transaccion) => (
                  <div
                    key={transaccion.id}
                    onClick={() => onVerTransaccion(transaccion)}
                    className="bg-card p-3 rounded-lg border border-border hover:border-accent transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-lg">
                            {transaccion.tipo === 'ingreso' && '⬆️'}
                            {transaccion.tipo === 'gasto' && '⬇️'}
                            {transaccion.tipo === 'transferencia' && '↔️'}
                          </span>
                          <p className="font-medium">{transaccion.descripcion}</p>
                          {transaccion.foto_recibo && (
                            <span className="text-xs px-2 py-1 bg-blue-500/20 text-blue-400 rounded">
                              📷
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-text-secondary ml-7">
                          {formatFecha(transaccion.fecha)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className={`text-lg font-bold ${
                          transaccion.tipo === 'ingreso' || (transaccion.tipo === 'transferencia' && transaccion.cuenta_destino_id === cuenta.id)
                            ? 'text-green-400'
                            : 'text-red-400'
                        }`}>
                          {transaccion.tipo === 'ingreso' || (transaccion.tipo === 'transferencia' && transaccion.cuenta_destino_id === cuenta.id) ? '+' : '-'}
                          {transaccion.moneda === 'usd' ? '$' : 'Bs.'} {transaccion.monto.toFixed(2)}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 bg-card rounded-lg border border-border">
                <p className="text-text-secondary">No hay transacciones en esta cuenta</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

// Componente de tarjeta de categoría
const CategoriaCard = ({ categoria, onEdit, onToggleActiva }) => {
  return (
    <div className="bg-surface p-4 rounded-lg border border-border hover:border-accent transition-colors">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3 flex-1">
          <span className="text-3xl">{categoria.icono || '📁'}</span>
          <div className="flex-1">
            <h3 className="font-semibold">{categoria.nombre}</h3>
            <div className="flex items-center gap-2 mt-1">
              <span className={`text-xs px-2 py-1 rounded ${
                categoria.tipo === 'ingreso'
                  ? 'bg-green-500/20 text-green-400'
                  : 'bg-red-500/20 text-red-400'
              }`}>
                {categoria.tipo === 'ingreso' ? '⬆️ Ingreso' : '⬇️ Gasto'}
              </span>
              <div
                className="w-4 h-4 rounded"
                style={{ backgroundColor: categoria.color }}
                title={categoria.color}
              />
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => onEdit(categoria)}
            className="px-2 py-1 bg-purple-500/20 hover:bg-purple-500/30 rounded text-sm"
          >
            ✏️
          </button>
          <button
            onClick={() => onToggleActiva(categoria)}
            className={`px-2 py-1 rounded text-sm ${
              categoria.activa
                ? 'bg-green-500/20 hover:bg-green-500/30'
                : 'bg-gray-500/20 hover:bg-gray-500/30'
            }`}
          >
            {categoria.activa ? '✓' : '✗'}
          </button>
        </div>
      </div>
    </div>
  )
}

// Componente de tarjeta de cuenta
const CuentaCard = ({ cuenta, onEdit, onViewDetails }) => {
  const getIconoTipo = (tipo) => {
    const iconos = {
      efectivo: '💵',
      banco: '🏦',
      ahorro: '🐷',
      inversion: '📈',
      credito: '💳'
    }
    return iconos[tipo] || '💰'
  }

  return (
    <div
      className="bg-surface p-4 rounded-lg border border-border hover:border-accent transition-colors cursor-pointer"
      style={{ borderLeftWidth: '4px', borderLeftColor: cuenta.color }}
      onClick={() => onViewDetails(cuenta)}
    >
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className="text-2xl">{cuenta.icono || getIconoTipo(cuenta.tipo)}</span>
          <div>
            <h3 className="font-semibold">{cuenta.nombre}</h3>
            <span className="text-xs text-text-secondary capitalize">{cuenta.tipo}</span>
          </div>
        </div>
        <button
          onClick={(e) => {
            e.stopPropagation()
            onEdit(cuenta)
          }}
          className="px-2 py-1 bg-purple-500/20 hover:bg-purple-500/30 rounded text-sm"
        >
          ✏️
        </button>
      </div>
      <div className="mt-3">
        <div className="text-2xl font-bold text-accent">
          {cuenta.moneda === 'usd' ? '$' : 'Bs.'} {cuenta.saldo_actual.toFixed(2)}
        </div>
        <div className="text-xs text-text-secondary mt-1">
          Saldo inicial: {cuenta.moneda === 'usd' ? '$' : 'Bs.'} {cuenta.saldo_inicial.toFixed(2)}
        </div>
      </div>
    </div>
  )
}

// Componente modal para visualizar detalles de transacción
const ModalDetalleTransaccion = ({ transaccion, onClose, onEditar, onEliminar, onVerFoto }) => {
  const getColorTipo = (tipo) => {
    const colores = {
      ingreso: 'text-green-400 border-green-500',
      gasto: 'text-red-400 border-red-500',
      transferencia: 'text-blue-400 border-blue-500'
    }
    return colores[tipo] || 'text-gray-400 border-gray-500'
  }

  const getIconoTipo = (tipo) => {
    const iconos = {
      ingreso: '⬆️',
      gasto: '⬇️',
      transferencia: '↔️'
    }
    return iconos[tipo] || '💸'
  }

  const formatFecha = (fecha) => {
    const d = new Date(fecha)
    return d.toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50" onClick={onClose}>
      <div className={`bg-surface rounded-lg border-2 ${getColorTipo(transaccion.tipo)} max-w-2xl w-full max-h-[90vh] overflow-y-auto`} onClick={(e) => e.stopPropagation()}>
        <div className="p-6">
          {/* Header */}
          <div className="flex items-start justify-between mb-6">
            <div className="flex items-center gap-3">
              <span className="text-4xl">{getIconoTipo(transaccion.tipo)}</span>
              <div>
                <h2 className="text-2xl font-bold">{transaccion.descripcion}</h2>
                <p className="text-sm text-text-secondary capitalize">{transaccion.tipo}</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="px-3 py-2 bg-red-500/20 hover:bg-red-500/30 rounded transition-colors"
            >
              ✕
            </button>
          </div>

          {/* Monto */}
          <div className="bg-card p-4 rounded-lg border border-border mb-4">
            <p className="text-sm text-text-secondary mb-1">Monto</p>
            <p className={`text-3xl font-bold ${getColorTipo(transaccion.tipo)}`}>
              {transaccion.tipo === 'gasto' && '-'}
              {transaccion.tipo === 'ingreso' && '+'}
              {transaccion.moneda === 'usd' ? '$' : 'Bs.'} {transaccion.monto.toFixed(2)}
            </p>
          </div>

          {/* Detalles en grid */}
          <div className="grid grid-cols-2 gap-4 mb-4">
            {/* Fecha */}
            <div className="bg-card p-4 rounded-lg border border-border">
              <p className="text-sm text-text-secondary mb-1">📅 Fecha</p>
              <p className="font-medium">{formatFecha(transaccion.fecha)}</p>
            </div>

            {/* Moneda */}
            <div className="bg-card p-4 rounded-lg border border-border">
              <p className="text-sm text-text-secondary mb-1">💱 Moneda</p>
              <p className="font-medium uppercase">{transaccion.moneda === 'usd' ? '💵 USD' : '🪙 Bs'}</p>
            </div>
          </div>

          {/* Tasa de cambio si existe */}
          {transaccion.tasa_cambio && (
            <div className="bg-card p-4 rounded-lg border border-border mb-4">
              <p className="text-sm text-text-secondary mb-1">💹 Tasa de Cambio</p>
              <p className="font-medium">Bs. {transaccion.tasa_cambio.toFixed(2)} por USD</p>
            </div>
          )}

          {/* Notas */}
          {transaccion.notas && (
            <div className="bg-card p-4 rounded-lg border border-border mb-4">
              <p className="text-sm text-text-secondary mb-1">📝 Notas</p>
              <p className="italic">{transaccion.notas}</p>
            </div>
          )}

          {/* Foto del recibo */}
          {transaccion.foto_recibo && (
            <div className="bg-card p-4 rounded-lg border border-border mb-4">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm text-text-secondary">📷 Recibo</p>
                <button
                  onClick={() => onVerFoto(transaccion)}
                  className="text-xs px-3 py-1 bg-blue-500/20 hover:bg-blue-500/30 rounded"
                >
                  Ver en grande
                </button>
              </div>
              <img
                src={transaccion.foto_recibo}
                alt="Recibo"
                className="w-full h-32 object-cover rounded cursor-pointer hover:opacity-80 transition-opacity"
                onClick={() => onVerFoto(transaccion)}
              />
            </div>
          )}

          {/* Fecha de creación */}
          <div className="bg-card p-4 rounded-lg border border-border mb-4">
            <p className="text-sm text-text-secondary mb-1">🕐 Registrada</p>
            <p className="text-sm">{formatFecha(transaccion.fecha_creacion)}</p>
          </div>

          {/* Acciones */}
          <div className="flex gap-3 pt-4">
            <button
              onClick={() => {
                onEditar(transaccion)
                onClose()
              }}
              className="flex-1 px-6 py-3 bg-purple-500/20 hover:bg-purple-500/30 rounded-lg font-medium transition-colors"
            >
              ✏️ Editar
            </button>
            <button
              onClick={() => {
                onEliminar(transaccion.id)
                onClose()
              }}
              className="px-6 py-3 bg-red-500/20 hover:bg-red-500/30 rounded-lg font-medium transition-colors"
            >
              🗑️ Eliminar
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// Componente modal para visualizar foto del recibo
const ModalFotoRecibo = ({ foto, onClose, transaccion }) => {
  const descargarFoto = () => {
    const link = document.createElement('a')
    link.href = foto
    link.download = `recibo-${transaccion?.descripcion || 'transaccion'}-${new Date().getTime()}.png`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50" onClick={onClose}>
      <div className="relative max-w-4xl w-full max-h-[90vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="bg-surface p-4 rounded-t-lg border border-border flex items-center justify-between">
          <div>
            <h3 className="font-semibold">Recibo de Transacción</h3>
            {transaccion && (
              <p className="text-sm text-text-secondary">{transaccion.descripcion}</p>
            )}
          </div>
          <div className="flex gap-2">
            <button
              onClick={descargarFoto}
              className="px-3 py-2 bg-blue-500/20 hover:bg-blue-500/30 rounded transition-colors text-sm"
              title="Descargar foto"
            >
              📥 Descargar
            </button>
            <button
              onClick={onClose}
              className="px-3 py-2 bg-red-500/20 hover:bg-red-500/30 rounded transition-colors"
              title="Cerrar"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Imagen */}
        <div className="bg-surface rounded-b-lg border-x border-b border-border overflow-auto flex items-center justify-center p-4">
          <img
            src={foto}
            alt="Recibo de transacción"
            className="max-w-full max-h-[calc(90vh-120px)] object-contain rounded"
          />
        </div>
      </div>
    </div>
  )
}

// Componente de transacción en lista
const TransaccionItem = ({ transaccion, onEdit, onDelete, onVerFoto, onVerDetalle }) => {
  const getColorTipo = (tipo) => {
    const colores = {
      ingreso: 'text-green-400',
      gasto: 'text-red-400',
      transferencia: 'text-blue-400'
    }
    return colores[tipo] || 'text-gray-400'
  }

  const getIconoTipo = (tipo) => {
    const iconos = {
      ingreso: '⬆️',
      gasto: '⬇️',
      transferencia: '↔️'
    }
    return iconos[tipo] || '💸'
  }

  const formatFecha = (fecha) => {
    const d = new Date(fecha)
    return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
  }

  return (
    <div
      className="bg-surface p-4 rounded-lg border border-border hover:border-accent transition-colors cursor-pointer"
      onClick={() => onVerDetalle && onVerDetalle(transaccion)}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xl">{getIconoTipo(transaccion.tipo)}</span>
            <h3 className="font-semibold">{transaccion.descripcion}</h3>
            {transaccion.foto_recibo && (
              <span className="text-xs px-2 py-1 bg-blue-500/20 text-blue-400 rounded" title="Tiene foto de recibo">
                📷
              </span>
            )}
          </div>
          <div className="text-sm text-text-secondary ml-8">
            {formatFecha(transaccion.fecha)}
          </div>
          {transaccion.notas && (
            <div className="text-sm text-text-secondary ml-8 mt-1 italic">
              {transaccion.notas}
            </div>
          )}
        </div>
        <div className="flex flex-col items-end gap-2">
          <div className={`text-xl font-bold ${getColorTipo(transaccion.tipo)}`}>
            {transaccion.tipo === 'gasto' && '-'}
            {transaccion.tipo === 'ingreso' && '+'}
            {transaccion.moneda === 'usd' ? '$' : 'Bs.'} {transaccion.monto.toFixed(2)}
          </div>
          <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
            {transaccion.foto_recibo && (
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  onVerFoto(transaccion)
                }}
                className="px-2 py-1 bg-blue-500/20 hover:bg-blue-500/30 rounded text-xs"
                title="Ver recibo"
              >
                📷
              </button>
            )}
            <button
              onClick={(e) => {
                e.stopPropagation()
                onEdit(transaccion)
              }}
              className="px-2 py-1 bg-purple-500/20 hover:bg-purple-500/30 rounded text-xs"
            >
              ✏️
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation()
                onDelete(transaccion.id)
              }}
              className="px-2 py-1 bg-red-500/20 hover:bg-red-500/30 rounded text-xs"
            >
              🗑️
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function Finanzas() {
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState(null)
  const [cuentas, setCuentas] = useState([])
  const [transacciones, setTransacciones] = useState([])
  const [categorias, setCategorias] = useState([])
  const [vista, setVista] = useState('dashboard') // dashboard, cuentas, transacciones, categorias
  const [filtroTipo, setFiltroTipo] = useState('')
  const [mostrarFormCuenta, setMostrarFormCuenta] = useState(false)
  const [cuentaEditando, setCuentaEditando] = useState(null)
  const [mostrarFormTransaccion, setMostrarFormTransaccion] = useState(false)
  const [transaccionEditando, setTransaccionEditando] = useState(null)
  const [mostrarFormCategoria, setMostrarFormCategoria] = useState(false)
  const [categoriaEditando, setCategoriaEditando] = useState(null)
  const [mostrarModalFoto, setMostrarModalFoto] = useState(false)
  const [transaccionFoto, setTransaccionFoto] = useState(null)
  const [mostrarModalDetalle, setMostrarModalDetalle] = useState(false)
  const [transaccionDetalle, setTransaccionDetalle] = useState(null)
  const [mostrarModalCuenta, setMostrarModalCuenta] = useState(false)
  const [cuentaDetalle, setCuentaDetalle] = useState(null)
  const [datosGraficas, setDatosGraficas] = useState(null)
  const [mesesGraficas, setMesesGraficas] = useState(6)
  const [filtros, setFiltros] = useState({
    busqueda: '',
    tipo: '',
    cuenta_id: '',
    categoria_id: '',
    moneda: '',
    fecha_desde: '',
    fecha_hasta: '',
    orden: 'fecha_desc'
  })
  const [mostrarFiltros, setMostrarFiltros] = useState(false)

  useEffect(() => {
    cargarDatos()
    cargarDatosGraficas()
  }, [filtroTipo, filtros, mesesGraficas])

  const cargarDatos = async () => {
    try {
      setLoading(true)

      // Construir parámetros de filtro
      const params = {
        limit: 50,
        tipo: filtroTipo || filtros.tipo || undefined,
        cuenta_id: filtros.cuenta_id || undefined,
        categoria_id: filtros.categoria_id || undefined,
        moneda: filtros.moneda || undefined,
        busqueda: filtros.busqueda || undefined,
        orden: filtros.orden || 'fecha_desc',
        fecha_desde: filtros.fecha_desde || undefined,
        fecha_hasta: filtros.fecha_hasta || undefined
      }

      // Limpiar valores vacíos
      Object.keys(params).forEach(key => {
        if (params[key] === undefined || params[key] === '') {
          delete params[key]
        }
      })

      const [dataStats, dataCuentas, dataTransacciones, dataCategorias] = await Promise.all([
        finanzasAPI.getEstadisticas(),
        finanzasAPI.getCuentas(),
        finanzasAPI.getTransacciones(params),
        finanzasAPI.getCategorias()
      ])

      setStats(dataStats)
      setCuentas(dataCuentas)
      setTransacciones(dataTransacciones.transacciones || [])
      setCategorias(dataCategorias)
    } catch (error) {
      console.error('Error cargando datos:', error)
    } finally {
      setLoading(false)
    }
  }

  const cargarDatosGraficas = async () => {
    try {
      const datos = await finanzasAPI.getGraficas({ meses: mesesGraficas })
      setDatosGraficas(datos)
    } catch (error) {
      console.error('Error cargando datos de gráficas:', error)
    }
  }

  const limpiarFiltros = () => {
    setFiltros({
      busqueda: '',
      tipo: '',
      cuenta_id: '',
      categoria_id: '',
      moneda: '',
      fecha_desde: '',
      fecha_hasta: '',
      orden: 'fecha_desc'
    })
  }

  const eliminarTransaccion = async (id) => {
    if (!confirm('¿Eliminar esta transacción? Los saldos se actualizarán automáticamente.')) return
    try {
      await finanzasAPI.deleteTransaccion(id)
      await cargarDatos()
    } catch (error) {
      console.error('Error eliminando transacción:', error)
    }
  }

  const guardarCuenta = async (formData) => {
    try {
      if (cuentaEditando) {
        // Actualizar cuenta existente
        await finanzasAPI.updateCuenta(cuentaEditando.id, formData)
      } else {
        // Crear nueva cuenta
        await finanzasAPI.createCuenta(formData)
      }
      setMostrarFormCuenta(false)
      setCuentaEditando(null)
      await cargarDatos()
    } catch (error) {
      console.error('Error guardando cuenta:', error)
      alert('Error al guardar la cuenta. Por favor, intenta de nuevo.')
    }
  }

  const editarCuenta = (cuenta) => {
    setCuentaEditando(cuenta)
    setMostrarFormCuenta(true)
  }

  const guardarTransaccion = async (formData) => {
    try {
      if (transaccionEditando) {
        // Actualizar transacción existente
        await finanzasAPI.updateTransaccion(transaccionEditando.id, formData)
      } else {
        // Crear nueva transacción
        await finanzasAPI.createTransaccion(formData)
      }
      setMostrarFormTransaccion(false)
      setTransaccionEditando(null)
      await cargarDatos()
    } catch (error) {
      console.error('Error guardando transacción:', error)
      alert('Error al guardar la transacción. Verifica los datos e intenta de nuevo.')
    }
  }

  const editarTransaccion = (transaccion) => {
    setTransaccionEditando(transaccion)
    setMostrarFormTransaccion(true)
  }

  const guardarCategoria = async (formData) => {
    try {
      if (categoriaEditando) {
        // Actualizar categoría existente
        await finanzasAPI.updateCategoria(categoriaEditando.id, formData)
      } else {
        // Crear nueva categoría
        await finanzasAPI.createCategoria(formData)
      }
      setMostrarFormCategoria(false)
      setCategoriaEditando(null)
      await cargarDatos()
    } catch (error) {
      console.error('Error guardando categoría:', error)
      alert('Error al guardar la categoría. Por favor, intenta de nuevo.')
    }
  }

  const editarCategoria = (categoria) => {
    setCategoriaEditando(categoria)
    setMostrarFormCategoria(true)
  }

  const toggleCategoriaActiva = async (categoria) => {
    try {
      await finanzasAPI.updateCategoria(categoria.id, { activa: !categoria.activa })
      await cargarDatos()
    } catch (error) {
      console.error('Error actualizando categoría:', error)
      alert('Error al actualizar la categoría.')
    }
  }

  const verFotoRecibo = (transaccion) => {
    setTransaccionFoto(transaccion)
    setMostrarModalFoto(true)
  }

  const cerrarModalFoto = () => {
    setMostrarModalFoto(false)
    setTransaccionFoto(null)
  }

  const verDetalleTransaccion = (transaccion) => {
    setTransaccionDetalle(transaccion)
    setMostrarModalDetalle(true)
  }

  const cerrarModalDetalle = () => {
    setMostrarModalDetalle(false)
    setTransaccionDetalle(null)
  }

  const verDetalleCuenta = (cuenta) => {
    setCuentaDetalle(cuenta)
    setMostrarModalCuenta(true)
  }

  const cerrarModalCuenta = () => {
    setMostrarModalCuenta(false)
    setCuentaDetalle(null)
  }

  if (loading && !stats) return <Loading message="Cargando finanzas..." />

  return (
    <div className="bg-background text-text-primary p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">💰 Finanzas</h1>
          <p className="text-text-secondary">Gestiona tus cuentas, ingresos y gastos</p>
        </div>

        {/* Stats Dashboard */}
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-surface p-4 rounded-lg border border-border">
              <div className="text-2xl font-bold text-green-400">$ {stats.total_usd.toFixed(2)}</div>
              <div className="text-sm text-text-secondary">Total USD</div>
            </div>
            <div className="bg-surface p-4 rounded-lg border border-border">
              <div className="text-2xl font-bold text-green-400">Bs. {stats.total_bs.toFixed(2)}</div>
              <div className="text-sm text-text-secondary">Total Bs</div>
            </div>
            <div className="bg-surface p-4 rounded-lg border border-border">
              <div className="text-2xl font-bold text-blue-400">
                $ {stats.ingresos_mes_usd.toFixed(2)}
              </div>
              <div className="text-sm text-text-secondary">Ingresos del Mes</div>
            </div>
            <div className="bg-surface p-4 rounded-lg border border-border">
              <div className="text-2xl font-bold text-red-400">
                $ {stats.gastos_mes_usd.toFixed(2)}
              </div>
              <div className="text-sm text-text-secondary">Gastos del Mes</div>
            </div>
            <div className="bg-surface p-4 rounded-lg border border-border">
              <div className={`text-2xl font-bold ${stats.balance_mes_usd >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                $ {stats.balance_mes_usd.toFixed(2)}
              </div>
              <div className="text-sm text-text-secondary">Balance Mensual USD</div>
            </div>
            <div className="bg-surface p-4 rounded-lg border border-border">
              <div className={`text-2xl font-bold ${stats.balance_mes_bs >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                Bs. {stats.balance_mes_bs.toFixed(2)}
              </div>
              <div className="text-sm text-text-secondary">Balance Mensual Bs</div>
            </div>
            <div className="bg-surface p-4 rounded-lg border border-border">
              <div className="text-2xl font-bold">{stats.total_cuentas}</div>
              <div className="text-sm text-text-secondary">Cuentas Activas</div>
            </div>
            <div className="bg-surface p-4 rounded-lg border border-border">
              <div className="text-2xl font-bold">{stats.total_transacciones_mes}</div>
              <div className="text-sm text-text-secondary">Transacciones del Mes</div>
            </div>
          </div>
        )}

        {/* Toolbar */}
        <div className="bg-surface p-4 rounded-lg border border-border mb-6">
          <div className="flex flex-wrap gap-4 items-center justify-between">
            <div className="flex gap-2 flex-wrap">
              <button
                onClick={() => setVista('dashboard')}
                className={`px-4 py-2 rounded transition-colors ${vista === 'dashboard' ? 'bg-accent' : 'bg-card hover:bg-card/80'}`}
              >
                📊 Dashboard
              </button>
              <button
                onClick={() => setVista('cuentas')}
                className={`px-4 py-2 rounded transition-colors ${vista === 'cuentas' ? 'bg-accent' : 'bg-card hover:bg-card/80'}`}
              >
                💰 Cuentas
              </button>
              <button
                onClick={() => setVista('transacciones')}
                className={`px-4 py-2 rounded transition-colors ${vista === 'transacciones' ? 'bg-accent' : 'bg-card hover:bg-card/80'}`}
              >
                💸 Transacciones
              </button>
              <button
                onClick={() => setVista('categorias')}
                className={`px-4 py-2 rounded transition-colors ${vista === 'categorias' ? 'bg-accent' : 'bg-card hover:bg-card/80'}`}
              >
                🏷️ Categorías
              </button>
              <button
                onClick={() => setVista('presupuestos')}
                className={`px-4 py-2 rounded transition-colors ${vista === 'presupuestos' ? 'bg-accent' : 'bg-card hover:bg-card/80'}`}
              >
                📋 Presupuestos
              </button>
              <button
                onClick={() => setVista('metas')}
                className={`px-4 py-2 rounded transition-colors ${vista === 'metas' ? 'bg-accent' : 'bg-card hover:bg-card/80'}`}
              >
                🎯 Metas
              </button>
              <button
                onClick={() => setVista('analisis')}
                className={`px-4 py-2 rounded transition-colors ${vista === 'analisis' ? 'bg-accent' : 'bg-card hover:bg-card/80'}`}
              >
                📈 Análisis
              </button>
            </div>

            <div className="flex gap-2 flex-wrap">
              {vista === 'transacciones' && (
                <>
                  <select
                    value={filtroTipo}
                    onChange={(e) => setFiltroTipo(e.target.value)}
                    className="px-3 py-2 bg-card rounded border border-border"
                  >
                    <option value="">Todos los tipos</option>
                    <option value="ingreso">Ingresos</option>
                    <option value="gasto">Gastos</option>
                    <option value="transferencia">Transferencias</option>
                  </select>
                  <button
                    onClick={() => {
                      const params = new URLSearchParams(filtros)
                      window.open(`${API_URL}/api/finanzas/exportar-excel?${params}`, '_blank')
                    }}
                    className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded transition-colors"
                  >
                    📊 Excel
                  </button>
                  <button
                    onClick={() => {
                      const hoy = new Date()
                      window.open(
                        `${API_URL}/api/finanzas/reporte-pdf?mes=${hoy.getMonth() + 1}&año=${hoy.getFullYear()}`,
                        '_blank'
                      )
                    }}
                    className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded transition-colors"
                  >
                    📄 PDF
                  </button>
                </>
              )}
              {vista === 'cuentas' && (
                <button
                  onClick={() => {
                    setCuentaEditando(null)
                    setMostrarFormCuenta(true)
                  }}
                  className="px-4 py-2 bg-green-500 hover:bg-green-500/80 rounded transition-colors"
                >
                  + Nueva Cuenta
                </button>
              )}
              {vista === 'categorias' && (
                <button
                  onClick={() => {
                    setCategoriaEditando(null)
                    setMostrarFormCategoria(true)
                  }}
                  className="px-4 py-2 bg-green-500 hover:bg-green-500/80 rounded transition-colors"
                >
                  + Nueva Categoría
                </button>
              )}
              <button
                onClick={() => {
                  setTransaccionEditando(null)
                  setMostrarFormTransaccion(true)
                }}
                className="px-4 py-2 bg-accent hover:bg-accent/80 rounded transition-colors"
              >
                + Nueva Transacción
              </button>
            </div>
          </div>
        </div>

        {/* Vista Dashboard */}
        {vista === 'dashboard' && (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
              {/* Cuentas */}
              <div className="bg-surface p-6 rounded-lg border border-border">
                <h2 className="text-xl font-bold mb-4">Mis Cuentas</h2>
                <div className="space-y-3">
                  {cuentas.slice(0, 4).map((cuenta) => (
                    <CuentaCard
                      key={cuenta.id}
                      cuenta={cuenta}
                      onEdit={editarCuenta}
                      onViewDetails={verDetalleCuenta}
                    />
                  ))}
                  {cuentas.length === 0 && (
                    <div className="text-center py-8 text-text-secondary">
                      <p>No hay cuentas registradas</p>
                      <button
                        onClick={() => {
                          setCuentaEditando(null)
                          setMostrarFormCuenta(true)
                        }}
                        className="mt-4 px-4 py-2 bg-accent hover:bg-accent/80 rounded"
                      >
                        Crear Primera Cuenta
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Transacciones Recientes */}
              <div className="bg-surface p-6 rounded-lg border border-border">
                <h2 className="text-xl font-bold mb-4">Transacciones Recientes</h2>
                <div className="space-y-3">
                  {transacciones.slice(0, 5).map((transaccion) => (
                    <TransaccionItem
                      key={transaccion.id}
                      transaccion={transaccion}
                      onEdit={editarTransaccion}
                      onDelete={eliminarTransaccion}
                      onVerFoto={verFotoRecibo}
                      onVerDetalle={verDetalleTransaccion}
                    />
                  ))}
                  {transacciones.length === 0 && (
                    <div className="text-center py-8 text-text-secondary">
                      <p>No hay transacciones registradas</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Sección de Gráficas */}
            {datosGraficas && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-bold">📊 Análisis y Tendencias</h2>
                  <div className="flex items-center gap-2">
                    <label className="text-sm text-text-secondary">Período:</label>
                    <select
                      value={mesesGraficas}
                      onChange={(e) => setMesesGraficas(parseInt(e.target.value))}
                      className="px-3 py-2 bg-card border border-border rounded"
                    >
                      <option value="3">3 meses</option>
                      <option value="6">6 meses</option>
                      <option value="12">12 meses</option>
                      <option value="24">24 meses</option>
                    </select>
                  </div>
                </div>

                {/* Primera fila de gráficas */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Ingresos vs Gastos */}
                  <div className="bg-surface p-6 rounded-lg border border-border">
                    <h3 className="text-lg font-bold mb-4">💰 Ingresos vs Gastos (Últimos {mesesGraficas} Meses)</h3>
                    <GraficaIngresosGastos datos={datosGraficas.meses} />
                  </div>

                  {/* Balance Mensual */}
                  <div className="bg-surface p-6 rounded-lg border border-border">
                    <h3 className="text-lg font-bold mb-4">📊 Balance Mensual (Últimos {mesesGraficas} Meses)</h3>
                    <GraficaBalanceMensual datos={datosGraficas.meses} />
                  </div>
                </div>

                {/* Segunda fila de gráficas */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Gastos por Categoría */}
                  <div className="bg-surface p-6 rounded-lg border border-border">
                    <h3 className="text-lg font-bold mb-4">⬇️ Gastos por Categoría (Mes Actual)</h3>
                    <GraficaGastosPorCategoria datos={datosGraficas.gastos_por_categoria} />
                  </div>

                  {/* Ingresos por Categoría */}
                  <div className="bg-surface p-6 rounded-lg border border-border">
                    <h3 className="text-lg font-bold mb-4">⬆️ Ingresos por Categoría (Mes Actual)</h3>
                    <GraficaIngresosPorCategoria datos={datosGraficas.ingresos_por_categoria} />
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* Vista Cuentas */}
        {vista === 'cuentas' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {cuentas.map((cuenta) => (
              <CuentaCard
                key={cuenta.id}
                cuenta={cuenta}
                onEdit={editarCuenta}
                onViewDetails={verDetalleCuenta}
              />
            ))}
            {cuentas.length === 0 && (
              <div className="col-span-full text-center py-12 text-text-secondary">
                <p>No hay cuentas registradas</p>
                <button
                  onClick={() => {
                    setCuentaEditando(null)
                    setMostrarFormCuenta(true)
                  }}
                  className="mt-4 px-4 py-2 bg-accent hover:bg-accent/80 rounded"
                >
                  Crear Primera Cuenta
                </button>
              </div>
            )}
          </div>
        )}

        {/* Vista Categorías */}
        {vista === 'categorias' && (
          <div>
            <div className="mb-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Categorías de Ingreso */}
              <div className="bg-surface p-4 rounded-lg border border-border">
                <h3 className="text-lg font-bold mb-4 text-green-400">⬆️ Categorías de Ingreso</h3>
                <div className="space-y-2">
                  {categorias
                    .filter(cat => cat.tipo === 'ingreso')
                    .map((categoria) => (
                      <CategoriaCard
                        key={categoria.id}
                        categoria={categoria}
                        onEdit={editarCategoria}
                        onToggleActiva={toggleCategoriaActiva}
                      />
                    ))}
                  {categorias.filter(cat => cat.tipo === 'ingreso').length === 0 && (
                    <div className="text-center py-8 text-text-secondary">
                      <p>No hay categorías de ingreso</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Categorías de Gasto */}
              <div className="bg-surface p-4 rounded-lg border border-border">
                <h3 className="text-lg font-bold mb-4 text-red-400">⬇️ Categorías de Gasto</h3>
                <div className="space-y-2">
                  {categorias
                    .filter(cat => cat.tipo === 'gasto')
                    .map((categoria) => (
                      <CategoriaCard
                        key={categoria.id}
                        categoria={categoria}
                        onEdit={editarCategoria}
                        onToggleActiva={toggleCategoriaActiva}
                      />
                    ))}
                  {categorias.filter(cat => cat.tipo === 'gasto').length === 0 && (
                    <div className="text-center py-8 text-text-secondary">
                      <p>No hay categorías de gasto</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {categorias.length === 0 && (
              <div className="text-center py-12 text-text-secondary">
                <p className="mb-4">No hay categorías registradas</p>
                <button
                  onClick={() => {
                    setCategoriaEditando(null)
                    setMostrarFormCategoria(true)
                  }}
                  className="px-4 py-2 bg-accent hover:bg-accent/80 rounded"
                >
                  Crear Primera Categoría
                </button>
              </div>
            )}
          </div>
        )}

        {/* Vista Transacciones */}
        {vista === 'transacciones' && (
          <div className="space-y-6">
            {/* Botón para mostrar/ocultar filtros */}
            <div className="flex justify-between items-center">
              <button
                onClick={() => setMostrarFiltros(!mostrarFiltros)}
                className="flex items-center gap-2 px-4 py-2 bg-surface hover:bg-surface-hover border border-border rounded-lg transition-colors"
              >
                {mostrarFiltros ? '🔼' : '🔽'} Filtros y Búsqueda
              </button>
              <p className="text-sm text-text-secondary">
                {transacciones.length} transacción{transacciones.length !== 1 ? 'es' : ''}
              </p>
            </div>

            {/* Componente de filtros */}
            {mostrarFiltros && (
              <FiltrosTransacciones
                filtros={filtros}
                onFiltrosChange={setFiltros}
                cuentas={cuentas}
                categorias={categorias}
                onLimpiarFiltros={limpiarFiltros}
              />
            )}

            {/* Lista de transacciones */}
            <div className="space-y-3">
              {transacciones.map((transaccion) => (
                <TransaccionItem
                  key={transaccion.id}
                  transaccion={transaccion}
                  onEdit={editarTransaccion}
                  onDelete={eliminarTransaccion}
                  onVerFoto={verFotoRecibo}
                  onVerDetalle={verDetalleTransaccion}
                />
              ))}
              {transacciones.length === 0 && (
                <div className="text-center py-12 text-text-secondary">
                  <p>No hay transacciones para mostrar</p>
                  <p className="text-sm mt-2">Intenta ajustar los filtros o crear una nueva transacción</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Vista Presupuestos */}
        {vista === 'presupuestos' && (
          <Presupuestos categorias={categorias} />
        )}

        {/* Vista Metas */}
        {vista === 'metas' && (
          <MetasAhorro cuentas={cuentas} />
        )}

        {/* Vista Análisis Avanzado */}
        {vista === 'analisis' && (
          <AnalisisAvanzado />
        )}

        {/* Formulario Modal de Cuenta */}
        {mostrarFormCuenta && (
          <CuentaForm
            cuenta={cuentaEditando}
            onSave={guardarCuenta}
            onCancel={() => {
              setMostrarFormCuenta(false)
              setCuentaEditando(null)
            }}
          />
        )}

        {/* Formulario Modal de Transacción */}
        {mostrarFormTransaccion && (
          <TransaccionForm
            transaccion={transaccionEditando}
            cuentas={cuentas}
            categorias={categorias}
            onSave={guardarTransaccion}
            onCancel={() => {
              setMostrarFormTransaccion(false)
              setTransaccionEditando(null)
            }}
          />
        )}

        {/* Formulario Modal de Categoría */}
        {mostrarFormCategoria && (
          <CategoriaForm
            categoria={categoriaEditando}
            onSave={guardarCategoria}
            onCancel={() => {
              setMostrarFormCategoria(false)
              setCategoriaEditando(null)
            }}
          />
        )}

        {/* Modal de Foto de Recibo */}
        {mostrarModalFoto && transaccionFoto && (
          <ModalFotoRecibo
            foto={transaccionFoto.foto_recibo}
            transaccion={transaccionFoto}
            onClose={cerrarModalFoto}
          />
        )}

        {/* Modal de Detalle de Transacción */}
        {mostrarModalDetalle && transaccionDetalle && (
          <ModalDetalleTransaccion
            transaccion={transaccionDetalle}
            onClose={cerrarModalDetalle}
            onEditar={editarTransaccion}
            onEliminar={eliminarTransaccion}
            onVerFoto={verFotoRecibo}
          />
        )}

        {/* Modal de Detalle de Cuenta */}
        {mostrarModalCuenta && cuentaDetalle && (
          <ModalDetalleCuenta
            cuenta={cuentaDetalle}
            transacciones={transacciones}
            onClose={cerrarModalCuenta}
            onEditar={editarCuenta}
            onVerTransaccion={verDetalleTransaccion}
          />
        )}
      </div>
    </div>
  )
}
