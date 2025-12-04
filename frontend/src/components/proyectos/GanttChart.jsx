import { useState, useEffect } from 'react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8001';

/**
 * Componente de Diagrama de Gantt
 *
 * Muestra una vista de línea de tiempo de subtareas con:
 * - Fechas de inicio y límite
 * - Dependencias entre tareas
 * - Progreso visual
 * - Tiempos estimados vs reales
 */
function GanttChart({ proyectoId }) {
  const [datosGantt, setDatosGantt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modoVista, setModoVista] = useState('mes'); // mes, semana, dia

  useEffect(() => {
    if (proyectoId) {
      cargarDatosGantt();
    }
  }, [proyectoId]);

  const cargarDatosGantt = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`${API_URL}/api/proyectos/analisis/gantt/${proyectoId}`);
      if (!response.ok) throw new Error('Error al cargar datos del Gantt');
      const data = await response.json();
      setDatosGantt(data);
    } catch (err) {
      console.error('Error al cargar Gantt:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const calcularAnchoBarra = (fechaInicio, fechaFin) => {
    if (!fechaInicio || !fechaFin) return 0;
    const inicio = new Date(fechaInicio);
    const fin = new Date(fechaFin);
    const dias = Math.ceil((fin - inicio) / (1000 * 60 * 60 * 24));
    return Math.max(dias * 20, 20); // 20px por día, mínimo 20px
  };

  const calcularPosicionBarra = (fechaInicio, fechaProyectoInicio) => {
    if (!fechaInicio || !fechaProyectoInicio) return 0;
    const inicio = new Date(fechaInicio);
    const proyectoInicio = new Date(fechaProyectoInicio);
    const dias = Math.ceil((inicio - proyectoInicio) / (1000 * 60 * 60 * 24));
    return Math.max(dias * 20, 0);
  };

  const formatearFecha = (fecha) => {
    if (!fecha) return '-';
    return new Date(fecha).toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  const obtenerColorProgreso = (progreso) => {
    if (progreso === 100) return 'bg-success';
    if (progreso >= 50) return 'bg-accent';
    return 'bg-gray-400';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-text-secondary">Cargando diagrama de Gantt...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-danger/10 border border-danger rounded-lg p-4">
        <p className="text-danger">Error: {error}</p>
        <button
          onClick={cargarDatosGantt}
          className="mt-2 px-4 py-2 bg-danger hover:bg-danger/80 text-white rounded transition-colors"
        >
          Reintentar
        </button>
      </div>
    );
  }

  if (!datosGantt || !datosGantt.tareas || datosGantt.tareas.length === 0) {
    return (
      <div className="bg-card border border-border rounded-lg p-8 text-center">
        <div className="text-6xl mb-4">📊</div>
        <p className="text-text-secondary">
          No hay subtareas con fechas para mostrar en el diagrama de Gantt.
        </p>
        <p className="text-sm text-text-secondary mt-2">
          Agrega fechas de inicio y límite a las subtareas para visualizarlas aquí.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header con información del proyecto */}
      <div className="bg-surface p-4 rounded-lg border border-border">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xl font-bold">{datosGantt.proyecto.nombre}</h3>
            <div className="flex items-center gap-4 mt-2 text-sm text-text-secondary">
              <span>📅 Inicio: {formatearFecha(datosGantt.proyecto.fecha_inicio)}</span>
              <span>🎯 Límite: {formatearFecha(datosGantt.proyecto.fecha_limite)}</span>
              <span>📋 {datosGantt.tareas.length} subtarea(s)</span>
            </div>
          </div>

          {/* Selector de modo de vista */}
          <div className="flex items-center gap-2">
            <label className="text-sm text-text-secondary">Vista:</label>
            <select
              value={modoVista}
              onChange={(e) => setModoVista(e.target.value)}
              className="px-3 py-2 bg-card border border-border rounded"
            >
              <option value="dia">Por Día</option>
              <option value="semana">Por Semana</option>
              <option value="mes">Por Mes</option>
            </select>
          </div>
        </div>
      </div>

      {/* Diagrama de Gantt */}
      <div className="bg-surface rounded-lg border border-border overflow-x-auto">
        <div className="min-w-max p-4">
          {/* Header de tareas */}
          <div className="grid grid-cols-12 gap-4 mb-4 pb-2 border-b border-border">
            <div className="col-span-3 font-semibold text-sm">Tarea</div>
            <div className="col-span-2 font-semibold text-sm text-center">Inicio</div>
            <div className="col-span-2 font-semibold text-sm text-center">Fin</div>
            <div className="col-span-1 font-semibold text-sm text-center">Progreso</div>
            <div className="col-span-2 font-semibold text-sm text-center">Tiempo (h)</div>
            <div className="col-span-2 font-semibold text-sm">Línea de Tiempo</div>
          </div>

          {/* Lista de tareas */}
          {datosGantt.tareas
            .filter(tarea => tarea.fecha_inicio && tarea.fecha_limite)
            .sort((a, b) => a.orden - b.orden)
            .map((tarea) => (
              <div
                key={tarea.id}
                className="grid grid-cols-12 gap-4 py-3 border-b border-border/50 hover:bg-card/50 transition-colors"
              >
                {/* Nombre de la tarea */}
                <div className="col-span-3">
                  <div className="flex items-center gap-2">
                    {tarea.completada ? (
                      <span className="text-success">✓</span>
                    ) : (
                      <span className="text-text-secondary">○</span>
                    )}
                    <div className="flex-1">
                      <div className="font-medium text-sm truncate">{tarea.nombre}</div>
                      {tarea.dependencias && tarea.dependencias.length > 0 && (
                        <div className="text-xs text-text-secondary">
                          🔗 {tarea.dependencias.length} dependencia(s)
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Fecha inicio */}
                <div className="col-span-2 text-center text-sm">
                  {formatearFecha(tarea.fecha_inicio)}
                </div>

                {/* Fecha límite */}
                <div className="col-span-2 text-center text-sm">
                  {formatearFecha(tarea.fecha_limite)}
                </div>

                {/* Progreso */}
                <div className="col-span-1 text-center">
                  <span
                    className={`inline-block px-2 py-1 rounded text-xs font-semibold ${
                      tarea.progreso === 100
                        ? 'bg-success/20 text-success'
                        : 'bg-accent/20 text-accent'
                    }`}
                  >
                    {tarea.progreso}%
                  </span>
                </div>

                {/* Tiempo estimado vs real */}
                <div className="col-span-2 text-center text-sm">
                  {tarea.tiempo_estimado ? (
                    <div className="flex items-center justify-center gap-1">
                      <span className="text-text-secondary">
                        {tarea.tiempo_estimado}h
                      </span>
                      {tarea.tiempo_real > 0 && (
                        <>
                          <span className="text-text-secondary">/</span>
                          <span
                            className={
                              tarea.tiempo_real > tarea.tiempo_estimado
                                ? 'text-danger'
                                : 'text-success'
                            }
                          >
                            {tarea.tiempo_real}h
                          </span>
                        </>
                      )}
                    </div>
                  ) : (
                    <span className="text-text-secondary">-</span>
                  )}
                </div>

                {/* Barra visual de tiempo */}
                <div className="col-span-2 relative h-8 flex items-center">
                  <div className="relative w-full bg-card rounded h-6 overflow-hidden">
                    <div
                      className={`absolute top-0 left-0 h-full ${obtenerColorProgreso(
                        tarea.progreso
                      )} rounded transition-all`}
                      style={{ width: `${tarea.progreso}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
        </div>

        {/* Leyenda */}
        <div className="p-4 bg-card/50 border-t border-border">
          <div className="flex items-center gap-6 text-xs text-text-secondary">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-success rounded"></div>
              <span>Completada (100%)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-accent rounded"></div>
              <span>En Progreso (&lt;100%)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-success font-semibold">✓</span>
              <span>Tarea completada</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-text-secondary">○</span>
              <span>Tarea pendiente</span>
            </div>
            <div className="flex items-center gap-2">
              <span>🔗</span>
              <span>Tiene dependencias</span>
            </div>
          </div>
        </div>
      </div>

      {/* Sección de dependencias detectadas */}
      {datosGantt.tareas.some(t => t.dependencias && t.dependencias.length > 0) && (
        <div className="bg-surface p-4 rounded-lg border border-border">
          <h4 className="font-semibold mb-3 flex items-center gap-2">
            <span>🔗</span>
            Dependencias Detectadas
          </h4>
          <div className="space-y-2 text-sm">
            {datosGantt.tareas
              .filter(t => t.dependencias && t.dependencias.length > 0)
              .map(tarea => (
                <div key={tarea.id} className="flex items-center gap-2 text-text-secondary">
                  <span className="text-accent">→</span>
                  <span className="font-medium">{tarea.nombre}</span>
                  <span>depende de</span>
                  <span className="text-accent font-medium">
                    {tarea.dependencias.length} tarea(s)
                  </span>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default GanttChart;
