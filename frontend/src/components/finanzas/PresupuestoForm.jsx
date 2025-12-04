import { useState, useEffect } from 'react';

function PresupuestoForm({ presupuestoEditar, onSubmit, onCancel, categorias }) {
  const [formData, setFormData] = useState({
    nombre: '',
    categoria_id: '',
    monto_mensual: '',
    moneda: 'usd',
    mes: new Date().getMonth() + 1,
    año: new Date().getFullYear(),
    alertar_al_porcentaje: 80
  });

  useEffect(() => {
    if (presupuestoEditar) {
      setFormData({
        nombre: presupuestoEditar.nombre || '',
        categoria_id: presupuestoEditar.categoria_id || '',
        monto_mensual: presupuestoEditar.monto_mensual || '',
        moneda: presupuestoEditar.moneda || 'usd',
        mes: presupuestoEditar.mes || new Date().getMonth() + 1,
        año: presupuestoEditar.año || new Date().getFullYear(),
        alertar_al_porcentaje: presupuestoEditar.alertar_al_porcentaje || 80
      });
    }
  }, [presupuestoEditar]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(formData);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'monto_mensual' || name === 'alertar_al_porcentaje' || name === 'mes' || name === 'año'
        ? parseFloat(value) || value
        : value
    }));
  };

  // Filtrar solo categorías de gasto
  const categoriasGasto = categorias.filter(cat => cat.tipo === 'gasto');

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Nombre del Presupuesto
        </label>
        <input
          type="text"
          name="nombre"
          value={formData.nombre}
          onChange={handleChange}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          required
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Categoría de Gasto
        </label>
        <select
          name="categoria_id"
          value={formData.categoria_id}
          onChange={handleChange}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          required
        >
          <option value="">Seleccionar categoría...</option>
          {categoriasGasto.map(cat => (
            <option key={cat.id} value={cat.id}>
              {cat.nombre}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Monto Mensual
          </label>
          <input
            type="number"
            name="monto_mensual"
            value={formData.monto_mensual}
            onChange={handleChange}
            step="0.01"
            min="0"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Moneda
          </label>
          <select
            name="moneda"
            value={formData.moneda}
            onChange={handleChange}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="usd">USD</option>
            <option value="bs">Bs</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Mes
          </label>
          <select
            name="mes"
            value={formData.mes}
            onChange={handleChange}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            {Array.from({ length: 12 }, (_, i) => i + 1).map(month => (
              <option key={month} value={month}>
                {new Date(2000, month - 1).toLocaleDateString('es-ES', { month: 'long' })}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Año
          </label>
          <input
            type="number"
            name="año"
            value={formData.año}
            onChange={handleChange}
            min="2000"
            max="2100"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            required
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Alertar al {formData.alertar_al_porcentaje}%
        </label>
        <input
          type="range"
          name="alertar_al_porcentaje"
          value={formData.alertar_al_porcentaje}
          onChange={handleChange}
          min="0"
          max="100"
          step="5"
          className="w-full"
        />
        <div className="flex justify-between text-xs text-gray-500 mt-1">
          <span>0%</span>
          <span>50%</span>
          <span>100%</span>
        </div>
      </div>

      <div className="flex gap-2 pt-4">
        <button
          type="submit"
          className="flex-1 bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
        >
          {presupuestoEditar ? 'Actualizar' : 'Crear'} Presupuesto
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 bg-gray-200 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-300 transition-colors"
        >
          Cancelar
        </button>
      </div>
    </form>
  );
}

export default PresupuestoForm;
