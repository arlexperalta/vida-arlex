import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8001';

// Crear instancia de axios con configuración base
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor para agregar token de autenticación
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Interceptor para manejar errores globalmente
api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Error:', error.response?.data || error.message);

    // Si el error es 401, el token es inválido o expiró
    if (error.response?.status === 401) {
      localStorage.removeItem('auth_token');
      // Opcional: redirigir al login
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }

    return Promise.reject(error);
  }
);

// API de Dashboard
export const dashboardAPI = {
  /**
   * Obtiene el resumen completo del dashboard
   * @returns {Promise} Promesa con los datos del dashboard
   */
  getSummary: async () => {
    const response = await api.get('/api/dashboard/summary');
    return response.data;
  },

  /**
   * Health check del módulo de dashboard
   * @returns {Promise} Promesa con el estado del módulo
   */
  health: async () => {
    const response = await api.get('/api/dashboard/health');
    return response.data;
  },
};

// API de Proyectos
export const proyectosAPI = {
  /**
   * Lista todos los proyectos con filtros opcionales
   */
  getAll: async (params = {}) => {
    const response = await api.get('/api/proyectos/', { params });
    return response.data;
  },

  /**
   * Obtiene un proyecto por ID
   */
  getById: async (id) => {
    const response = await api.get(`/api/proyectos/${id}`);
    return response.data;
  },

  /**
   * Crea un nuevo proyecto
   */
  create: async (data) => {
    const response = await api.post('/api/proyectos/', data);
    return response.data;
  },

  /**
   * Actualiza un proyecto
   */
  update: async (id, data) => {
    const response = await api.put(`/api/proyectos/${id}`, data);
    return response.data;
  },

  /**
   * Elimina un proyecto
   */
  delete: async (id) => {
    const response = await api.delete(`/api/proyectos/${id}`);
    return response.data;
  },

  /**
   * Actualiza el progreso de un proyecto
   */
  updateProgreso: async (id, progreso) => {
    const response = await api.patch(`/api/proyectos/${id}/progreso`, { progreso });
    return response.data;
  },

  /**
   * Actualiza el estado de un proyecto
   */
  updateEstado: async (id, estado) => {
    const response = await api.patch(`/api/proyectos/${id}/estado`, { estado });
    return response.data;
  },

  /**
   * Obtiene estadísticas de proyectos
   */
  getStats: async () => {
    const response = await api.get('/api/proyectos/stats/resumen');
    return response.data;
  },

  /**
   * Obtiene datos para gráficas de proyectos
   */
  getGraficas: async () => {
    const response = await api.get('/api/proyectos/stats/graficas');
    return response.data;
  },

  // Subtareas
  createSubtarea: async (proyectoId, data) => {
    const response = await api.post(`/api/proyectos/${proyectoId}/subtareas`, data);
    return response.data;
  },

  updateSubtarea: async (subtareaId, data) => {
    const response = await api.put(`/api/subtareas/${subtareaId}`, data);
    return response.data;
  },

  deleteSubtarea: async (subtareaId) => {
    const response = await api.delete(`/api/subtareas/${subtareaId}`);
    return response.data;
  },

  /**
   * Exporta proyectos a CSV con filtros opcionales
   */
  exportarCSV: async (params = {}) => {
    const response = await api.get('/api/proyectos/exportar', {
      params,
      responseType: 'blob'
    });
    return response.data;
  },
};

