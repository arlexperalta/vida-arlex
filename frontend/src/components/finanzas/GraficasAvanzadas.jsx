import React from 'react';
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer, AreaChart, Area
} from 'recharts';

// Gráfica de comparación mes vs mes anterior
export const GraficaComparacionMensual = ({ datos }) => {
  if (!datos) return null;

  const dataChart = [
    {
      name: `${datos.mes_anterior.mes}/${datos.mes_anterior.año}`,
      Ingresos: datos.mes_anterior.ingresos_usd,
      Gastos: datos.mes_anterior.gastos_usd,
      Balance: datos.mes_anterior.balance_usd
    },
    {
      name: `${datos.mes_actual.mes}/${datos.mes_actual.año}`,
      Ingresos: datos.mes_actual.ingresos_usd,
      Gastos: datos.mes_actual.gastos_usd,
      Balance: datos.mes_actual.balance_usd
    }
  ];

  return (
    <div className="space-y-4">
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={dataChart}>
          <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
          <XAxis dataKey="name" stroke="#9ca3af" />
          <YAxis stroke="#9ca3af" />
          <Tooltip
            contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151' }}
            labelStyle={{ color: '#f3f4f6' }}
          />
          <Legend />
          <Bar dataKey="Ingresos" fill="#10b981" />
          <Bar dataKey="Gastos" fill="#ef4444" />
          <Bar dataKey="Balance" fill="#3b82f6" />
        </BarChart>
      </ResponsiveContainer>

      <div className="grid grid-cols-3 gap-3">
        <div className="bg-card p-3 rounded-lg border border-border">
          <p className="text-xs text-text-secondary mb-1">Var. Ingresos</p>
          <p className={`text-lg font-bold ${datos.variacion.ingresos_usd_pct >= 0 ? 'text-green-400' : 'text-red-400'}`}>
            {datos.variacion.ingresos_usd_pct >= 0 ? '+' : ''}{datos.variacion.ingresos_usd_pct}%
          </p>
        </div>
        <div className="bg-card p-3 rounded-lg border border-border">
          <p className="text-xs text-text-secondary mb-1">Var. Gastos</p>
          <p className={`text-lg font-bold ${datos.variacion.gastos_usd_pct >= 0 ? 'text-red-400' : 'text-green-400'}`}>
            {datos.variacion.gastos_usd_pct >= 0 ? '+' : ''}{datos.variacion.gastos_usd_pct}%
          </p>
        </div>
        <div className="bg-card p-3 rounded-lg border border-border">
          <p className="text-xs text-text-secondary mb-1">Var. Balance</p>
          <p className={`text-lg font-bold ${datos.variacion.balance_usd_pct >= 0 ? 'text-green-400' : 'text-red-400'}`}>
            {datos.variacion.balance_usd_pct >= 0 ? '+' : ''}{datos.variacion.balance_usd_pct}%
          </p>
        </div>
      </div>
    </div>
  );
};

// Gráfica de proyecciones futuras
export const GraficaProyecciones = ({ datos }) => {
  if (!datos || !datos.proyecciones || datos.proyecciones.length === 0) return null;

  const dataChart = datos.proyecciones.map(p => ({
    name: `${p.mes}/${p.año}`,
    Ingresos: p.ingresos_proyectados_usd,
    Gastos: p.gastos_proyectados_usd,
    Balance: p.balance_proyectado_usd
  }));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-2">
        <p className="text-sm text-text-secondary">
          Base: {datos.base_calculo}
        </p>
      </div>
      <ResponsiveContainer width="100%" height={300}>
        <AreaChart data={dataChart}>
          <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
          <XAxis dataKey="name" stroke="#9ca3af" />
          <YAxis stroke="#9ca3af" />
          <Tooltip
            contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151' }}
            labelStyle={{ color: '#f3f4f6' }}
          />
          <Legend />
          <Area type="monotone" dataKey="Ingresos" stroke="#10b981" fill="#10b98120" />
          <Area type="monotone" dataKey="Gastos" stroke="#ef4444" fill="#ef444420" />
          <Area type="monotone" dataKey="Balance" stroke="#3b82f6" fill="#3b82f620" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};

