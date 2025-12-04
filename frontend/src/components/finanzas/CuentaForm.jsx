import React, { useState, useEffect } from 'react'

export default function CuentaForm({ cuenta, onSave, onCancel }) {
  const [formData, setFormData] = useState({
    nombre: '',
    tipo: 'banco',
    moneda: 'usd',
    saldo_inicial: 0,
    descripcion: '',
    icono: '',
    color: '#3b82f6',
    incluir_en_total: true
  })

  useEffect(() => {
    if (cuenta) {
      setFormData({
        nombre: cuenta.nombre || '',
        tipo: cuenta.tipo || 'banco',
        moneda: cuenta.moneda || 'usd',
        saldo_inicial: cuenta.saldo_inicial || 0,
        descripcion: cuenta.descripcion || '',
        icono: cuenta.icono || '',
        color: cuenta.color || '#3b82f6',
        incluir_en_total: cuenta.incluir_en_total !== undefined ? cuenta.incluir_en_total : true
      })
    }
  }, [cuenta])

  const handleSubmit = (e) => {
    e.preventDefault()

    const dataParaEnviar = {
      ...formData,
      saldo_inicial: parseFloat(formData.saldo_inicial)
    }

    onSave(dataParaEnviar)
  }

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }))
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-surface rounded-lg border border-border max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <h2 className="text-2xl font-bold mb-6">
            {cuenta ? 'Editar Cuenta' : 'Nueva Cuenta'}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Nombre */}
            <div>
              <label className="block text-sm font-medium mb-2">
                Nombre de la Cuenta *
              </label>
              <input
                type="text"
                name="nombre"
                value={formData.nombre}
                onChange={handleChange}
                required
                className="w-full px-3 py-2 bg-card rounded border border-border focus:border-accent focus:outline-none"
                placeholder="Ej: Cuenta de Ahorros, Efectivo Personal"
              />
            </div>

            {/* Tipo y Moneda */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  Tipo de Cuenta *
                </label>
                <select
                  name="tipo"
                  value={formData.tipo}
                  onChange={handleChange}
                  className="w-full px-3 py-2 bg-card rounded border border-border focus:border-accent focus:outline-none"
                >
                  <option value="efectivo">💵 Efectivo</option>
                  <option value="banco">🏦 Banco</option>
                  <option value="ahorro">🐷 Ahorro</option>
                  <option value="inversion">📈 Inversión</option>
                  <option value="credito">💳 Crédito</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Moneda *
                </label>
                <select
                  name="moneda"
                  value={formData.moneda}
                  onChange={handleChange}
                  className="w-full px-3 py-2 bg-card rounded border border-border focus:border-accent focus:outline-none"
                >
                  <option value="usd">💵 USD - Dólares</option>
                  <option value="bs">🪙 Bs - Bolívares</option>
                </select>
              </div>
            </div>

            {/* Saldo Inicial */}
            <div>
              <label className="block text-sm font-medium mb-2">
                Saldo Inicial *
              </label>
              <input
                type="number"
                name="saldo_inicial"
                value={formData.saldo_inicial}
                onChange={handleChange}
                step="0.01"
                min="0"
                required
                className="w-full px-3 py-2 bg-card rounded border border-border focus:border-accent focus:outline-none"
                placeholder="0.00"
              />
              <p className="text-xs text-text-secondary mt-1">
                Este será el saldo con el que inicia la cuenta
              </p>
            </div>

            {/* Descripción */}
            <div>
              <label className="block text-sm font-medium mb-2">
                Descripción
              </label>
              <textarea
                name="descripcion"
                value={formData.descripcion}
                onChange={handleChange}
                rows={3}
                className="w-full px-3 py-2 bg-card rounded border border-border focus:border-accent focus:outline-none"
                placeholder="Describe el propósito de esta cuenta..."
              />
            </div>

            {/* Icono y Color */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  Icono
                </label>
                <select
                  name="icono"
                  value={formData.icono}
                  onChange={handleChange}
                  className="w-full px-3 py-2 bg-card rounded border border-border focus:border-accent focus:outline-none text-lg"
                >
                  <option value="">Icono por defecto</option>
                  <option value="💰">💰 Bolsa de dinero</option>
                  <option value="💵">💵 Dólar</option>
                  <option value="💴">💴 Yen</option>
                  <option value="💶">💶 Euro</option>
                  <option value="💷">💷 Libra</option>
                  <option value="🪙">🪙 Moneda</option>
                  <option value="💳">💳 Tarjeta de crédito</option>
                  <option value="🏦">🏦 Banco</option>
                  <option value="🐷">🐷 Alcancía</option>
                  <option value="📈">📈 Gráfica creciente</option>
                  <option value="💎">💎 Diamante</option>
                  <option value="🎯">🎯 Objetivo</option>
                  <option value="🔐">🔐 Seguro</option>
                  <option value="💼">💼 Maletín</option>
                  <option value="🏆">🏆 Trofeo</option>
                </select>
                <p className="text-xs text-text-secondary mt-1">
                  Opcional: personalizar icono
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Color
                </label>
                <div className="flex gap-2">
                  <input
                    type="color"
                    name="color"
                    value={formData.color}
                    onChange={handleChange}
                    className="w-16 h-10 bg-card rounded border border-border cursor-pointer"
                  />
                  <input
                    type="text"
                    value={formData.color}
                    onChange={(e) => setFormData(prev => ({ ...prev, color: e.target.value }))}
                    className="flex-1 px-3 py-2 bg-card rounded border border-border focus:border-accent focus:outline-none"
                    placeholder="#3b82f6"
                  />
                </div>
              </div>
            </div>

            {/* Incluir en Total */}
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                name="incluir_en_total"
                checked={formData.incluir_en_total}
                onChange={handleChange}
                className="w-4 h-4"
              />
              <label className="text-sm font-medium">
                Incluir en totales generales
              </label>
              <p className="text-xs text-text-secondary ml-2">
                (Útil para excluir cuentas de préstamos o crédito del total)
              </p>
            </div>

            {/* Botones */}
            <div className="flex gap-3 pt-4">
              <button
                type="submit"
                className="flex-1 px-6 py-3 bg-accent hover:bg-accent/80 rounded-lg font-medium transition-colors"
              >
                {cuenta ? 'Guardar Cambios' : 'Crear Cuenta'}
              </button>
              <button
                type="button"
                onClick={onCancel}
                className="px-6 py-3 bg-card hover:bg-card/80 rounded-lg font-medium transition-colors"
              >
                Cancelar
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
