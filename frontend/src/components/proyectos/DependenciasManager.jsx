import { useState, useEffect } from 'react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8001';

/**
 * Componente para gestionar dependencias entre subtareas
 *
 * Permite crear, visualizar y eliminar dependencias con diferentes tipos:
 * - Fin a Inicio: La tarea bloqueadora debe terminar antes de que la dependiente empiece
 * - Inicio a Inicio: Ambas deben empezar al mismo tiempo
 * - Fin a Fin: Ambas deben terminar al mismo tiempo
 * - Inicio a Fin: La bloqueadora debe empezar antes de que la dependiente termine
 */
function DependenciasManager({ proyectoId, subtareas, onDependenciaCreada, onDependenciaEliminada }) {
  const [dependencias, setDependencias] = useState([]);
  const [loading, setLoading] = useState(false);
  const [mostrarFormulario, setMostrarFormulario] = useState(false);

  // Formulario de nueva dependencia
  const [nuevaDependencia, setNuevaDependencia] = useState({
    subtarea_bloqueadora_id: '',
    subtarea_dependiente_id: '',
    tipo: 'FIN_A_INICIO',
    retraso_dias: 0
  });

  useEffect(() => {
    if (proyectoId) {
      cargarTodasDependencias();
    }
  }, [proyectoId]);

  const cargarTodasDependencias = async () => {
    try {
      // Cargar dependencias de todas las subtareas
      const promesas = subtareas.map(subtarea =>
        fetch(`${API_URL}/api/proyectos/subtareas/${subtarea.id}/dependencias`)
          .then(r => r.ok ? r.json() : [])
      );

      const resultados = await Promise.all(promesas);

      // Combinar y eliminar duplicados
      const todasDependencias = resultados.flat();
      const dependenciasUnicas = todasDependencias.filter(
        (dep, index, self) => index === self.findIndex(d => d.id === dep.id)
      );

      setDependencias(dependenciasUnicas);
    } catch (error) {
      console.error('Error al cargar dependencias:', error);
    }
  };

  const crearDependencia = async (e) => {
    e.preventDefault();

    if (!nuevaDependencia.subtarea_bloqueadora_id || !nuevaDependencia.subtarea_dependiente_id) {
      alert('Por favor selecciona ambas subtareas');
      return;
    }

    if (nuevaDependencia.subtarea_bloqueadora_id === nuevaDependencia.subtarea_dependiente_id) {
      alert('Una subtarea no puede depender de sí misma');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(
        `${API_URL}/api/proyectos/subtareas/${nuevaDependencia.subtarea_dependiente_id}/dependencias`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(nuevaDependencia)
        }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Error al crear dependencia');
      }

      const dependenciaCreada = await response.json();
      setDependencias([...dependencias, dependenciaCreada]);

      // Resetear formulario
      setNuevaDependencia({
        subtarea_bloqueadora_id: '',
        subtarea_dependiente_id: '',
        tipo: 'FIN_A_INICIO',
        retraso_dias: 0
      });
      setMostrarFormulario(false);

      if (onDependenciaCreada) onDependenciaCreada(dependenciaCreada);

      alert('Dependencia creada exitosamente');
    } catch (error) {
      console.error('Error al crear dependencia:', error);
      alert(`Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const eliminarDependencia = async (dependenciaId) => {
    if (!confirm('¿Estás seguro de eliminar esta dependencia?')) return;

    try {
      const response = await fetch(`${API_URL}/api/proyectos/dependencias/${dependenciaId}`, {
        method: 'DELETE'
      });

      if (!response.ok) throw new Error('Error al eliminar dependencia');

      setDependencias(dependencias.filter(d => d.id !== dependenciaId));

      if (onDependenciaEliminada) onDependenciaEliminada(dependenciaId);

      alert('Dependencia eliminada');
    } catch (error) {
      console.error('Error al eliminar dependencia:', error);
      alert('Error al eliminar la dependencia');
    }
  };

  const obtenerNombreSubtarea = (subtareaId) => {
    const subtarea = subtareas.find(s => s.id === subtareaId);
    return subtarea ? subtarea.nombre : 'Desconocida';
  };

  const getTipoLabel = (tipo) => {
    const tipos = {
      'FIN_A_INICIO': 'Fin → Inicio',
      'INICIO_A_INICIO': 'Inicio ↔ Inicio',
      'FIN_A_FIN': 'Fin ↔ Fin',
      'INICIO_A_FIN': 'Inicio → Fin'
    };
    return tipos[tipo] || tipo;
  };

  const getTipoDescripcion = (tipo) => {
    const descripciones = {
      'FIN_A_INICIO': 'La bloqueadora debe terminar antes de que la dependiente empiece',
      'INICIO_A_INICIO': 'Ambas deben empezar al mismo tiempo',
      'FIN_A_FIN': 'Ambas deben terminar al mismo tiempo',
      'INICIO_A_FIN': 'La bloqueadora debe empezar antes de que la dependiente termine'
    };
    return descripciones[tipo] || '';
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-xl font-bold flex items-center gap-2">
          <span>🔗</span>
          Dependencias entre Tareas
        </h3>
        <button
          onClick={() => setMostrarFormulario(!mostrarFormulario)}
          className="px-4 py-2 bg-accent hover:bg-accent/80 rounded transition-colors"
        >
          {mostrarFormulario ? '✕ Cancelar' : '+ Nueva Dependencia'}
        </button>
      </div>

      {/* Formulario de nueva dependencia */}
      {mostrarFormulario && (
        <form onSubmit={crearDependencia} className="bg-surface p-4 rounded-lg border border-border space-y-4">
          <h4 className="font-semibold">Crear Nueva Dependencia</h4>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Subtarea bloqueadora */}
            <div>
              <label className="block text-sm font-medium mb-2">
                Tarea Bloqueadora (debe completarse primero)
              </label>
              <select
                value={nuevaDependencia.subtarea_bloqueadora_id}
                onChange={(e) => setNuevaDependencia({
                  ...nuevaDependencia,
                  subtarea_bloqueadora_id: e.target.value
                })}
                className="w-full px-3 py-2 bg-card border border-border rounded"
                required
              >
                <option value="">Seleccionar tarea...</option>
                {subtareas.map(subtarea => (
                  <option key={subtarea.id} value={subtarea.id}>
                    {subtarea.nombre} {subtarea.completada ? '✓' : ''}
                  </option>
                ))}
              </select>
            </div>

            {/* Subtarea dependiente */}
            <div>
              <label className="block text-sm font-medium mb-2">
                Tarea Dependiente (espera a la bloqueadora)
              </label>
              <select
                value={nuevaDependencia.subtarea_dependiente_id}
                onChange={(e) => setNuevaDependencia({
                  ...nuevaDependencia,
                  subtarea_dependiente_id: e.target.value
                })}
                className="w-full px-3 py-2 bg-card border border-border rounded"
                required
              >
                <option value="">Seleccionar tarea...</option>
                {subtareas.map(subtarea => (
                  <option key={subtarea.id} value={subtarea.id}>
                    {subtarea.nombre} {subtarea.completada ? '✓' : ''}
                  </option>
                ))}
              </select>
            </div>

            {/* Tipo de dependencia */}
            <div>
              <label className="block text-sm font-medium mb-2">Tipo de Dependencia</label>
              <select
                value={nuevaDependencia.tipo}
                onChange={(e) => setNuevaDependencia({
                  ...nuevaDependencia,
                  tipo: e.target.value
                })}
                className="w-full px-3 py-2 bg-card border border-border rounded"
              >
                <option value="FIN_A_INICIO">Fin → Inicio (Más común)</option>
                <option value="INICIO_A_INICIO">Inicio ↔ Inicio</option>
                <option value="FIN_A_FIN">Fin ↔ Fin</option>
                <option value="INICIO_A_FIN">Inicio → Fin</option>
              </select>
              <p className="text-xs text-text-secondary mt-1">
                {getTipoDescripcion(nuevaDependencia.tipo)}
              </p>
            </div>

            {/* Retraso en días */}
            <div>
              <label className="block text-sm font-medium mb-2">
                Retraso Permitido (días)
              </label>
              <input
                type="number"
                min="0"
                value={nuevaDependencia.retraso_dias}
                onChange={(e) => setNuevaDependencia({
                  ...nuevaDependencia,
                  retraso_dias: parseInt(e.target.value) || 0
                })}
                className="w-full px-3 py-2 bg-card border border-border rounded"
              />
              <p className="text-xs text-text-secondary mt-1">
                Días de margen entre tareas
              </p>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setMostrarFormulario(false)}
              className="px-4 py-2 bg-card hover:bg-card/80 border border-border rounded transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 bg-accent hover:bg-accent/80 rounded transition-colors disabled:opacity-50"
            >
              {loading ? 'Creando...' : 'Crear Dependencia'}
            </button>
          </div>
        </form>
      )}

      {/* Lista de dependencias existentes */}
      <div className="bg-surface rounded-lg border border-border overflow-hidden">
        {dependencias.length === 0 ? (
          <div className="p-8 text-center text-text-secondary">
            <div className="text-5xl mb-3">🔗</div>
            <p>No hay dependencias configuradas</p>
            <p className="text-sm mt-1">
              Las dependencias permiten establecer relaciones entre tareas
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-card">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Tarea Bloqueadora</th>
                  <th className="px-4 py-3 text-center text-sm font-semibold">Tipo</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Tarea Dependiente</th>
                  <th className="px-4 py-3 text-center text-sm font-semibold">Retraso</th>
                  <th className="px-4 py-3 text-center text-sm font-semibold">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {dependencias.map((dep) => (
                  <tr key={dep.id} className="hover:bg-card/50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="font-medium">{obtenerNombreSubtarea(dep.subtarea_bloqueadora_id)}</div>
                      <div className="text-xs text-text-secondary">
                        {subtareas.find(s => s.id === dep.subtarea_bloqueadora_id)?.completada ? (
                          <span className="text-success">✓ Completada</span>
                        ) : (
                          <span className="text-warning">○ Pendiente</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="inline-block px-3 py-1 bg-accent/20 text-accent rounded text-sm font-medium">
                        {getTipoLabel(dep.tipo)}
                      </div>
                      <div className="text-xs text-text-secondary mt-1">
                        {getTipoDescripcion(dep.tipo)}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium">{obtenerNombreSubtarea(dep.subtarea_dependiente_id)}</div>
                      <div className="text-xs text-text-secondary">
                        {subtareas.find(s => s.id === dep.subtarea_dependiente_id)?.completada ? (
                          <span className="text-success">✓ Completada</span>
                        ) : (
                          <span className="text-warning">○ Pendiente</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="text-sm">{dep.retraso_dias} día(s)</span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button
                        onClick={() => eliminarDependencia(dep.id)}
                        className="px-3 py-1 bg-danger/10 hover:bg-danger/20 text-danger rounded text-sm transition-colors"
                        title="Eliminar dependencia"
                      >
                        🗑️ Eliminar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Ayuda */}
      <div className="bg-card/50 border border-border rounded-lg p-4">
        <h4 className="font-semibold text-sm mb-2 flex items-center gap-2">
          <span>💡</span>
          Tipos de Dependencias
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-text-secondary">
          <div>
            <span className="font-semibold text-accent">Fin → Inicio:</span> La tarea bloqueadora debe
            finalizar antes de que la dependiente pueda iniciar (más común).
          </div>
          <div>
            <span className="font-semibold text-accent">Inicio ↔ Inicio:</span> Ambas tareas deben
            empezar al mismo tiempo.
          </div>
          <div>
            <span className="font-semibold text-accent">Fin ↔ Fin:</span> Ambas tareas deben
            terminar al mismo tiempo.
          </div>
          <div>
            <span className="font-semibold text-accent">Inicio → Fin:</span> La bloqueadora debe
            empezar antes de que la dependiente pueda terminar.
          </div>
        </div>
      </div>
    </div>
  );
}

export default DependenciasManager;