// Tabla de top movimientos
export const TablaTopMovimientos = ({ datos }) => {
  if (!datos) return null;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {/* Top Gastos */}
      <div>
        <h4 className="text-lg font-semibold mb-3 text-red-400">Top Gastos</h4>
        <div className="space-y-2">
          {datos.top_gastos.map((gasto, index) => (
            <div key={gasto.id} className="bg-card p-3 rounded-lg border border-border flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xl font-bold text-text-secondary">#{index + 1}</span>
                <div>
                  <p className="font-medium">{gasto.descripcion}</p>
                  <p className="text-xs text-text-secondary">{gasto.categoria}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-bold text-red-400">
                  {gasto.moneda === 'usd' ? '$' : 'Bs'} {gasto.monto.toFixed(2)}
                </p>
                <p className="text-xs text-text-secondary">
                  {new Date(gasto.fecha).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Top Ingresos */}
      <div>
        <h4 className="text-lg font-semibold mb-3 text-green-400">Top Ingresos</h4>
        <div className="space-y-2">
          {datos.top_ingresos.map((ingreso, index) => (
            <div key={ingreso.id} className="bg-card p-3 rounded-lg border border-border flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xl font-bold text-text-secondary">#{index + 1}</span>
                <div>
                  <p className="font-medium">{ingreso.descripcion}</p>
                  <p className="text-xs text-text-secondary">{ingreso.categoria}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-bold text-green-400">
                  {ingreso.moneda === 'usd' ? '$' : 'Bs'} {ingreso.monto.toFixed(2)}
                </p>
                <p className="text-xs text-text-secondary">
                  {new Date(ingreso.fecha).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// Panel de alertas
export const PanelAlertasGastos = ({ datos }) => {
  if (!datos || datos.total_alertas === 0) {
    return (
      <div className="text-center py-8 text-text-secondary">
        <p className="text-2xl mb-2">✅</p>
        <p>No hay gastos inusuales detectados</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between mb-4">
        <h4 className="text-lg font-semibold">Alertas de Gastos Inusuales</h4>
        <span className="px-3 py-1 bg-yellow-500/20 text-yellow-400 rounded-full text-sm font-semibold">
          {datos.total_alertas} alerta{datos.total_alertas > 1 ? 's' : ''}
        </span>
      </div>

      {datos.alertas.map((alerta) => (
        <div
          key={alerta.transaccion_id}
          className={`bg-card p-4 rounded-lg border-l-4 ${
            alerta.severidad === 'alta' ? 'border-red-500' : 'border-yellow-500'
          }`}
        >
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-lg">
                  {alerta.severidad === 'alta' ? '🔴' : '⚠️'}
                </span>
                <p className="font-semibold">{alerta.descripcion}</p>
              </div>
              <p className="text-sm text-text-secondary mb-2">{alerta.categoria}</p>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div>
                  <p className="text-text-secondary">Monto</p>
                  <p className="font-semibold">
                    {alerta.moneda === 'usd' ? '$' : 'Bs'} {alerta.monto}
                  </p>
                </div>
                <div>
                  <p className="text-text-secondary">Promedio</p>
                  <p className="font-semibold">
                    {alerta.moneda === 'usd' ? '$' : 'Bs'} {alerta.promedio_historico}
                  </p>
                </div>
                <div>
                  <p className="text-text-secondary">Sobre promedio</p>
                  <p className={`font-semibold ${alerta.severidad === 'alta' ? 'text-red-400' : 'text-yellow-400'}`}>
                    +{alerta.porcentaje_sobre_promedio}%
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

// Gráfica de evolución del patrimonio neto
export const GraficaPatrimonioNeto = ({ datos }) => {
  if (!datos || !datos.evolucion || datos.evolucion.length === 0) return null;

  const dataChart = datos.evolucion.map(e => ({
    name: e.fecha,
    'Patrimonio USD': e.patrimonio_usd,
    'Patrimonio Bs': e.patrimonio_bs
  }));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="bg-card p-4 rounded-lg border border-border">
          <p className="text-sm text-text-secondary mb-1">Patrimonio Actual USD</p>
          <p className="text-2xl font-bold text-accent">
            $ {datos.resumen.patrimonio_actual_usd.toFixed(2)}
          </p>
        </div>
        <div className="bg-card p-4 rounded-lg border border-border">
          <p className="text-sm text-text-secondary mb-1">Variación</p>
          <p className={`text-2xl font-bold ${datos.resumen.variacion_total_usd >= 0 ? 'text-green-400' : 'text-red-400'}`}>
            {datos.resumen.variacion_total_usd >= 0 ? '+' : ''}
            $ {datos.resumen.variacion_total_usd.toFixed(2)}
            <span className="text-sm ml-2">
              ({datos.resumen.variacion_porcentual_usd >= 0 ? '+' : ''}{datos.resumen.variacion_porcentual_usd.toFixed(1)}%)
            </span>
          </p>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={dataChart}>
          <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
          <XAxis dataKey="name" stroke="#9ca3af" />
          <YAxis stroke="#9ca3af" />
          <Tooltip
            contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151' }}
            labelStyle={{ color: '#f3f4f6' }}
          />
          <Legend />
          <Line type="monotone" dataKey="Patrimonio USD" stroke="#8b5cf6" strokeWidth={2} dot={{ fill: '#8b5cf6' }} />
          <Line type="monotone" dataKey="Patrimonio Bs" stroke="#ec4899" strokeWidth={2} dot={{ fill: '#ec4899' }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

// Gráfica de flujo de caja
export const GraficaFlujoCaja = ({ datos }) => {
  if (!datos || !datos.flujo_mensual || datos.flujo_mensual.length === 0) return null;

  const dataChart = datos.flujo_mensual.map(f => ({
    name: f.fecha,
    Entradas: f.entradas_usd,
    Salidas: f.salidas_usd,
    'Flujo Neto': f.flujo_neto_usd
  }));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3 mb-4">
        <div className="bg-card p-3 rounded-lg border border-border">
          <p className="text-xs text-text-secondary mb-1">Total Entradas</p>
          <p className="text-lg font-bold text-green-400">
            $ {datos.resumen.total_entradas_usd.toFixed(2)}
          </p>
        </div>
        <div className="bg-card p-3 rounded-lg border border-border">
          <p className="text-xs text-text-secondary mb-1">Total Salidas</p>
          <p className="text-lg font-bold text-red-400">
            $ {datos.resumen.total_salidas_usd.toFixed(2)}
          </p>
        </div>
        <div className="bg-card p-3 rounded-lg border border-border">
          <p className="text-xs text-text-secondary mb-1">Flujo Neto</p>
          <p className={`text-lg font-bold ${datos.resumen.flujo_neto_total_usd >= 0 ? 'text-green-400' : 'text-red-400'}`}>
            $ {datos.resumen.flujo_neto_total_usd.toFixed(2)}
          </p>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={dataChart}>
          <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
          <XAxis dataKey="name" stroke="#9ca3af" />
          <YAxis stroke="#9ca3af" />
          <Tooltip
            contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151' }}
            labelStyle={{ color: '#f3f4f6' }}
          />
          <Legend />
          <Bar dataKey="Entradas" fill="#10b981" />
          <Bar dataKey="Salidas" fill="#ef4444" />
          <Bar dataKey="Flujo Neto" fill="#3b82f6" />
        </BarChart>
      </ResponsiveContainer>

      <div className="bg-card p-3 rounded-lg border border-border">
        <div className="flex items-center justify-between text-sm">
          <span className="text-text-secondary">Meses con flujo positivo:</span>
          <span className="font-semibold">
            {datos.resumen.meses_con_flujo_positivo} / {datos.flujo_mensual.length} ({datos.resumen.porcentaje_meses_positivos}%)
          </span>
        </div>
      </div>
    </div>
  );
};

// Gráfica de comparativa anual
export const GraficaComparativaAnual = ({ datos }) => {
  if (!datos || !datos.comparativa || datos.comparativa.length === 0) return null;

  const dataChart = datos.comparativa.map(c => ({
    name: c.año.toString(),
    Ingresos: c.ingresos_usd,
    Gastos: c.gastos_usd,
    Balance: c.balance_usd
  })).reverse(); // Invertir para mostrar años de más antiguo a más reciente

  return (
    <div className="space-y-4">
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={dataChart}>
          <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
          <XAxis dataKey="name" stroke="#9ca3af" />
          <YAxis stroke="#9ca3af" />
          <Tooltip
            contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151' }}
            labelStyle={{ color: '#f3f4f6' }}
          />
          <Legend />
          <Bar dataKey="Ingresos" fill="#10b981" />
          <Bar dataKey="Gastos" fill="#ef4444" />
          <Bar dataKey="Balance" fill="#3b82f6" />
        </BarChart>
      </ResponsiveContainer>

      {/* Variaciones año a año */}
      {datos.variaciones && datos.variaciones.length > 0 && (
        <div className="space-y-2">
          <h5 className="font-semibold text-sm">Variaciones Año a Año</h5>
          {datos.variaciones.map((v, index) => (
            <div key={index} className="bg-card p-3 rounded-lg border border-border">
              <p className="text-sm font-semibold mb-2">
                {v.de_año} → {v.a_año}
              </p>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <p className="text-text-secondary">Var. Ingresos</p>
                  <p className={`font-semibold ${v.variacion_ingresos_pct >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {v.variacion_ingresos_pct >= 0 ? '+' : ''}{v.variacion_ingresos_pct}%
                  </p>
                </div>
                <div>
                  <p className="text-text-secondary">Var. Gastos</p>
                  <p className={`font-semibold ${v.variacion_gastos_pct >= 0 ? 'text-red-400' : 'text-green-400'}`}>
                    {v.variacion_gastos_pct >= 0 ? '+' : ''}{v.variacion_gastos_pct}%
                  </p>
                </div>
              </div>
            </div>
          )).reverse()}
        </div>
      )}
    </div>
  );
};
