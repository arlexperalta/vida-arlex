# Guía: Desarrollo Local con Claude Code → VPS

## 🎯 Objetivo

Desarrollar el proyecto localmente usando Claude Code, probarlo bien, y luego subirlo a VPS con Antigravity.

---

## 📁 ESTRUCTURA DEL PROYECTO

```
gestion-vida-arlex/
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py                 # FastAPI app principal
│   │   ├── config.py               # Configuración (DB, APIs, etc)
│   │   ├── database.py             # Conexión a PostgreSQL
│   │   ├── models/                 # Modelos SQLAlchemy
│   │   │   ├── __init__.py
│   │   │   ├── proyecto.py
│   │   │   ├── evento.py
│   │   │   ├── transaccion.py
│   │   │   └── ...
│   │   ├── schemas/                # Pydantic schemas
│   │   │   ├── __init__.py
│   │   │   ├── proyecto.py
│   │   │   ├── evento.py
│   │   │   └── ...
│   │   ├── routers/                # API endpoints
│   │   │   ├── __init__.py
│   │   │   ├── proyectos.py
│   │   │   ├── calendario.py
│   │   │   ├── finanzas.py
│   │   │   └── ...
│   │   ├── services/               # Lógica de negocio
│   │   │   ├── __init__.py
│   │   │   ├── ia_service.py       # Claude API
│   │   │   ├── tasa_cambio.py      # API USD/Bs
│   │   │   └── ...
│   │   └── utils/                  # Utilidades
│   │       ├── __init__.py
│   │       └── helpers.py
│   ├── alembic/                    # Migraciones DB
│   │   └── versions/
│   ├── tests/                      # Tests
│   │   ├── test_proyectos.py
│   │   └── ...
│   ├── requirements.txt            # Dependencias Python
│   ├── .env.example                # Variables de entorno (template)
│   ├── .env                        # Variables de entorno (local)
│   └── README.md
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── common/             # Componentes reutilizables
│   │   │   │   ├── Button.jsx
│   │   │   │   ├── Modal.jsx
│   │   │   │   └── ...
│   │   │   ├── proyectos/
│   │   │   │   ├── ProyectoCard.jsx
│   │   │   │   ├── ProyectoList.jsx
│   │   │   │   └── ...
│   │   │   ├── calendario/
│   │   │   ├── finanzas/
│   │   │   └── dashboard/
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Proyectos.jsx
│   │   │   ├── Calendario.jsx
│   │   │   ├── Finanzas.jsx
│   │   │   └── ...
│   │   ├── services/
│   │   │   ├── api.js              # Cliente API
│   │   │   └── ...
│   │   ├── store/                  # Estado global (Zustand)
│   │   │   ├── proyectoStore.js
│   │   │   └── ...
│   │   ├── utils/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── .env.example
│   ├── .env.local
│   └── README.md
│
├── docker/                         # Para desarrollo local
│   ├── docker-compose.yml
│   ├── backend.Dockerfile
│   └── frontend.Dockerfile
│
├── docs/                           # Documentación
│   ├── api/
│   ├── modelos-datos.md
│   └── arquitectura.md
│
├── scripts/                        # Scripts útiles
│   ├── setup.sh                    # Setup inicial
│   ├── migrate.sh                  # Ejecutar migraciones
│   └── deploy.sh                   # Deploy a VPS
│
├── .gitignore
├── README.md                       # Documentación principal
└── proyecto-gestion-arlex.md       # Documento de referencia
```

---

## 🛠️ SETUP INICIAL (LOCAL)

### 1. Requisitos Previos

```bash
# Instalar en tu máquina:
- Python 3.11+
- Node.js 18+
- PostgreSQL 15+
- Git
- Docker & Docker Compose (opcional pero recomendado)
```

### 2. Crear Proyecto

```bash
# Crear directorio principal
mkdir gestion-vida-arlex
cd gestion-vida-arlex

# Inicializar git
git init

# Crear estructura básica
mkdir -p backend/app/{models,schemas,routers,services,utils}
mkdir -p frontend/src/{components,pages,services,store,utils}
mkdir -p docker docs scripts
```

### 3. Backend Setup

