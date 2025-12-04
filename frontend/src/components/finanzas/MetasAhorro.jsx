import { useState, useEffect } from 'react';
import MetaAhorroForm from './MetaAhorroForm';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8001';

function MetasAhorro({ cuentas }) {
  const [metas, setMetas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [metaEditar, setMetaEditar] = useState(null);
  const [filtroEstado, setFiltroEstado] = useState('activa');
  const [metaAbonar, setMetaAbonar] = useState(null);
  const [montoAbonar, setMontoAbonar] = useState('');

  useEffect(() => {
    cargarMetas();
  }, [filtroEstado]);

  const cargarMetas = async () => {
    try {
      const url = filtroEstado
        ? `${API_URL}/api/finanzas/metas?estado=${filtroEstado}`
        : `${API_URL}/api/finanzas/metas`;

      const response = await fetch(url);
      const data = await response.json();
      setMetas(data);
    } catch (error) {
      console.error('Error al cargar metas:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (formData) => {
    try {
      const url = metaEditar
        ? `${API_URL}/api/finanzas/metas/${metaEditar.id}`
        : `${API_URL}/api/finanzas/metas`;

      const response = await fetch(url, {
        method: metaEditar ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        cargarMetas();
        setShowForm(false);
        setMetaEditar(null);
      }
    } catch (error) {
      console.error('Error al guardar meta:', error);
    }
  };

  const handleEliminar = async (id) => {
    if (!confirm('¿Estás seguro de eliminar esta meta?')) return;

    try {
      const response = await fetch(`${API_URL}/api/finanzas/metas/${id}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        cargarMetas();
      }
    } catch (error) {
      console.error('Error al eliminar meta:', error);
    }
  };

  const handleAbonar = async () => {
    if (!montoAbonar || parseFloat(montoAbonar) <= 0) return;

    try {
      const response = await fetch(
        `${API_URL}/api/finanzas/metas/${metaAbonar.id}/abonar?monto=${montoAbonar}`,
        { method: 'POST' }
      );

      if (response.ok) {
        cargarMetas();
        setMetaAbonar(null);
        setMontoAbonar('');
      }
    } catch (error) {
      console.error('Error al abonar:', error);
    }
  };

  const handleEditar = (meta) => {
    setMetaEditar(meta);
    setShowForm(true);
  };

  if (loading) {
    return <div className="text-center py-4">Cargando metas...</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-xl font-semibold">Metas de Ahorro</h3>
        <button
          onClick={() => {
            setMetaEditar(null);
            setShowForm(!showForm);
          }}
          className="bg-green-500 text-white px-4 py-2 rounded-lg hover:bg-green-600 transition-colors"
        >
          {showForm ? 'Cancelar' : '+ Nueva Meta'}
        </button>
      </div>

      {/* Filtros */}
      <div className="flex gap-2">
        {['activa', 'completada', 'cancelada'].map(estado => (
          <button
            key={estado}
            onClick={() => setFiltroEstado(estado)}
            className={`px-4 py-2 rounded-lg transition-colors ${
              filtroEstado === estado
                ? 'bg-green-500 text-white'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            {estado.charAt(0).toUpperCase() + estado.slice(1)}s
          </button>
        ))}
      </div>

      {showForm && (
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h4 className="text-lg font-semibold mb-4">
            {metaEditar ? 'Editar' : 'Nueva'} Meta
          </h4>
          <MetaAhorroForm
            metaEditar={metaEditar}
            onSubmit={handleSubmit}
            onCancel={() => {
              setShowForm(false);
              setMetaEditar(null);
            }}
            cuentas={cuentas}
          />
        </div>
      )}

      {/* Modal de Abonar */}
      {metaAbonar && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg shadow-xl max-w-md w-full mx-4">
            <h4 className="text-lg font-semibold mb-4">Abonar a {metaAbonar.nombre}</h4>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Monto a abonar
                </label>
                <input
                  type="number"
                  value={montoAbonar}
                  onChange={(e) => setMontoAbonar(e.target.value)}
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  autoFocus
                />
              </div>

              <div className="flex gap-2">
                <button
                  onClick={handleAbonar}
                  className="flex-1 bg-green-500 text-white px-4 py-2 rounded-lg hover:bg-green-600 transition-colors"
                >
                  Abonar
                </button>
                <button
                  onClick={() => {
                    setMetaAbonar(null);
                    setMontoAbonar('');
                  }}
                  className="flex-1 bg-gray-200 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-300 transition-colors"
                >
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {metas.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          No hay metas {filtroEstado}s. ¡Crea una nueva meta!
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {metas.map(meta => (
            <div
              key={meta.id}
              className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition-shadow"
              style={{ borderLeft: `4px solid ${meta.color}` }}
            >
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center gap-3">
                  <span className="text-3xl">{meta.icono}</span>
                  <div>
                    <h4 className="text-lg font-semibold">{meta.nombre}</h4>
                    {meta.descripcion && (
                      <p className="text-sm text-gray-600">{meta.descripcion}</p>
                    )}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleEditar(meta)}
                    className="text-blue-500 hover:text-blue-700"
                  >
                    ✏️
                  </button>
                  <button
                    onClick={() => handleEliminar(meta.id)}
                    className="text-red-500 hover:text-red-700"
                  >
                    🗑️
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Objetivo:</span>
                  <span className="font-semibold">
                    {meta.moneda === 'usd' ? '$' : 'Bs'} {meta.monto_objetivo.toFixed(2)}
                  </span>
                </div>

                <div className="flex justify-between text-sm">
                  <span>Actual:</span>
                  <span className="font-semibold text-green-600">
                    {meta.moneda === 'usd' ? '$' : 'Bs'} {meta.monto_actual.toFixed(2)}
                  </span>
                </div>

                <div className="flex justify-between text-sm">
                  <span>Falta:</span>
                  <span className="font-semibold text-gray-700">
                    {meta.moneda === 'usd' ? '$' : 'Bs'}{' '}
                    {(meta.monto_objetivo - meta.monto_actual).toFixed(2)}
                  </span>
                </div>

                {meta.fecha_limite && (
                  <div className="flex justify-between text-sm">
                    <span>Fecha límite:</span>
                    <span>{new Date(meta.fecha_limite).toLocaleDateString('es-ES')}</span>
                  </div>
                )}

                {/* Barra de progreso */}
                <div className="mt-3">
                  <div className="flex justify-between text-xs text-gray-600 mb-1">
                    <span>{meta.porcentaje_progreso.toFixed(1)}% completado</span>
                    <span className={`font-semibold ${
                      meta.estado === 'completada' ? 'text-green-600' : 'text-gray-600'
                    }`}>
                      {meta.estado === 'completada' ? '✅ Completada' : meta.estado}
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                    <div
                      className="h-full transition-all bg-gradient-to-r from-green-400 to-green-600"
                      style={{ width: `${Math.min(meta.porcentaje_progreso, 100)}%` }}
                    />
                  </div>
                </div>

                {/* Botón Abonar */}
                {meta.estado === 'activa' && (
                  <button
                    onClick={() => setMetaAbonar(meta)}
                    className="w-full mt-3 bg-green-500 text-white px-4 py-2 rounded-lg hover:bg-green-600 transition-colors"
                  >
                    💰 Abonar
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default MetasAhorro;
