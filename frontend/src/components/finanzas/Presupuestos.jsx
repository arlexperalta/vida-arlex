import { useState, useEffect } from 'react';
import PresupuestoForm from './PresupuestoForm';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8001';

function Presupuestos({ categorias }) {
  const [presupuestos, setPresupuestos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [presupuestoEditar, setPresupuestoEditar] = useState(null);
  const [mesSeleccionado, setMesSeleccionado] = useState(new Date().getMonth() + 1);
  const [añoSeleccionado, setAñoSeleccionado] = useState(new Date().getFullYear());

  useEffect(() => {
    cargarPresupuestos();
  }, [mesSeleccionado, añoSeleccionado]);

  const cargarPresupuestos = async () => {
    try {
      const response = await fetch(
        `${API_URL}/api/finanzas/presupuestos?mes=${mesSeleccionado}&año=${añoSeleccionado}`
      );
      const data = await response.json();
      setPresupuestos(data);
    } catch (error) {
      console.error('Error al cargar presupuestos:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (formData) => {
    try {
      const url = presupuestoEditar
        ? `${API_URL}/api/finanzas/presupuestos/${presupuestoEditar.id}`
        : `${API_URL}/api/finanzas/presupuestos`;

      const response = await fetch(url, {
        method: presupuestoEditar ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        cargarPresupuestos();
        setShowForm(false);
        setPresupuestoEditar(null);
      }
    } catch (error) {
      console.error('Error al guardar presupuesto:', error);
    }
  };

  const handleEliminar = async (id) => {
    if (!confirm('¿Estás seguro de eliminar este presupuesto?')) return;

    try {
      const response = await fetch(`${API_URL}/api/finanzas/presupuestos/${id}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        cargarPresupuestos();
      }
    } catch (error) {
      console.error('Error al eliminar presupuesto:', error);
    }
  };

  const handleEditar = (presupuesto) => {
    setPresupuestoEditar(presupuesto);
    setShowForm(true);
  };

  const getProgressColor = (porcentaje, alertaActiva) => {
    if (porcentaje >= 100) return 'bg-red-500';
    if (alertaActiva) return 'bg-yellow-500';
    return 'bg-green-500';
  };

  if (loading) {
    return <div className="text-center py-4">Cargando presupuestos...</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-xl font-semibold">Presupuestos Mensuales</h3>
        <button
          onClick={() => {
            setPresupuestoEditar(null);
            setShowForm(!showForm);
          }}
          className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
        >
          {showForm ? 'Cancelar' : '+ Nuevo Presupuesto'}
        </button>
      </div>

      {/* Selector de Período */}
      <div className="flex gap-4 items-center bg-gray-50 p-4 rounded-lg">
        <label className="font-medium">Período:</label>
        <select
          value={mesSeleccionado}
          onChange={(e) => setMesSeleccionado(parseInt(e.target.value))}
          className="border border-gray-300 rounded-lg px-3 py-2"
        >
          {Array.from({ length: 12 }, (_, i) => i + 1).map(month => (
            <option key={month} value={month}>
              {new Date(2000, month - 1).toLocaleDateString('es-ES', { month: 'long' })}
            </option>
          ))}
        </select>
        <input
          type="number"
          value={añoSeleccionado}
          onChange={(e) => setAñoSeleccionado(parseInt(e.target.value))}
          min="2000"
          max="2100"
          className="border border-gray-300 rounded-lg px-3 py-2 w-24"
        />
      </div>

      {showForm && (
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h4 className="text-lg font-semibold mb-4">
            {presupuestoEditar ? 'Editar' : 'Nuevo'} Presupuesto
          </h4>
          <PresupuestoForm
            presupuestoEditar={presupuestoEditar}
            onSubmit={handleSubmit}
            onCancel={() => {
              setShowForm(false);
              setPresupuestoEditar(null);
            }}
            categorias={categorias}
          />
        </div>
      )}

      {presupuestos.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          No hay presupuestos para este período. ¡Crea uno nuevo!
        </div>
      ) : (
        <div className="grid gap-4">
          {presupuestos.map(presupuesto => (
            <div
              key={presupuesto.id}
              className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition-shadow"
            >
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h4 className="text-lg font-semibold">{presupuesto.nombre}</h4>
                  <p className="text-sm text-gray-600">
                    {presupuesto.categoria?.nombre}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleEditar(presupuesto)}
                    className="text-blue-500 hover:text-blue-700"
                  >
                    ✏️
                  </button>
                  <button
                    onClick={() => handleEliminar(presupuesto.id)}
                    className="text-red-500 hover:text-red-700"
                  >
                    🗑️
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Presupuesto:</span>
                  <span className="font-semibold">
                    {presupuesto.moneda === 'usd' ? '$' : 'Bs'}{' '}
                    {presupuesto.monto_mensual.toFixed(2)}
                  </span>
                </div>

                <div className="flex justify-between text-sm">
                  <span>Gastado:</span>
                  <span className={`font-semibold ${presupuesto.alerta_activa ? 'text-yellow-600' : 'text-gray-700'}`}>
                    {presupuesto.moneda === 'usd' ? '$' : 'Bs'}{' '}
                    {presupuesto.gasto_actual.toFixed(2)}
                  </span>
                </div>

                <div className="flex justify-between text-sm">
                  <span>Disponible:</span>
                  <span className="font-semibold text-green-600">
                    {presupuesto.moneda === 'usd' ? '$' : 'Bs'}{' '}
                    {(presupuesto.monto_mensual - presupuesto.gasto_actual).toFixed(2)}
                  </span>
                </div>

                {/* Barra de progreso */}
                <div className="mt-3">
                  <div className="flex justify-between text-xs text-gray-600 mb-1">
                    <span>{presupuesto.porcentaje_usado.toFixed(1)}% usado</span>
                    {presupuesto.alerta_activa && (
                      <span className="text-yellow-600 font-semibold">⚠️ Alerta</span>
                    )}
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                    <div
                      className={`h-full transition-all ${getProgressColor(presupuesto.porcentaje_usado, presupuesto.alerta_activa)}`}
                      style={{ width: `${Math.min(presupuesto.porcentaje_usado, 100)}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default Presupuestos;