```bash
cd backend

# Crear entorno virtual
python -m venv venv

# Activar (Linux/Mac)
source venv/bin/activate
# O (Windows)
venv\Scripts\activate

# Crear requirements.txt inicial
cat > requirements.txt << EOF
fastapi==0.104.1
uvicorn[standard]==0.24.0
sqlalchemy==2.0.23
alembic==1.13.0
psycopg2-binary==2.9.9
pydantic==2.5.0
pydantic-settings==2.1.0
python-dotenv==1.0.0
python-multipart==0.0.6
python-jose[cryptography]==3.3.0
passlib[bcrypt]==1.7.4
httpx==0.25.2
anthropic==0.7.8
redis==5.0.1
celery==5.3.4
pytest==7.4.3
pytest-asyncio==0.21.1
EOF

# Instalar dependencias
pip install -r requirements.txt

# Crear .env.example
cat > .env.example << EOF
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/gestion_vida

# APIs
CLAUDE_API_KEY=your_claude_api_key_here
GOOGLE_CALENDAR_CREDENTIALS=path/to/credentials.json

# Tasa de Cambio
BCV_API_URL=https://api.bcv.org.ve/...

# Security
SECRET_KEY=your_secret_key_here
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30

# CORS
FRONTEND_URL=http://localhost:5173

# Redis (para caché y Celery)
REDIS_URL=redis://localhost:6379/0
EOF

# Copiar para uso local
cp .env.example .env
# IMPORTANTE: Editar .env con tus credenciales reales
```

### 4. PostgreSQL Setup Local

**Opción A: Docker (Recomendado)**

```bash
# Crear docker-compose.yml en la raíz
cd ..
cat > docker/docker-compose.dev.yml << EOF
version: '3.8'

services:
  postgres:
    image: postgres:15-alpine
    container_name: gestion_vida_db
    environment:
      POSTGRES_USER: arlex
      POSTGRES_PASSWORD: dev_password
      POSTGRES_DB: gestion_vida
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
    restart: unless-stopped

  redis:
    image: redis:7-alpine
    container_name: gestion_vida_redis
    ports:
      - "6379:6379"
    restart: unless-stopped

volumes:
  postgres_data:
EOF

# Iniciar servicios
docker-compose -f docker/docker-compose.dev.yml up -d

# Ver logs
docker-compose -f docker/docker-compose.dev.yml logs -f
```

**Opción B: PostgreSQL Nativo**

```bash
# Ubuntu/Debian
sudo apt update
sudo apt install postgresql postgresql-contrib

# Crear base de datos
sudo -u postgres psql
CREATE DATABASE gestion_vida;
CREATE USER arlex WITH PASSWORD 'tu_password';
GRANT ALL PRIVILEGES ON DATABASE gestion_vida TO arlex;
\q
```

### 5. Frontend Setup

```bash
cd frontend

# Crear proyecto Vite + React
npm create vite@latest . -- --template react

# Instalar dependencias adicionales
npm install \
  axios \
  zustand \
  react-router-dom \
  @tanstack/react-query \
  react-hook-form \
  zod \
  lucide-react \
  recharts \
  date-fns

# Tailwind CSS
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p

# Crear .env.local
cat > .env.local << EOF
VITE_API_URL=http://localhost:8000
VITE_APP_NAME=Gestión Vida Arlex
EOF
```

### 6. Inicializar Base de Datos

```bash
cd backend

# Inicializar Alembic
alembic init alembic

# Editar alembic.ini con tu DATABASE_URL

# Crear primera migración
alembic revision --autogenerate -m "Initial schema"

# Aplicar migración
alembic upgrade head
```

---

## 🚀 DESARROLLO CON CLAUDE CODE

### Prompt para Claude Code

```
Hola! Voy a desarrollar un sistema de gestión de vida completo. 
Ya tengo la estructura del proyecto lista.

Por favor:
1. Lee el archivo proyecto-gestion-arlex.md para entender la visión completa
2. Empecemos con el Módulo 1: Proyectos (ya existe como MVP)
3. Luego implementaremos:
   - Dashboard Central
   - Módulo de Calendario
   - Módulo de Finanzas (con USD/Bs)

Estructura del proyecto:
[Pegar la estructura de arriba]

Tecnologías:
- Backend: FastAPI + SQLAlchemy + PostgreSQL
- Frontend: React + Vite + Tailwind + Zustand
- IA: Claude API para asistente inteligente

¿Empezamos? Primero ayúdame a:
1. Configurar la conexión a la base de datos
2. Crear los modelos SQLAlchemy para proyectos
3. Crear los endpoints de la API
4. Crear los componentes de React

Usa el documento proyecto-gestion-arlex.md como referencia para los modelos de datos.
```

### Workflow con Claude Code

```bash
# 1. Abrir Claude Code en el directorio del proyecto
cd gestion-vida-arlex
claude

# 2. Claude Code te ayudará a:
# - Escribir código
# - Crear archivos
# - Configurar servicios
# - Solucionar errores
# - Hacer tests

# 3. Ir iterando módulo por módulo
# Fase 1a: Backend de Proyectos
# Fase 1b: Frontend de Proyectos
# Fase 1c: Integración y pruebas
# Fase 2a: Dashboard Central
# ...etc
```

---

## 🧪 TESTING LOCAL

### Backend

