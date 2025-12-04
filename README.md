# 📊 Gestión Vida - Sistema de Gestión Personal Integral

> **Progressive Web App** para gestionar proyectos, finanzas, hábitos, objetivos y calendario

[![PWA Ready](https://img.shields.io/badge/PWA-Ready-success)]() [![React](https://img.shields.io/badge/React-18.3-blue)]() [![FastAPI](https://img.shields.io/badge/FastAPI-0.115-green)]() [![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-blue)]()

---

## ✨ Características

### 📱 Progressive Web App
- ✅ **Instalable** como app nativa en móvil y desktop
- ✅ **Funciona offline** con service workers
- ✅ **Auto-actualizable** sin intervención del usuario

### 🎯 Módulos Completados (7/7)

| Módulo | Funcionalidad | Endpoints | Estado |
|--------|---------------|-----------|--------|
| **Dashboard** | Vista general con métricas, insights IA | 2 | ✅ |
| **Proyectos** | Gestión de proyectos con subtareas | 14 | ✅ |
| **Calendario** | Eventos y eventos recurrentes | 16 | ✅ |
| **Finanzas** | Cuentas, transacciones, presupuestos | 18 | ✅ |
| **Hábitos** | Tracking de hábitos con streaks | 12 | ✅ |
| **Objetivos** | Seguimiento de metas con progreso | 12 | ✅ |
| **Autenticación** | Registro, login, JWT | 8 | ✅ |

**Total**: 7 módulos, 82 endpoints

### 🎨 UI/UX Mejorado

- **Cards interactivas** con animaciones suaves
- **Hover effects** y micro-interacciones
- **Números animados** (count-up effect)
- **Sparklines** para visualizar tendencias
- **Barras de progreso animadas** con colores dinámicos
- **Indicadores de tendencia** (↑↓) con colores
- **Dark mode** optimizado
- **Responsive** para todos los dispositivos

---

## 🚀 Quick Start

### Prerrequisitos
- Python 3.11+
- Node.js 18+
- PostgreSQL 15+

### 1. Backend

```bash
cd backend

# Crear y activar virtual environment
python -m venv venv
venv\Scripts\activate  # Windows

# Instalar dependencias
pip install -r requirements.txt

# Configurar .env (copiar de .env.example)
copy .env.example .env

# Ejecutar migraciones
alembic upgrade head

# Iniciar servidor
uvicorn app.main:app --host 0.0.0.0 --port 8001 --reload
```

### 2. Frontend

```bash
cd frontend

# Instalar dependencias
npm install

# Configurar .env
echo VITE_API_URL=http://localhost:8001 > .env

# Iniciar dev server
npm run dev
```

### 3. Acceder

- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:8001
- **API Docs**: http://localhost:8001/docs

---

## 📦 Stack Tecnológico

### Backend
- FastAPI 0.115+ | SQLAlchemy 2.0 | PostgreSQL 15
- Argon2 (password hashing) | JWT (auth)
- Claude API (IA) | slowapi (rate limiting)

### Frontend
- React 18.3 | Vite 6.0 | React Router 6.28
- Zustand 5.0 (state) | Tailwind CSS 3.4
- Axios | Recharts | vite-plugin-pwa

---

## 📱 Instalar como PWA

### Móvil:
1. Abre la app en Chrome/Safari
2. Toca "Agregar a pantalla de inicio"

### Desktop:
1. Abre la app en Chrome/Edge
2. Haz clic en el ícono de instalación (+)

---

## 🚀 Despliegue a Producción

Ver guía completa en **[DEPLOYMENT.md](DEPLOYMENT.md)**

Opciones recomendadas:
- Vercel (Frontend) + Railway (Backend) - GRATIS
- Docker Compose en VPS
- Servidor tradicional (Ubuntu + Nginx)

---

## 🏗️ Arquitectura

```
gestion-vida-arlex/
├── backend/
│   ├── app/
│   │   ├── core/          # Security, config
│   │   ├── models/        # Database models
│   │   ├── schemas/       # Pydantic schemas
│   │   ├── routers/       # API endpoints
│   │   └── services/      # Business logic
│   └── alembic/           # Migrations
│
├── frontend/
│   ├── src/
│   │   ├── components/    # React components
│   │   ├── pages/         # Pages
│   │   ├── services/      # API clients
│   │   └── stores/        # State management
│   └── public/            # PWA icons
│
├── DEPLOYMENT.md          # Deployment guide
├── PROJECT_STATUS.md      # Project status
└── README.md             # This file
```

---

## 🔒 Seguridad

- JWT Authentication | Argon2 hashing
- Rate limiting | CORS restrictivo
- Input validation (Pydantic v2)
- SQL injection prevention (ORM)
- HTTPS ready

---

## 📊 Base de Datos

**13 tablas** con relaciones optimizadas:
- usuarios, proyectos, subtareas
- eventos, eventos_recurrentes
- cuentas, categorias, transacciones
- presupuestos, metas_ahorro
- habitos, objetivos

---

## 🎯 Estado del Proyecto

**✅ PRODUCTION READY**

- ✅ Todas las funcionalidades implementadas
- ✅ PWA configurada
- ✅ UI mejorada con animaciones
- ✅ Seguridad implementada
- ✅ Documentación completa

---

## 👤 Autor

**Arlex** - Diciembre 2025

---

Ver **[DEPLOYMENT.md](DEPLOYMENT.md)** para instrucciones completas de despliegue.
