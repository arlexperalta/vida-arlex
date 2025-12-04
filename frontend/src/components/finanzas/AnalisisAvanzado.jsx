import { useState, useEffect } from 'react';
import {
  GraficaComparacionMensual,
  GraficaProyecciones,
  TablaTopMovimientos,
  PanelAlertasGastos,
  GraficaPatrimonioNeto,
  GraficaFlujoCaja,
  GraficaComparativaAnual
} from './GraficasAvanzadas';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8001';

function AnalisisAvanzado() {
  const [loading, setLoading] = useState(true);
  const [vistaActual, setVistaActual] = useState('comparacion');
  const [datos, setDatos] = useState({
    comparacion: null,
    proyecciones: null,
    topMovimientos: null,
    alertas: null,
    patrimonio: null,
    flujoCaja: null,
    comparativaAnual: null
  });

  // Configuración de filtros
  const [filtros, setFiltros] = useState({
    mes: new Date().getMonth() + 1,
    año: new Date().getFullYear(),
    mesesProyeccion: 3,
    mesesHistoria: 12,
    añosComparar: 2
  });

  useEffect(() => {
    cargarDatos();
  }, [filtros]);

  const cargarDatos = async () => {
    setLoading(true);
    try {
      // Cargar todos los datos en paralelo
      const [
        comparacion,
        proyecciones,
        topMovimientos,
        alertas,
        patrimonio,
        flujoCaja,
        comparativaAnual
      ] = await Promise.all([
        fetch(`${API_URL}/api/finanzas/analisis/comparacion-mensual?mes=${filtros.mes}&año=${filtros.año}`).then(r => r.json()),
        fetch(`${API_URL}/api/finanzas/analisis/proyecciones?meses_proyeccion=${filtros.mesesProyeccion}`).then(r => r.json()),
        fetch(`${API_URL}/api/finanzas/analisis/top-movimientos?mes=${filtros.mes}&año=${filtros.año}&limite=5`).then(r => r.json()),
        fetch(`${API_URL}/api/finanzas/analisis/alertas-gastos?mes=${filtros.mes}&año=${filtros.año}`).then(r => r.json()),
        fetch(`${API_URL}/api/finanzas/analisis/patrimonio-neto?meses=${filtros.mesesHistoria}`).then(r => r.json()),
        fetch(`${API_URL}/api/finanzas/analisis/flujo-caja?meses=${filtros.mesesHistoria}`).then(r => r.json()),
        fetch(`${API_URL}/api/finanzas/analisis/comparativa-anual?años=${filtros.añosComparar}`).then(r => r.json())
      ]);

      setDatos({
        comparacion,
        proyecciones,
        topMovimientos,
        alertas,
        patrimonio,
        flujoCaja,
        comparativaAnual
      });
    } catch (error) {
      console.error('Error al cargar datos de análisis:', error);
    } finally {
      setLoading(false);
    }
  };

  const vistas = [
    { id: 'comparacion', nombre: 'Comparación Mensual', icono: '📊' },
    { id: 'proyecciones', nombre: 'Proyecciones', icono: '🔮' },
    { id: 'topMovimientos', nombre: 'Top Movimientos', icono: '🏆' },
    { id: 'alertas', nombre: 'Alertas', icono: '⚠️' },
    { id: 'patrimonio', nombre: 'Patrimonio Neto', icono: '💰' },
    { id: 'flujoCaja', nombre: 'Flujo de Caja', icono: '💸' },
    { id: 'comparativaAnual', nombre: 'Comparativa Anual', icono: '📅' }
  ];

  if (loading) {
    return <div className="text-center py-8 text-text-secondary">Cargando análisis...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header con filtros */}
      <div className="bg-surface p-4 rounded-lg border border-border">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-2xl font-bold">📈 Análisis Avanzado</h2>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <label className="text-sm text-text-secondary">Mes:</label>
              <select
                value={filtros.mes}
                onChange={(e) => setFiltros({ ...filtros, mes: parseInt(e.target.value) })}
                className="px-3 py-1 bg-card border border-border rounded"
              >
                {Array.from({ length: 12 }, (_, i) => i + 1).map(m => (
                  <option key={m} value={m}>
                    {new Date(2000, m - 1).toLocaleDateString('es-ES', { month: 'long' })}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <label className="text-sm text-text-secondary">Año:</label>
              <input
                type="number"
                value={filtros.año}
                onChange={(e) => setFiltros({ ...filtros, año: parseInt(e.target.value) })}
                min="2000"
                max="2100"
                className="px-3 py-1 bg-card border border-border rounded w-24"
              />
            </div>

            <button
              onClick={cargarDatos}
              className="px-4 py-2 bg-accent hover:bg-accent/80 rounded transition-colors"
            >
              🔄 Actualizar
            </button>
          </div>
        </div>
      </div>

      {/* Navegación de vistas */}
      <div className="bg-surface p-2 rounded-lg border border-border">
        <div className="flex flex-wrap gap-2">
          {vistas.map(vista => (
            <button
              key={vista.id}
              onClick={() => setVistaActual(vista.id)}
              className={`px-4 py-2 rounded transition-colors ${
                vistaActual === vista.id
                  ? 'bg-accent text-white'
                  : 'bg-card hover:bg-card/80'
              }`}
            >
              {vista.icono} {vista.nombre}
            </button>
          ))}
        </div>
      </div>

      {/* Contenido principal */}
      <div className="bg-surface p-6 rounded-lg border border-border">
        {vistaActual === 'comparacion' && (
          <div>
            <h3 className="text-xl font-semibold mb-4">📊 Comparación Mes vs Mes Anterior</h3>
            <GraficaComparacionMensual datos={datos.comparacion} />
          </div>
        )}

        {vistaActual === 'proyecciones' && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-semibold">🔮 Proyecciones Futuras</h3>
              <select
                value={filtros.mesesProyeccion}
                onChange={(e) => setFiltros({ ...filtros, mesesProyeccion: parseInt(e.target.value) })}
                className="px-3 py-2 bg-card border border-border rounded"
              >
                <option value="3">3 meses</option>
                <option value="6">6 meses</option>
                <option value="12">12 meses</option>
              </select>
            </div>
            <GraficaProyecciones datos={datos.proyecciones} />
          </div>
        )}

        {vistaActual === 'topMovimientos' && (
          <div>
            <h3 className="text-xl font-semibold mb-4">🏆 Top 5 Movimientos del Mes</h3>
            <TablaTopMovimientos datos={datos.topMovimientos} />
          </div>
        )}

        {vistaActual === 'alertas' && (
          <div>
            <h3 className="text-xl font-semibold mb-4">⚠️ Alertas de Gastos Inusuales</h3>
            <PanelAlertasGastos datos={datos.alertas} />
          </div>
        )}

        {vistaActual === 'patrimonio' && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-semibold">💰 Evolución del Patrimonio Neto</h3>
              <select
                value={filtros.mesesHistoria}
                onChange={(e) => setFiltros({ ...filtros, mesesHistoria: parseInt(e.target.value) })}
                className="px-3 py-2 bg-card border border-border rounded"
              >
                <option value="6">6 meses</option>
                <option value="12">12 meses</option>
                <option value="24">24 meses</option>
                <option value="36">36 meses</option>
              </select>
            </div>
            <GraficaPatrimonioNeto datos={datos.patrimonio} />
          </div>
        )}

        {vistaActual === 'flujoCaja' && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-semibold">💸 Análisis de Flujo de Caja</h3>
              <select
                value={filtros.mesesHistoria}
                onChange={(e) => setFiltros({ ...filtros, mesesHistoria: parseInt(e.target.value) })}
                className="px-3 py-2 bg-card border border-border rounded"
              >
                <option value="6">6 meses</option>
                <option value="12">12 meses</option>
                <option value="24">24 meses</option>
                <option value="36">36 meses</option>
              </select>
            </div>
            <GraficaFlujoCaja datos={datos.flujoCaja} />
          </div>
        )}

        {vistaActual === 'comparativaAnual' && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-semibold">📅 Comparativa Anual</h3>
              <select
                value={filtros.añosComparar}
                onChange={(e) => setFiltros({ ...filtros, añosComparar: parseInt(e.target.value) })}
                className="px-3 py-2 bg-card border border-border rounded"
              >
                <option value="2">2 años</option>
                <option value="3">3 años</option>
                <option value="4">4 años</option>
                <option value="5">5 años</option>
              </select>
            </div>
            <GraficaComparativaAnual datos={datos.comparativaAnual} />
          </div>
        )}
      </div>
    </div>
  );
}

export default AnalisisAvanzado;
