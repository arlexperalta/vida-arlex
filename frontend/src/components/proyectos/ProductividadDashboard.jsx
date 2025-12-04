import { useState, useEffect } from 'react';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8001';

const COLORS = {
  completados: '#10B981',
  en_progreso: '#3B82F6',
  pendientes: '#6B7280',
  pausados: '#F59E0B',
  accent: '#8B5CF6',
  success: '#10B981',
  danger: '#EF4444'
};

/**
 * Dashboard de Productividad
 *
 * Muestra análisis de rendimiento de proyectos:
 * - Tasa de completación
 * - Tiempo promedio de finalización
 * - Eficiencia (tiempo estimado vs real)
 * - Proyectos por estado
 * - Análisis de tiempo tracking
 */
function ProductividadDashboard() {
  const [loading, setLoading] = useState(true);
  const [datosProductividad, setDatosProductividad] = useState(null);
  const [datosTiempoTracking, setDatosTiempoTracking] = useState(null);
  const [periodoDias, setPeriodoDias] = useState(30);

  useEffect(() => {
    cargarDatos();
  }, [periodoDias]);

  const cargarDatos = async () => {
    setLoading(true);
    try {
      const [productividad, tiempoTracking] = await Promise.all([
        fetch(`${API_URL}/api/proyectos/analisis/productividad?dias=${periodoDias}`).then(r => r.json()),
        fetch(`${API_URL}/api/proyectos/analisis/tiempo-tracking`).then(r => r.json())
      ]);

      setDatosProductividad(productividad);
      setDatosTiempoTracking(tiempoTracking);
    } catch (error) {
      console.error('Error al cargar datos de productividad:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-text-secondary">Cargando análisis de productividad...</div>
      </div>
    );
  }

  if (!datosProductividad) {
    return (
      <div className="bg-danger/10 border border-danger rounded-lg p-4">
        <p className="text-danger">Error al cargar los datos de productividad</p>
      </div>
    );
  }

  // Preparar datos para gráficas
  const datosEstado = [
    { name: 'Pendientes', value: datosProductividad.proyectos_por_estado.pendientes, color: COLORS.pendientes },
    { name: 'En Progreso', value: datosProductividad.proyectos_por_estado.en_progreso, color: COLORS.en_progreso },
    { name: 'Completados', value: datosProductividad.proyectos_por_estado.completados, color: COLORS.completados },
    { name: 'Pausados', value: datosProductividad.proyectos_por_estado.pausados, color: COLORS.pausados }
  ];

  return (
    <div className="space-y-6">
      {/* Header con filtros */}
      <div className="bg-surface p-4 rounded-lg border border-border">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <span>📊</span>
            Dashboard de Productividad
          </h2>

          <div className="flex items-center gap-3">
            <label className="text-sm text-text-secondary">Período:</label>
            <select
              value={periodoDias}
              onChange={(e) => setPeriodoDias(parseInt(e.target.value))}
              className="px-3 py-2 bg-card border border-border rounded"
            >
              <option value="7">Últimos 7 días</option>
              <option value="30">Últimos 30 días</option>
              <option value="60">Últimos 60 días</option>
              <option value="90">Últimos 90 días</option>
              <option value="180">Últimos 6 meses</option>
              <option value="365">Último año</option>
            </select>
            <button
              onClick={cargarDatos}
              className="px-4 py-2 bg-accent hover:bg-accent/80 rounded transition-colors"
            >
              🔄 Actualizar
            </button>
          </div>
        </div>
      </div>

      {/* Tarjetas de métricas clave */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-blue-500/10 to-blue-500/5 border border-blue-500/20 rounded-lg p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-3xl">📈</span>
            <span className="text-sm text-text-secondary">Proyectos</span>
          </div>
          <div className="text-3xl font-bold">{datosProductividad.total_proyectos}</div>
          <div className="text-sm text-text-secondary mt-1">
            Últimos {periodoDias} días
          </div>
        </div>

        <div className="bg-gradient-to-br from-green-500/10 to-green-500/5 border border-green-500/20 rounded-lg p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-3xl">✅</span>
            <span className="text-sm text-text-secondary">Tasa Completación</span>
          </div>
          <div className="text-3xl font-bold">{datosProductividad.tasa_completacion}%</div>
          <div className="text-sm text-text-secondary mt-1">
            {datosProductividad.proyectos_por_estado.completados} completados
          </div>
        </div>

        <div className="bg-gradient-to-br from-purple-500/10 to-purple-500/5 border border-purple-500/20 rounded-lg p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-3xl">⏱️</span>
            <span className="text-sm text-text-secondary">Tiempo Promedio</span>
          </div>
          <div className="text-3xl font-bold">{datosProductividad.tiempo_promedio_finalizacion_dias}</div>
          <div className="text-sm text-text-secondary mt-1">días para completar</div>
        </div>

        <div className="bg-gradient-to-br from-orange-500/10 to-orange-500/5 border border-orange-500/20 rounded-lg p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-3xl">⚡</span>
            <span className="text-sm text-text-secondary">Eficiencia</span>
          </div>
          <div className="text-3xl font-bold">{datosProductividad.eficiencia_porcentaje}%</div>
          <div className="text-sm text-text-secondary mt-1">
            {datosProductividad.subtareas_analizadas} subtareas
          </div>
        </div>
      </div>

      {/* Gráfica de distribución por estado */}
      <div className="bg-surface p-6 rounded-lg border border-border">
        <h3 className="text-xl font-semibold mb-4">📊 Distribución de Proyectos por Estado</h3>
        <ResponsiveContainer width="100%" height={300}>
          <PieChart>
            <Pie
              data={datosEstado}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={({ name, value, percent }) =>
                value > 0 ? `${name}: ${value} (${(percent * 100).toFixed(0)}%)` : null
              }
              outerRadius={100}
              fill="#8884d8"
              dataKey="value"
            >
              {datosEstado.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
      </div>

      {/* Análisis de Tiempo Tracking */}
      {datosTiempoTracking && datosTiempoTracking.subtareas_analizadas > 0 && (
        <>
          {/* Resumen de tiempo */}
          <div className="bg-surface p-6 rounded-lg border border-border">
            <h3 className="text-xl font-semibold mb-4">⏱️ Análisis de Tiempo</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-card p-4 rounded">
                <div className="text-sm text-text-secondary mb-1">Tiempo Estimado Total</div>
                <div className="text-2xl font-bold text-accent">
                  {datosProductividad.tiempo_estimado_total_horas.toFixed(1)}h
                </div>
              </div>
              <div className="bg-card p-4 rounded">
                <div className="text-sm text-text-secondary mb-1">Tiempo Real Total</div>
                <div className="text-2xl font-bold text-accent">
                  {datosProductividad.tiempo_real_total_horas.toFixed(1)}h
                </div>
              </div>
              <div className="bg-card p-4 rounded">
                <div className="text-sm text-text-secondary mb-1">Diferencia</div>
                <div className={`text-2xl font-bold ${
                  datosProductividad.tiempo_real_total_horas > datosProductividad.tiempo_estimado_total_horas
                    ? 'text-danger'
                    : 'text-success'
                }`}>
                  {(datosProductividad.tiempo_real_total_horas - datosProductividad.tiempo_estimado_total_horas).toFixed(1)}h
                </div>
              </div>
            </div>
          </div>

          {/* Top proyectos por precisión */}
          {datosTiempoTracking.proyectos && datosTiempoTracking.proyectos.length > 0 && (
            <div className="bg-surface p-6 rounded-lg border border-border">
              <h3 className="text-xl font-semibold mb-4">🎯 Proyectos por Precisión de Estimación</h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-card">
                    <tr>
                      <th className="px-4 py-3 text-left text-sm font-semibold">Proyecto</th>
                      <th className="px-4 py-3 text-center text-sm font-semibold">Estimado</th>
                      <th className="px-4 py-3 text-center text-sm font-semibold">Real</th>
                      <th className="px-4 py-3 text-center text-sm font-semibold">Precisión</th>
                      <th className="px-4 py-3 text-center text-sm font-semibold">Subtareas</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {datosTiempoTracking.proyectos.slice(0, 10).map((proyecto) => (
                      <tr key={proyecto.proyecto_id} className="hover:bg-card/50">
                        <td className="px-4 py-3 font-medium">{proyecto.proyecto_nombre}</td>
                        <td className="px-4 py-3 text-center">{proyecto.tiempo_estimado_total}h</td>
                        <td className="px-4 py-3 text-center">{proyecto.tiempo_real_total}h</td>
                        <td className="px-4 py-3 text-center">
                          <span
                            className={`inline-block px-3 py-1 rounded text-sm font-semibold ${
                              proyecto.precision_porcentaje >= 90 && proyecto.precision_porcentaje <= 110
                                ? 'bg-success/20 text-success'
                                : proyecto.precision_porcentaje >= 80 && proyecto.precision_porcentaje <= 120
                                ? 'bg-warning/20 text-warning'
                                : 'bg-danger/20 text-danger'
                            }`}
                          >
                            {proyecto.precision_porcentaje.toFixed(0)}%
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center text-text-secondary">
                          {proyecto.subtareas_count}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mt-4 p-3 bg-card/50 rounded text-sm text-text-secondary">
                <strong>Nota:</strong> 100% = estimación perfecta. Valores entre 90-110% son excelentes.
              </div>
            </div>
          )}

          {/* Top desviaciones */}
          {datosTiempoTracking.top_desviaciones && datosTiempoTracking.top_desviaciones.length > 0 && (
            <div className="bg-surface p-6 rounded-lg border border-border">
              <h3 className="text-xl font-semibold mb-4">⚠️ Subtareas con Mayor Desviación</h3>
              <div className="space-y-2">
                {datosTiempoTracking.top_desviaciones.slice(0, 10).map((subtarea, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-card rounded hover:bg-card/80">
                    <div className="flex-1">
                      <div className="font-medium">{subtarea.nombre}</div>
                      <div className="text-sm text-text-secondary">
                        Estimado: {subtarea.tiempo_estimado}h | Real: {subtarea.tiempo_real}h
                      </div>
                    </div>
                    <div className={`px-3 py-1 rounded font-semibold ${
                      subtarea.desviacion_porcentaje > 0
                        ? 'bg-danger/20 text-danger'
                        : 'bg-success/20 text-success'
                    }`}>
                      {subtarea.desviacion_porcentaje > 0 ? '+' : ''}{subtarea.desviacion_porcentaje.toFixed(0)}%
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* Mensaje si no hay datos de tiempo tracking */}
      {datosTiempoTracking && datosTiempoTracking.subtareas_analizadas === 0 && (
        <div className="bg-card border border-border rounded-lg p-8 text-center">
          <div className="text-6xl mb-4">⏱️</div>
          <p className="text-text-secondary">
            No hay suficientes datos de tiempo para análisis detallado
          </p>
          <p className="text-sm text-text-secondary mt-2">
            Agrega tiempos estimados y reales a las subtareas para ver análisis de eficiencia
          </p>
        </div>
      )}
    </div>
  );
}

export default ProductividadDashboard;
