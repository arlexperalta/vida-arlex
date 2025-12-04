import { useState, useEffect } from 'react';

function MetaAhorroForm({ metaEditar, onSubmit, onCancel, cuentas }) {
  const [formData, setFormData] = useState({
    nombre: '',
    descripcion: '',
    monto_objetivo: '',
    monto_actual: 0,
    moneda: 'usd',
    fecha_limite: '',
    cuenta_id: '',
    icono: '🎯',
    color: '#10b981'
  });

  useEffect(() => {
    if (metaEditar) {
      setFormData({
        nombre: metaEditar.nombre || '',
        descripcion: metaEditar.descripcion || '',
        monto_objetivo: metaEditar.monto_objetivo || '',
        monto_actual: metaEditar.monto_actual || 0,
        moneda: metaEditar.moneda || 'usd',
        fecha_limite: metaEditar.fecha_limite ? metaEditar.fecha_limite.split('T')[0] : '',
        cuenta_id: metaEditar.cuenta_id || '',
        icono: metaEditar.icono || '🎯',
        color: metaEditar.color || '#10b981'
      });
    }
  }, [metaEditar]);

  const handleSubmit = (e) => {
    e.preventDefault();

    const dataToSend = {
      ...formData,
      monto_objetivo: parseFloat(formData.monto_objetivo),
      monto_actual: parseFloat(formData.monto_actual),
      fecha_inicio: new Date().toISOString(),
      fecha_limite: formData.fecha_limite ? new Date(formData.fecha_limite).toISOString() : null,
      cuenta_id: formData.cuenta_id || null
    };

    onSubmit(dataToSend);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const iconos = ['🎯', '💰', '🏠', '🚗', '✈️', '📚', '💍', '🎓', '🏖️', '💻'];
  const colores = ['#10b981', '#3b82f6', '#ef4444', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4'];

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Nombre de la Meta
        </label>
        <input
          type="text"
          name="nombre"
          value={formData.nombre}
          onChange={handleChange}
          placeholder="Ej: Fondo de emergencia, Vacaciones, etc."
          className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          required
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Descripción (opcional)
        </label>
        <textarea
          name="descripcion"
          value={formData.descripcion}
          onChange={handleChange}
          rows="3"
          className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Monto Objetivo
          </label>
          <input
            type="number"
            name="monto_objetivo"
            value={formData.monto_objetivo}
            onChange={handleChange}
            step="0.01"
            min="0"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Monto Actual
          </label>
          <input
            type="number"
            name="monto_actual"
            value={formData.monto_actual}
            onChange={handleChange}
            step="0.01"
            min="0"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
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

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Fecha Límite (opcional)
          </label>
          <input
            type="date"
            name="fecha_limite"
            value={formData.fecha_limite}
            onChange={handleChange}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Cuenta Asociada (opcional)
        </label>
        <select
          name="cuenta_id"
          value={formData.cuenta_id}
          onChange={handleChange}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          <option value="">Sin cuenta asociada</option>
          {cuentas.map(cuenta => (
            <option key={cuenta.id} value={cuenta.id}>
              {cuenta.nombre}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Icono
        </label>
        <div className="flex gap-2 flex-wrap">
          {iconos.map(icono => (
            <button
              key={icono}
              type="button"
              onClick={() => setFormData(prev => ({ ...prev, icono }))}
              className={`text-2xl p-2 rounded-lg border-2 ${
                formData.icono === icono ? 'border-blue-500 bg-blue-50' : 'border-gray-200'
              }`}
            >
              {icono}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Color
        </label>
        <div className="flex gap-2">
          {colores.map(color => (
            <button
              key={color}
              type="button"
              onClick={() => setFormData(prev => ({ ...prev, color }))}
              className={`w-10 h-10 rounded-lg border-2 ${
                formData.color === color ? 'border-gray-800 scale-110' : 'border-gray-200'
              }`}
              style={{ backgroundColor: color }}
            />
          ))}
        </div>
      </div>

      <div className="flex gap-2 pt-4">
        <button
          type="submit"
          className="flex-1 bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
        >
          {metaEditar ? 'Actualizar' : 'Crear'} Meta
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

export default MetaAhorroForm;
