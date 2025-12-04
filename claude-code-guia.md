# Claude Code - Guía Rápida para Gestión Vida

## 🎯 Setup Inicial

### Paso 1: Ejecutar Setup Automático
```bash
# En el directorio donde quieres el proyecto
bash setup-rapido.sh
```

Esto creará toda la estructura y configurará todo automáticamente.

---

## 🤖 Usar Claude Code

### Iniciar Claude Code
```bash
cd gestion-vida-arlex
claude
```

### Prompts Iniciales Recomendados

#### 1️⃣ Primer Prompt - Entender el Proyecto
```
Hola! Necesito tu ayuda para desarrollar un sistema de gestión de vida completo.

Por favor, lee estos dos archivos para entender el proyecto:
1. proyecto-gestion-arlex.md - Visión completa y todos los módulos
2. guia-desarrollo-local.md - Setup técnico y arquitectura

Después de leerlos, confirma que entiendes:
- La visión del proyecto (13 módulos)
- Stack tecnológico (FastAPI + React + PostgreSQL)
- Estructura de directorios
- Plan de implementación por fases

¿Listo para empezar?
```

#### 2️⃣ Segundo Prompt - Implementar Base de Datos
```
Perfecto! Empecemos con lo más importante: la base de datos.

Necesito que me ayudes a:

1. Crear el archivo database.py con la conexión a PostgreSQL
   - Usar SQLAlchemy 2.0
   - Pool de conexiones
   - Session management

2. Crear los modelos SQLAlchemy para el Módulo 1: Proyectos
   Basándote en el documento proyecto-gestion-arlex.md, crear:
   - Modelo Proyecto (con todos sus campos)
   - Modelo Subtarea
   - Relaciones entre modelos

3. Configurar Alembic para migraciones
   - Editar alembic.ini
   - Crear env.py
   - Crear primera migración

Ubicación:
- backend/app/database.py
- backend/app/models/proyecto.py
- backend/alembic/

Usa el modelo de datos del documento como referencia.
```

#### 3️⃣ Tercer Prompt - API Endpoints
```
Genial! Ahora necesito los endpoints de la API para Proyectos.

Crear:
1. Schemas Pydantic (backend/app/schemas/proyecto.py)
   - ProyectoCreate
   - ProyectoUpdate
   - ProyectoResponse
   - SubtareaCreate, etc.

2. Router (backend/app/routers/proyectos.py)
   Endpoints:
   - GET /proyectos - Listar todos
   - GET /proyectos/{id} - Obtener uno
   - POST /proyectos - Crear
   - PUT /proyectos/{id} - Actualizar
   - DELETE /proyectos/{id} - Eliminar
   - PATCH /proyectos/{id}/progreso - Actualizar progreso
   - POST /proyectos/{id}/subtareas - Agregar subtarea
   - GET /proyectos/stats - Estadísticas

3. Actualizar main.py para incluir el router

Asegúrate de:
- Manejo de errores apropiado
- Validación con Pydantic
- Responses con status codes correctos
- Documentación de cada endpoint
```

#### 4️⃣ Cuarto Prompt - Frontend Base
```
Ahora vamos con el frontend!

Crear la estructura base de React:

1. API Service (src/services/api.js)
   - Cliente Axios configurado
   - Funciones para cada endpoint
   - Manejo de errores

2. Zustand Store (src/store/proyectoStore.js)
   - Estado global de proyectos
   - Acciones (fetch, create, update, delete)
   - Estado de loading y errores

3. Componentes básicos (src/components/common/)
   - Button.jsx
   - Modal.jsx
   - Card.jsx
   - Loading.jsx

Usa Tailwind CSS con el tema dark que definimos:
- background: #0f0f0f
- surface: #1a1a1a
- accent: #3b82f6
```

