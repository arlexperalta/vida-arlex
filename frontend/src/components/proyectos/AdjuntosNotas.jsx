import { useState, useEffect } from 'react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8001';

/**
 * Componente para gestionar adjuntos y notas de un proyecto
 *
 * Adjuntos: archivos relacionados al proyecto (imágenes, documentos, etc)
 * Notas: anotaciones de texto con timestamps
 */
function AdjuntosNotas({ proyectoId }) {
  const [vista, setVista] = useState('notas'); // 'notas' o 'adjuntos'
  const [adjuntos, setAdjuntos] = useState([]);
  const [notas, setNotas] = useState([]);
  const [loading, setLoading] = useState(false);

  // Estados para nuevos elementos
  const [nuevaNota, setNuevaNota] = useState('');
  const [nuevoAdjunto, setNuevoAdjunto] = useState({
    nombre_archivo: '',
    tipo_archivo: '',
    descripcion: '',
    ruta: ''
  });
  const [mostrarFormNota, setMostrarFormNota] = useState(false);
  const [mostrarFormAdjunto, setMostrarFormAdjunto] = useState(false);

  // Estado para edición de notas
  const [editandoNota, setEditandoNota] = useState(null);
  const [contenidoEditado, setContenidoEditado] = useState('');

  useEffect(() => {
    if (proyectoId) {
      cargarAdjuntos();
      cargarNotas();
    }
  }, [proyectoId]);

  const cargarAdjuntos = async () => {
    try {
      const response = await fetch(`${API_URL}/api/proyectos/${proyectoId}/adjuntos`);
      if (response.ok) {
        const data = await response.json();
        setAdjuntos(data);
      }
    } catch (error) {
      console.error('Error al cargar adjuntos:', error);
    }
  };

  const cargarNotas = async () => {
    try {
      const response = await fetch(`${API_URL}/api/proyectos/${proyectoId}/notas`);
      if (response.ok) {
        const data = await response.json();
        setNotas(data);
      }
    } catch (error) {
      console.error('Error al cargar notas:', error);
    }
  };

  // === NOTAS ===

  const crearNota = async (e) => {
    e.preventDefault();
    if (!nuevaNota.trim()) return;

    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/proyectos/${proyectoId}/notas`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contenido: nuevaNota })
      });

      if (response.ok) {
        const notaCreada = await response.json();
        setNotas([notaCreada, ...notas]);
        setNuevaNota('');
        setMostrarFormNota(false);
      } else {
        throw new Error('Error al crear nota');
      }
    } catch (error) {
      console.error('Error al crear nota:', error);
      alert('Error al crear la nota');
    } finally {
      setLoading(false);
    }
  };

  const actualizarNota = async (notaId) => {
    if (!contenidoEditado.trim()) return;

    try {
      const response = await fetch(`${API_URL}/api/proyectos/notas/${notaId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contenido: contenidoEditado })
      });

      if (response.ok) {
        const notaActualizada = await response.json();
        setNotas(notas.map(n => n.id === notaId ? notaActualizada : n));
        setEditandoNota(null);
        setContenidoEditado('');
      } else {
        throw new Error('Error al actualizar nota');
      }
    } catch (error) {
      console.error('Error al actualizar nota:', error);
      alert('Error al actualizar la nota');
    }
  };

  const eliminarNota = async (notaId) => {
    if (!confirm('¿Eliminar esta nota?')) return;

    try {
      const response = await fetch(`${API_URL}/api/proyectos/notas/${notaId}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        setNotas(notas.filter(n => n.id !== notaId));
      } else {
        throw new Error('Error al eliminar nota');
      }
    } catch (error) {
      console.error('Error al eliminar nota:', error);
      alert('Error al eliminar la nota');
    }
  };

  // === ADJUNTOS ===

  const manejarArchivoSeleccionado = (e) => {
    const archivo = e.target.files[0];
    if (!archivo) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      setNuevoAdjunto({
        nombre_archivo: archivo.name,
        tipo_archivo: archivo.type,
        descripcion: '',
        ruta: reader.result, // Base64
        tamaño: archivo.size
      });
    };
    reader.readAsDataURL(archivo);
  };

  const crearAdjunto = async (e) => {
    e.preventDefault();
    if (!nuevoAdjunto.nombre_archivo) {
      alert('Por favor selecciona un archivo');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/proyectos/${proyectoId}/adjuntos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nuevoAdjunto)
      });

      if (response.ok) {
        const adjuntoCreado = await response.json();
        setAdjuntos([adjuntoCreado, ...adjuntos]);
        setNuevoAdjunto({
          nombre_archivo: '',
          tipo_archivo: '',
          descripcion: '',
          ruta: ''
        });
        setMostrarFormAdjunto(false);
      } else {
        throw new Error('Error al crear adjunto');
      }
    } catch (error) {
      console.error('Error al crear adjunto:', error);
      alert('Error al subir el archivo');
    } finally {
      setLoading(false);
    }
  };

  const eliminarAdjunto = async (adjuntoId) => {
    if (!confirm('¿Eliminar este archivo?')) return;

    try {
      const response = await fetch(`${API_URL}/api/proyectos/adjuntos/${adjuntoId}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        setAdjuntos(adjuntos.filter(a => a.id !== adjuntoId));
      } else {
        throw new Error('Error al eliminar adjunto');
      }
    } catch (error) {
      console.error('Error al eliminar adjunto:', error);
      alert('Error al eliminar el archivo');
    }
  };

  const formatearFecha = (fecha) => {
    return new Date(fecha).toLocaleString('es-ES', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatearTamaño = (bytes) => {
    if (!bytes) return '-';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const obtenerIconoArchivo = (tipo) => {
    if (!tipo) return '📄';
    if (tipo.startsWith('image/')) return '🖼️';
    if (tipo.includes('pdf')) return '📕';
    if (tipo.includes('word') || tipo.includes('document')) return '📝';
    if (tipo.includes('excel') || tipo.includes('sheet')) return '📊';
    if (tipo.includes('zip') || tipo.includes('compressed')) return '🗜️';
    return '📄';
  };

  return (
    <div className="space-y-4">
      {/* Navegación de pestañas */}
      <div className="flex items-center gap-4 border-b border-border">
        <button
          onClick={() => setVista('notas')}
          className={`px-4 py-2 font-medium transition-colors ${
            vista === 'notas'
              ? 'border-b-2 border-accent text-accent'
              : 'text-text-secondary hover:text-text-primary'
          }`}
        >
          📝 Notas ({notas.length})
        </button>
        <button
          onClick={() => setVista('adjuntos')}
          className={`px-4 py-2 font-medium transition-colors ${
            vista === 'adjuntos'
              ? 'border-b-2 border-accent text-accent'
              : 'text-text-secondary hover:text-text-primary'
          }`}
        >
          📎 Adjuntos ({adjuntos.length})
        </button>
      </div>

      {/* VISTA DE NOTAS */}
      {vista === 'notas' && (
        <div className="space-y-4">
          {/* Botón para nueva nota */}
          <div className="flex justify-end">
            <button
              onClick={() => setMostrarFormNota(!mostrarFormNota)}
              className="px-4 py-2 bg-accent hover:bg-accent/80 rounded transition-colors"
            >
              {mostrarFormNota ? '✕ Cancelar' : '+ Nueva Nota'}
            </button>
          </div>

          {/* Formulario de nueva nota */}
          {mostrarFormNota && (
            <form onSubmit={crearNota} className="bg-surface p-4 rounded-lg border border-border space-y-3">
              <textarea
                value={nuevaNota}
                onChange={(e) => setNuevaNota(e.target.value)}
                placeholder="Escribe tu nota aquí..."
                className="w-full px-3 py-2 bg-card border border-border rounded min-h-[100px]"
                autoFocus
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMostrarFormNota(false);
                    setNuevaNota('');
                  }}
                  className="px-4 py-2 bg-card hover:bg-card/80 border border-border rounded transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={loading || !nuevaNota.trim()}
                  className="px-4 py-2 bg-accent hover:bg-accent/80 rounded transition-colors disabled:opacity-50"
                >
                  {loading ? 'Guardando...' : 'Guardar Nota'}
                </button>
              </div>
            </form>
          )}

          {/* Lista de notas */}
          {notas.length === 0 ? (
            <div className="bg-card border border-border rounded-lg p-8 text-center">
              <div className="text-6xl mb-4">📝</div>
              <p className="text-text-secondary">No hay notas aún</p>
              <p className="text-sm text-text-secondary mt-1">
                Agrega notas para documentar el progreso del proyecto
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {notas.map((nota) => (
                <div
                  key={nota.id}
                  className="bg-surface border border-border rounded-lg p-4 hover:shadow-md transition-shadow"
                >
                  {editandoNota === nota.id ? (
                    <div className="space-y-3">
                      <textarea
                        value={contenidoEditado}
                        onChange={(e) => setContenidoEditado(e.target.value)}
                        className="w-full px-3 py-2 bg-card border border-border rounded min-h-[100px]"
                        autoFocus
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => {
                            setEditandoNota(null);
                            setContenidoEditado('');
                          }}
                          className="px-3 py-1 bg-card hover:bg-card/80 border border-border rounded text-sm"
                        >
                          Cancelar
                        </button>
                        <button
                          onClick={() => actualizarNota(nota.id)}
                          className="px-3 py-1 bg-accent hover:bg-accent/80 rounded text-sm"
                        >
                          Guardar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-start justify-between gap-4">
                        <p className="flex-1 whitespace-pre-wrap">{nota.contenido}</p>
                        <div className="flex gap-2">
                          <button
                            onClick={() => {
                              setEditandoNota(nota.id);
                              setContenidoEditado(nota.contenido);
                            }}
                            className="text-accent hover:text-accent/80 text-sm"
                            title="Editar"
                          >
                            ✏️
                          </button>
                          <button
                            onClick={() => eliminarNota(nota.id)}
                            className="text-danger hover:text-danger/80 text-sm"
                            title="Eliminar"
                          >
                            🗑️
                          </button>
                        </div>
                      </div>
                      <div className="mt-3 flex items-center gap-3 text-xs text-text-secondary">
                        <span>📅 {formatearFecha(nota.fecha_creacion)}</span>
                        {nota.fecha_actualizacion && (
                          <span>✏️ Editado: {formatearFecha(nota.fecha_actualizacion)}</span>
                        )}
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* VISTA DE ADJUNTOS */}
      {vista === 'adjuntos' && (
        <div className="space-y-4">
          {/* Botón para nuevo adjunto */}
          <div className="flex justify-end">
            <button
              onClick={() => setMostrarFormAdjunto(!mostrarFormAdjunto)}
              className="px-4 py-2 bg-accent hover:bg-accent/80 rounded transition-colors"
            >
              {mostrarFormAdjunto ? '✕ Cancelar' : '+ Subir Archivo'}
            </button>
          </div>

          {/* Formulario de nuevo adjunto */}
          {mostrarFormAdjunto && (
            <form onSubmit={crearAdjunto} className="bg-surface p-4 rounded-lg border border-border space-y-3">
              <div>
                <label className="block text-sm font-medium mb-2">Seleccionar Archivo</label>
                <input
                  type="file"
                  onChange={manejarArchivoSeleccionado}
                  className="w-full px-3 py-2 bg-card border border-border rounded"
                  accept="*/*"
                />
                {nuevoAdjunto.nombre_archivo && (
                  <p className="text-sm text-text-secondary mt-2">
                    Archivo seleccionado: {nuevoAdjunto.nombre_archivo} ({formatearTamaño(nuevoAdjunto.tamaño)})
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Descripción (opcional)</label>
                <textarea
                  value={nuevoAdjunto.descripcion}
                  onChange={(e) => setNuevoAdjunto({ ...nuevoAdjunto, descripcion: e.target.value })}
                  placeholder="Describe el archivo..."
                  className="w-full px-3 py-2 bg-card border border-border rounded"
                  rows="2"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMostrarFormAdjunto(false);
                    setNuevoAdjunto({ nombre_archivo: '', tipo_archivo: '', descripcion: '', ruta: '' });
                  }}
                  className="px-4 py-2 bg-card hover:bg-card/80 border border-border rounded transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={loading || !nuevoAdjunto.nombre_archivo}
                  className="px-4 py-2 bg-accent hover:bg-accent/80 rounded transition-colors disabled:opacity-50"
                >
                  {loading ? 'Subiendo...' : 'Subir Archivo'}
                </button>
              </div>
            </form>
          )}

          {/* Lista de adjuntos */}
          {adjuntos.length === 0 ? (
            <div className="bg-card border border-border rounded-lg p-8 text-center">
              <div className="text-6xl mb-4">📎</div>
              <p className="text-text-secondary">No hay archivos adjuntos</p>
              <p className="text-sm text-text-secondary mt-1">
                Sube archivos relacionados al proyecto (imágenes, documentos, etc.)
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {adjuntos.map((adjunto) => (
                <div
                  key={adjunto.id}
                  className="bg-surface border border-border rounded-lg p-4 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start gap-3">
                    <div className="text-4xl">{obtenerIconoArchivo(adjunto.tipo_archivo)}</div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium truncate" title={adjunto.nombre_archivo}>
                        {adjunto.nombre_archivo}
                      </h4>
                      {adjunto.descripcion && (
                        <p className="text-sm text-text-secondary mt-1 line-clamp-2">
                          {adjunto.descripcion}
                        </p>
                      )}
                      <div className="mt-2 text-xs text-text-secondary space-y-1">
                        <div>📊 {formatearTamaño(adjunto.tamaño)}</div>
                        <div>📅 {formatearFecha(adjunto.fecha_creacion)}</div>
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 flex gap-2">
                    {adjunto.ruta && adjunto.ruta.startsWith('data:') && (
                      <a
                        href={adjunto.ruta}
                        download={adjunto.nombre_archivo}
                        className="flex-1 px-3 py-1 bg-accent/10 hover:bg-accent/20 text-accent rounded text-sm text-center transition-colors"
                      >
                        ⬇️ Descargar
                      </a>
                    )}
                    <button
                      onClick={() => eliminarAdjunto(adjunto.id)}
                      className="px-3 py-1 bg-danger/10 hover:bg-danger/20 text-danger rounded text-sm transition-colors"
                      title="Eliminar"
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default AdjuntosNotas;