```bash
cd backend

# Ejecutar todos los tests
pytest

# Con coverage
pytest --cov=app tests/

# Test específico
pytest tests/test_proyectos.py -v
```

### Frontend

```bash
cd frontend

# Ejecutar tests
npm test

# Con cobertura
npm test -- --coverage

# E2E (si implementas Playwright)
npm run test:e2e
```

### Testing Manual

```bash
# Terminal 1: Backend
cd backend
source venv/bin/activate
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

# Terminal 2: Frontend
cd frontend
npm run dev

# Abrir navegador
http://localhost:5173

# Probar API directamente
http://localhost:8000/docs  # Swagger UI
```

---

## 📦 PREPARAR PARA VPS

### 1. Crear Dockerfile para Backend

```dockerfile
# backend/Dockerfile
FROM python:3.11-slim

WORKDIR /app

# Instalar dependencias del sistema
RUN apt-get update && apt-get install -y \
    postgresql-client \
    && rm -rf /var/lib/apt/lists/*

# Copiar requirements
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copiar código
COPY . .

# Exponer puerto
EXPOSE 8000

# Comando para producción
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

### 2. Crear Dockerfile para Frontend

```dockerfile
# frontend/Dockerfile
FROM node:18-alpine AS builder

WORKDIR /app

# Copiar package files
COPY package*.json ./
RUN npm ci

# Copiar código y compilar
COPY . .
RUN npm run build

# Imagen de producción con nginx
FROM nginx:alpine

# Copiar build
COPY --from=builder /app/dist /usr/share/nginx/html

# Copiar configuración nginx
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
```

### 3. Docker Compose para Producción

```yaml
# docker-compose.prod.yml
version: '3.8'

services:
  postgres:
    image: postgres:15-alpine
    environment:
      POSTGRES_USER: ${DB_USER}
      POSTGRES_PASSWORD: ${DB_PASSWORD}
      POSTGRES_DB: ${DB_NAME}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    networks:
      - backend

  redis:
    image: redis:7-alpine
    networks:
      - backend

  backend:
    build: ./backend
    environment:
      DATABASE_URL: postgresql://${DB_USER}:${DB_PASSWORD}@postgres:5432/${DB_NAME}
      REDIS_URL: redis://redis:6379/0
      CLAUDE_API_KEY: ${CLAUDE_API_KEY}
    depends_on:
      - postgres
      - redis
    networks:
      - backend
      - frontend

  frontend:
    build: ./frontend
    ports:
      - "80:80"
      - "443:443"
    depends_on:
      - backend
    networks:
      - frontend

  # Celery worker (para tareas asíncronas)
  celery_worker:
    build: ./backend
    command: celery -A app.celery_app worker --loglevel=info
    environment:
      DATABASE_URL: postgresql://${DB_USER}:${DB_PASSWORD}@postgres:5432/${DB_NAME}
      REDIS_URL: redis://redis:6379/0
    depends_on:
      - postgres
      - redis
    networks:
      - backend

networks:
  backend:
  frontend:

volumes:
  postgres_data:
```

---

## 🚀 DEPLOY A VPS CON ANTIGRAVITY

### Opción 1: Usando Antigravity CLI

```bash
# Instalar Antigravity (si no lo tienes)
curl -sSL https://get.antigravity.dev | sh

# Login
antigravity login

# Inicializar proyecto
antigravity init

# Configurar
antigravity config set app_name gestion-vida-arlex
antigravity config set region us-east

# Deploy
antigravity deploy

# Ver logs
antigravity logs --follow

# Ver status
antigravity status
```

### Opción 2: Deploy Manual a VPS

```bash
# Script de deploy
cat > scripts/deploy.sh << 'EOF'
#!/bin/bash

# Variables
VPS_HOST="tu-vps.com"
VPS_USER="arlex"
DEPLOY_DIR="/opt/gestion-vida"

echo "🚀 Deploying to VPS..."

# 1. Comprimir proyecto
tar -czf deploy.tar.gz \
  --exclude='node_modules' \
  --exclude='venv' \
  --exclude='__pycache__' \
  --exclude='.git' \
  .

# 2. Copiar a VPS
scp deploy.tar.gz ${VPS_USER}@${VPS_HOST}:/tmp/

# 3. Ejecutar en VPS
ssh ${VPS_USER}@${VPS_HOST} << 'ENDSSH'
cd /tmp
sudo mkdir -p /opt/gestion-vida
sudo tar -xzf deploy.tar.gz -C /opt/gestion-vida
cd /opt/gestion-vida

# Instalar dependencias
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt

cd ../frontend
npm ci
npm run build

# Reiniciar servicios
sudo systemctl restart gestion-vida-backend
sudo systemctl restart gestion-vida-frontend

echo "✅ Deploy completado!"
ENDSSH