#### 5️⃣ Quinto Prompt - Dashboard de Proyectos
```
Crear el dashboard de proyectos completo:

1. Componentes de Proyectos (src/components/proyectos/)
   - ProyectoCard.jsx - Tarjeta individual
   - ProyectoList.jsx - Lista de proyectos
   - ProyectoForm.jsx - Formulario crear/editar
   - ProyectoKanban.jsx - Vista Kanban
   - ProyectoStats.jsx - Estadísticas

2. Página principal (src/pages/Proyectos.jsx)
   - Integrar todos los componentes
   - Filtros (estado, prioridad)
   - Búsqueda
   - Toggle entre vistas (grid, list, kanban)

3. Estilos con Tailwind
   - Dark mode
   - Responsive
   - Animaciones suaves

Referencia: El dashboard que ya existe pero mejorado.
```

---

## 📋 Prompts por Módulo

### Para Módulo de Calendario
```
Ahora vamos a implementar el Módulo de Calendario.

Revisa la sección "MÓDULO 2: CALENDARIO Y TIEMPO" en proyecto-gestion-arlex.md

Necesito:
1. Modelo SQLAlchemy (Evento) con el schema definido
2. Endpoints CRUD para eventos
3. Integración con Google Calendar API (básica)
4. Frontend con:
   - Vista día/semana/mes
   - Crear/editar eventos
   - Time blocking visual

Tecnologías adicionales:
- Backend: google-auth-oauthlib, google-api-python-client
- Frontend: react-calendar o similar

¿Empezamos por el backend?
```

### Para Módulo de Finanzas
```
Implementar el Módulo de Finanzas (USD/Bs).

Ver "MÓDULO 3: FINANZAS PERSONALES" en proyecto-gestion-arlex.md

Necesito:
1. Modelos:
   - Transaccion (con monto, moneda USD/Bs)
   - Cuenta
   - MetaFinanciera
   - TasaCambio

2. Servicio para API de tasa USD/Bs
   - Obtener tasa actual del BCV
   - Cachear en Redis
   - Actualizar diariamente

3. Endpoints:
   - CRUD transacciones
   - Dashboard financiero
   - Conversión USD ↔ Bs
   - Reportes

4. Frontend:
   - Dashboard con gráficos (Recharts)
   - Formulario de transacciones
   - Visualización de balance
   - Conversión en tiempo real

¿Por dónde empezamos?
```

### Para Dashboard Central
```
Crear el Dashboard Central Unificado.

Ver "MÓDULO 11: DASHBOARD CENTRAL" en proyecto-gestion-arlex.md

Este es "El Comando" - vista 360° de la vida.

Necesito:
1. Endpoint /api/dashboard/summary
   - Resumen del día
   - Métricas de todos los módulos
   - Próximos eventos
   - Tareas prioritarias

2. Componente Dashboard (src/pages/Dashboard.jsx)
   - Layout con widgets
   - Resumen del día
   - Calendario mini
   - Balance financiero
   - Hábitos del día
   - Progreso de objetivos

3. Widgets personalizables
   - Cada widget es un componente independiente
   - Sistema de grid para reorganizar

El dashboard debe sentirse como un "command center".
```

### Para Asistente IA (Claude)
```
Implementar el Asistente IA con Claude API.

Ver "MÓDULO 12: ASISTENTE IA" en proyecto-gestion-arlex.md

Necesito:
1. Service (backend/app/services/ia_service.py)
   - Cliente de Claude API
   - Función para generar respuestas
   - Contexto de la conversación
   - Acceso a datos del usuario (proyectos, finanzas, etc.)

2. Endpoint /api/ia/chat
   - POST para enviar mensaje
   - Streaming de respuestas (opcional)
   - Historial de conversación

3. Frontend (src/components/ia/)
   - Chat interface
   - Burbuja flotante
   - Sugerencias rápidas
   - Comandos de voz (futuro)

4. Funcionalidades:
   - "¿Cómo va mi semana?"
   - "Agrega tarea: [descripción]"
   - "¿Cuánto gasté en [categoría]?"
   - Análisis proactivo

Importante: La IA debe tener contexto completo del usuario.
```