// API de Calendario
export const calendarioAPI = {
  /**
   * Lista eventos con filtros
   */
  getAll: async (params = {}) => {
    const response = await api.get('/api/calendario/', { params });
    return response.data;
  },

  /**
   * Obtiene eventos de un mes específico
   */
  getMes: async (year, month) => {
    const response = await api.get(`/api/calendario/mes/${year}/${month}`);
    return response.data;
  },

  /**
   * Obtiene eventos de una semana específica
   */
  getSemana: async (year, week) => {
    const response = await api.get(`/api/calendario/semana/${year}/${week}`);
    return response.data;
  },

  /**
   * Obtiene eventos de hoy
   */
  getHoy: async () => {
    const response = await api.get('/api/calendario/hoy');
    return response.data;
  },

  /**
   * Obtiene próximos eventos
   */
  getProximos: async (dias = 7, limit = 10) => {
    const response = await api.get('/api/calendario/proximos', {
      params: { dias, limit }
    });
    return response.data;
  },

  /**
   * Obtiene estadísticas del calendario
   */
  getStats: async () => {
    const response = await api.get('/api/calendario/stats');
    return response.data;
  },

  /**
   * Obtiene un evento por ID
   */
  getById: async (id) => {
    const response = await api.get(`/api/calendario/${id}`);
    return response.data;
  },

  /**
   * Crea un nuevo evento
   */
  create: async (data) => {
    const response = await api.post('/api/calendario/', data);
    return response.data;
  },

  /**
   * Actualiza un evento
   */
  update: async (id, data) => {
    const response = await api.put(`/api/calendario/${id}`, data);
    return response.data;
  },

  /**
   * Completa/descompleta un evento
   */
  completar: async (id, completado) => {
    const response = await api.patch(`/api/calendario/${id}/completar`, { completado });
    return response.data;
  },

  /**
   * Elimina un evento
   */
  delete: async (id) => {
    const response = await api.delete(`/api/calendario/${id}`);
    return response.data;
  },

  // ============================================================================
  // Eventos Recurrentes
  // ============================================================================

  /**
   * Lista todos los eventos recurrentes
   */
  getRecurrentes: async (params = {}) => {
    const response = await api.get('/api/calendario/recurrentes', { params });
    return response.data;
  },

  /**
   * Obtiene un evento recurrente por ID
   */
  getRecurrenteById: async (id) => {
    const response = await api.get(`/api/calendario/recurrentes/${id}`);
    return response.data;
  },

  /**
   * Crea un nuevo evento recurrente
   */
  createRecurrente: async (data) => {
    const response = await api.post('/api/calendario/recurrentes', data);
    return response.data;
  },

  /**
   * Actualiza un evento recurrente
   */
  updateRecurrente: async (id, data) => {
    const response = await api.put(`/api/calendario/recurrentes/${id}`, data);
    return response.data;
  },

  /**
   * Elimina un evento recurrente
   */
  deleteRecurrente: async (id, eliminarOcurrencias = false) => {
    const response = await api.delete(`/api/calendario/recurrentes/${id}`, {
      params: { eliminar_ocurrencias: eliminarOcurrencias }
    });
    return response.data;
  },

  /**
   * Genera ocurrencias de un evento recurrente
   */
  generarOcurrencias: async (id, params = {}) => {
    const response = await api.post(`/api/calendario/recurrentes/${id}/generar`, null, { params });
    return response.data;
  },

  /**
   * Agrega una excepción a un evento recurrente
   */
  agregarExcepcion: async (id, fecha) => {
    const response = await api.post(`/api/calendario/recurrentes/${id}/excepciones`, null, {
      params: { fecha }
    });
    return response.data;
  }
};

// API de Finanzas
export const finanzasAPI = {
  // Cuentas
  getCuentas: async (params = {}) => {
    const response = await api.get('/api/finanzas/cuentas', { params });
    return response.data;
  },

  getCuenta: async (id) => {
    const response = await api.get(`/api/finanzas/cuentas/${id}`);
    return response.data;
  },

  createCuenta: async (data) => {
    const response = await api.post('/api/finanzas/cuentas', data);
    return response.data;
  },

  updateCuenta: async (id, data) => {
    const response = await api.put(`/api/finanzas/cuentas/${id}`, data);
    return response.data;
  },

  deleteCuenta: async (id) => {
    const response = await api.delete(`/api/finanzas/cuentas/${id}`);
    return response.data;
  },

  getResumenCuenta: async (id) => {
    const response = await api.get(`/api/finanzas/cuentas/${id}/resumen`);
    return response.data;
  },

  // Categorías
  getCategorias: async (params = {}) => {
    const response = await api.get('/api/finanzas/categorias', { params });
    return response.data;
  },

  getCategoria: async (id) => {
    const response = await api.get(`/api/finanzas/categorias/${id}`);
    return response.data;
  },

  createCategoria: async (data) => {
    const response = await api.post('/api/finanzas/categorias', data);
    return response.data;
  },

  updateCategoria: async (id, data) => {
    const response = await api.put(`/api/finanzas/categorias/${id}`, data);
    return response.data;
  },

  deleteCategoria: async (id) => {
    const response = await api.delete(`/api/finanzas/categorias/${id}`);
    return response.data;
  },

  // Transacciones
  getTransacciones: async (params = {}) => {
    const response = await api.get('/api/finanzas/transacciones', { params });
    return response.data;
  },

  getTransaccion: async (id) => {
    const response = await api.get(`/api/finanzas/transacciones/${id}`);
    return response.data;
  },

  createTransaccion: async (data) => {
    const response = await api.post('/api/finanzas/transacciones', data);
    return response.data;
  },

  updateTransaccion: async (id, data) => {
    const response = await api.put(`/api/finanzas/transacciones/${id}`, data);
    return response.data;
  },

  deleteTransaccion: async (id) => {
    const response = await api.delete(`/api/finanzas/transacciones/${id}`);
    return response.data;
  },

  // Estadísticas y reportes
  getEstadisticas: async () => {
    const response = await api.get('/api/finanzas/estadisticas');
    return response.data;
  },

  getGastosPorCategoria: async (params = {}) => {
    const response = await api.get('/api/finanzas/reportes/gastos-por-categoria', { params });
    return response.data;
  },

  // Gráficas
  getGraficas: async (params = {}) => {
    const response = await api.get('/api/finanzas/graficas', { params });
    return response.data;
  },

  /**
   * Exporta transacciones a CSV con filtros opcionales
   */
  exportarCSV: async (params = {}) => {
    const response = await api.get('/api/finanzas/exportar', {
      params,
      responseType: 'blob'
    });
    return response.data;
  }
};