# 4. Limpiar
rm deploy.tar.gz

echo "✅ Deployment completed successfully!"
EOF

chmod +x scripts/deploy.sh
```

### Configurar Servicios Systemd (en VPS)

```bash
# Backend Service
sudo cat > /etc/systemd/system/gestion-vida-backend.service << EOF
[Unit]
Description=Gestión Vida Backend
After=network.target postgresql.service

[Service]
Type=simple
User=arlex
WorkingDirectory=/opt/gestion-vida/backend
Environment="PATH=/opt/gestion-vida/backend/venv/bin"
ExecStart=/opt/gestion-vida/backend/venv/bin/uvicorn app.main:app --host 0.0.0.0 --port 8000
Restart=always

[Install]
WantedBy=multi-user.target
EOF

# Frontend con Nginx
sudo cat > /etc/nginx/sites-available/gestion-vida << EOF
server {
    listen 80;
    server_name tu-dominio.com;

    root /opt/gestion-vida/frontend/dist;
    index index.html;

    location / {
        try_files \$uri \$uri/ /index.html;
    }

    location /api {
        proxy_pass http://localhost:8000;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
    }
}
EOF

# Habilitar servicios
sudo systemctl enable gestion-vida-backend
sudo systemctl start gestion-vida-backend
sudo systemctl enable nginx
sudo systemctl restart nginx
```

---

## 🔄 WORKFLOW COMPLETO

### Desarrollo Diario

```bash
# 1. Pull últimos cambios
git pull origin main

# 2. Activar entornos
cd backend && source venv/bin/activate
cd frontend

# 3. Correr en desarrollo
# Terminal 1: Backend
cd backend
uvicorn app.main:app --reload

# Terminal 2: Frontend
cd frontend
npm run dev

# 4. Hacer cambios con Claude Code
claude

# 5. Probar localmente
# [Navegar y probar en http://localhost:5173]

# 6. Hacer commit
git add .
git commit -m "feat: implementar módulo X"
git push origin main

# 7. Deploy a VPS
./scripts/deploy.sh
```

### Integración con Antigravity

Si Antigravity es tu plataforma de deployment, el workflow sería:

```bash
# Después de probar localmente
antigravity deploy --env production

# O específico
antigravity deploy backend
antigravity deploy frontend

# Rollback si hay problemas
antigravity rollback

# Ver logs en tiempo real
antigravity logs --follow --service backend
```

---

## 📝 CHECKLIST PRE-DEPLOY

Antes de subir a producción, verificar:

### Backend
- [ ] Todas las migraciones aplicadas
- [ ] Tests pasando
- [ ] Variables de entorno configuradas
- [ ] CORS configurado para dominio de producción
- [ ] Rate limiting activado
- [ ] Logs configurados
- [ ] Health check endpoint funcionando

### Frontend
- [ ] Build de producción funciona
- [ ] API URL apuntando a producción
- [ ] Assets optimizados
- [ ] PWA configurado (si aplica)
- [ ] Meta tags y SEO
- [ ] Analytics configurado

### Base de Datos
- [ ] Backup configurado
- [ ] Índices creados
- [ ] Conexiones pooling configurado
- [ ] Credenciales seguras

### Seguridad
- [ ] HTTPS configurado
- [ ] Secrets no hardcodeados
- [ ] Rate limiting
- [ ] CORS restrictivo
- [ ] Input validation
- [ ] SQL injection prevention

---

## 🆘 TROUBLESHOOTING

### Problemas Comunes

**1. Error de conexión a PostgreSQL**
```bash
# Verificar que PostgreSQL está corriendo
sudo systemctl status postgresql

# Verificar conexión
psql -U arlex -d gestion_vida -h localhost

# Ver logs
sudo tail -f /var/log/postgresql/postgresql-15-main.log
```

**2. Frontend no conecta con Backend**
```bash
# Verificar CORS en backend
# Verificar VITE_API_URL en frontend
# Verificar que ambos están corriendo
```

**3. Migraciones fallan**
```bash
# Ver estado de migraciones
alembic current

# Resetear a versión anterior
alembic downgrade -1

# Ver historial
alembic history
```

---

## 📚 RECURSOS

### Documentación
- [FastAPI](https://fastapi.tiangolo.com/)
- [SQLAlchemy](https://docs.sqlalchemy.org/)
- [React](https://react.dev/)
- [Vite](https://vitejs.dev/)
- [PostgreSQL](https://www.postgresql.org/docs/)

### Herramientas
- [Claude Code](https://docs.anthropic.com/claude/docs/claude-code)
- [Docker](https://docs.docker.com/)
- [Nginx](https://nginx.org/en/docs/)

---

**Última actualización:** 30 de Noviembre, 2025
**Autor:** Arlex
**Versión:** 1.0