---

## 🔄 Workflow Típico con Claude Code

### 1. Planificar
```
"Vamos a implementar [característica X]. 
Primero, explícame tu plan de implementación:
- ¿Qué archivos crearemos/modificaremos?
- ¿En qué orden?
- ¿Qué dependencias necesitamos?

Espera mi aprobación antes de escribir código."
```

### 2. Implementar
```
"Perfecto, adelante con el plan. 
Crea/modifica los archivos uno por uno.
Explica qué hace cada parte importante del código."
```

### 3. Revisar
```
"Revisa el código que acabas de crear:
- ¿Hay mejores prácticas que podemos aplicar?
- ¿Falta manejo de errores?
- ¿Está bien documentado?
- ¿Necesitamos tests?"
```

### 4. Probar
```
"Crea tests para [funcionalidad X].
Usa pytest para backend y vitest para frontend.
Incluye casos edge cases."
```

### 5. Documentar
```
"Documenta esta nueva funcionalidad:
1. Actualiza el README con instrucciones
2. Agrega comentarios JSDoc/docstrings
3. Crea ejemplos de uso"
```

---

## 💡 Tips para Claude Code

### ✅ Buenos Prompts
- Específico: "Crea el modelo Proyecto con estos campos: [lista]"
- Referencia documentos: "Basándote en proyecto-gestion-arlex.md..."
- Paso a paso: "Primero X, luego Y, finalmente Z"
- Pide explicaciones: "Explica por qué elegiste este approach"

### ❌ Evitar
- Muy vago: "Haz una app"
- Sin contexto: No mencionar archivos de referencia
- Todo junto: Pedir 10 cosas a la vez
- Sin revisar: No verificar lo que genera

### 🎯 Estrategia
1. **Módulo por módulo** - No saltar entre módulos
2. **Backend primero** - Luego frontend
3. **MVP primero** - Luego features avanzadas
4. **Probar siempre** - Antes de seguir
5. **Iterar** - Mejora continua

---

## 🐛 Debugging con Claude Code

```
"Tengo este error: [pegar error]

En el archivo: [archivo]
Línea: [número]

¿Qué lo causa y cómo lo arreglo?"
```

```
"Este endpoint no funciona: [endpoint]
Request: [mostrar request]
Response: [mostrar response]

Revisa el código y encuentra el problema."
```

---

## 📊 Pedir Mejoras

```
"Este código funciona pero quiero mejorarlo:
[pegar código]

Sugerencias para:
- Performance
- Legibilidad
- Mantenibilidad
- Seguridad"
```

---

## 🚀 Deploy a VPS

```
"Necesito preparar el proyecto para producción.

Ayúdame a:
1. Crear Dockerfile para backend y frontend
2. Docker Compose para producción
3. Nginx config
4. Scripts de deploy
5. Variables de entorno seguras

Servidor: Ubuntu 22.04 en VPS"
```

---

## 📝 Comandos Rápidos

```bash
# Iniciar todo en desarrollo
cd backend && source venv/bin/activate && uvicorn app.main:app --reload &
cd frontend && npm run dev

# Crear migración
cd backend && alembic revision --autogenerate -m "descripción"

# Aplicar migraciones
alembic upgrade head

# Tests
cd backend && pytest
cd frontend && npm test

# Build para producción
cd frontend && npm run build

# Ver logs de Docker
docker-compose -f docker/docker-compose.dev.yml logs -f
```

---

## 📚 Recursos Útiles

- [Claude Code Docs](https://docs.anthropic.com/claude/docs/claude-code)
- [FastAPI Best Practices](https://fastapi.tiangolo.com/tutorial/)
- [React Patterns](https://react.dev/learn)
- Documento del proyecto: `proyecto-gestion-arlex.md`
- Guía técnica: `guia-desarrollo-local.md`

---

**¡Éxito con el desarrollo!** 🚀