// API de Hábitos
export const habitosAPI = {
  /**
   * Lista todos los hábitos
   */
  getAll: async (params = {}) => {
    const response = await api.get('/api/habitos/', { params });
    return response.data;
  },

  /**
   * Obtiene un hábito por ID
   */
  getById: async (id) => {
    const response = await api.get(`/api/habitos/${id}`);
    return response.data;
  },

  /**
   * Crea un nuevo hábito
   */
  create: async (data) => {
    const response = await api.post('/api/habitos/', data);
    return response.data;
  },

  /**
   * Actualiza un hábito
   */
  update: async (id, data) => {
    const response = await api.put(`/api/habitos/${id}`, data);
    return response.data;
  },

  /**
   * Elimina un hábito (archiva)
   */
  delete: async (id) => {
    const response = await api.delete(`/api/habitos/${id}`);
    return response.data;
  },

  /**
   * Marca un hábito como completado/no completado
   */
  marcar: async (id, params = {}) => {
    const response = await api.post(`/api/habitos/${id}/completar`, null, { params });
    return response.data;
  },

  /**
   * Obtiene los registros de un hábito
   */
  getRegistros: async (id, params = {}) => {
    const response = await api.get(`/api/habitos/${id}/registros`, { params });
    return response.data;
  },

  /**
   * Obtiene estadísticas generales
   */
  getStats: async () => {
    const response = await api.get('/api/habitos/stats/general');
    return response.data;
  },

  /**
   * Obtiene calendario del mes
   */
  getCalendario: async (year, month) => {
    const response = await api.get(`/api/habitos/stats/calendario/${year}/${month}`);
    return response.data;
  }
};

// API de Autenticación
export const authAPI = {
  /**
   * Registra un nuevo usuario
   */
  register: async (data) => {
    const response = await api.post('/api/auth/register', data);
    return response.data;
  },

  /**
   * Inicia sesión con email/username y contraseña
   */
  login: async (username_or_email, password) => {
    const response = await api.post('/api/auth/login', {
      username_or_email,
      password
    });
    return response.data;
  },

  /**
   * Obtiene el usuario actual autenticado
   */
  me: async () => {
    const response = await api.get('/api/auth/me');
    return response.data;
  },

  /**
   * Actualiza los datos del usuario actual
   */
  updateProfile: async (data) => {
    const response = await api.put('/api/auth/me', data);
    return response.data;
  },

  /**
   * Cambia la contraseña del usuario actual
   */
  changePassword: async (current_password, new_password) => {
    const response = await api.post('/api/auth/change-password', {
      current_password,
      new_password
    });
    return response.data;
  },

  /**
   * Cierra sesión
   */
  logout: async () => {
    const response = await api.post('/api/auth/logout');
    return response.data;
  },

  /**
   * Elimina la cuenta del usuario actual
   */
  deleteAccount: async (password) => {
    const response = await api.delete('/api/auth/me', {
      params: { password }
    });
    return response.data;
  }
};

// API de Objetivos
export const objetivosAPI = {
  /**
   * Lista todos los objetivos con filtros opcionales
   */
  getAll: async (params = {}) => {
    const response = await api.get('/api/objetivos/', { params });
    return response.data;
  },

  /**
   * Obtiene un objetivo por ID
   */
  getById: async (id) => {
    const response = await api.get(`/api/objetivos/${id}`);
    return response.data;
  },

  /**
   * Crea un nuevo objetivo
   */
  create: async (data) => {
    const response = await api.post('/api/objetivos/', data);
    return response.data;
  },

  /**
   * Actualiza un objetivo
   */
  update: async (id, data) => {
    const response = await api.put(`/api/objetivos/${id}`, data);
    return response.data;
  },

  /**
   * Elimina (archiva) un objetivo
   */
  delete: async (id) => {
    const response = await api.delete(`/api/objetivos/${id}`);
    return response.data;
  },

  /**
   * Actualiza el progreso de un objetivo
   */
  actualizarProgreso: async (id, valor_actual, notas = null) => {
    const response = await api.patch(`/api/objetivos/${id}/progreso`, {
      valor_actual,
      notas
    });
    return response.data;
  },

  /**
   * Cambia el estado de un objetivo
   */
  cambiarEstado: async (id, estado) => {
    const response = await api.patch(`/api/objetivos/${id}/estado`, { estado });
    return response.data;
  },

  /**
   * Obtiene estadísticas generales
   */
  getStats: async () => {
    const response = await api.get('/api/objetivos/stats/general');
    return response.data;
  },

  /**
   * Obtiene resumen completo
   */
  getResumen: async () => {
    const response = await api.get('/api/objetivos/stats/resumen');
    return response.data;
  }
};

// Health check general
export const healthCheck = async () => {
  const response = await api.get('/health');
  return response.data;
};

export default api;
