#!/bin/bash

# Script de Setup Rápido para Gestión Vida Arlex
# Ejecutar: bash setup-rapido.sh

set -e  # Salir si hay errores

echo "🚀 Setup Rápido - Gestión Vida Arlex"
echo "======================================"
echo ""

# Colores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Función para imprimir con color
print_success() {
    echo -e "${GREEN}✓ $1${NC}"
}

print_error() {
    echo -e "${RED}✗ $1${NC}"
}

print_info() {
    echo -e "${YELLOW}→ $1${NC}"
}

# 1. Verificar requisitos
print_info "Verificando requisitos previos..."

command -v python3 >/dev/null 2>&1 || { print_error "Python 3 no está instalado"; exit 1; }
command -v node >/dev/null 2>&1 || { print_error "Node.js no está instalado"; exit 1; }
command -v docker >/dev/null 2>&1 || { print_error "Docker no está instalado"; exit 1; }

print_success "Todos los requisitos están instalados"
echo ""

# 2. Crear estructura de directorios
print_info "Creando estructura de directorios..."

mkdir -p backend/app/{models,schemas,routers,services,utils}
mkdir -p backend/alembic/versions
mkdir -p backend/tests
mkdir -p frontend/src/{components/{common,proyectos,calendario,finanzas,dashboard},pages,services,store,utils}
mkdir -p docker
mkdir -p docs/{api,modelos}
mkdir -p scripts

print_success "Estructura de directorios creada"
echo ""

# 3. Setup Backend
print_info "Configurando backend..."

cd backend

# Crear entorno virtual
if [ ! -d "venv" ]; then
    python3 -m venv venv
    print_success "Entorno virtual creado"
fi

# Activar entorno virtual
source venv/bin/activate

# Crear requirements.txt
cat > requirements.txt << 'EOF'
# FastAPI y ASGI server
fastapi==0.104.1
uvicorn[standard]==0.24.0

# Base de datos
sqlalchemy==2.0.23
alembic==1.13.0
psycopg2-binary==2.9.9

# Validación y configuración
pydantic==2.5.0
pydantic-settings==2.1.0
python-dotenv==1.0.0

# Utilidades
python-multipart==0.0.6
python-jose[cryptography]==3.3.0
passlib[bcrypt]==1.7.4
httpx==0.25.2

# APIs externas
anthropic==0.7.8

# Caché y tareas
redis==5.0.1
celery==5.3.4

# Testing
pytest==7.4.3
pytest-asyncio==0.21.1
pytest-cov==4.1.0

# CORS
fastapi-cors==0.0.6
EOF

# Instalar dependencias
pip install -r requirements.txt
print_success "Dependencias de Python instaladas"

# Crear .env
cat > .env << 'EOF'
# Database
DATABASE_URL=postgresql://arlex:dev_password@localhost:5432/gestion_vida

# APIs
CLAUDE_API_KEY=your_claude_api_key_here

# Security
SECRET_KEY=dev_secret_key_change_in_production
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30

# CORS
FRONTEND_URL=http://localhost:5173

# Redis
REDIS_URL=redis://localhost:6379/0

# Environment
ENVIRONMENT=development
EOF

print_success "Archivo .env creado"

# Crear archivo main.py básico
cat > app/main.py << 'EOF'
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings

app = FastAPI(
    title="Gestión Vida API",
    description="API para sistema de gestión de vida personal y profesional",
    version="1.0.0"
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_URL],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def root():
    return {
        "message": "Bienvenido a Gestión Vida API",
        "version": "1.0.0",
        "status": "running"
    }

@app.get("/health")
def health_check():
    return {"status": "healthy"}
EOF

# Crear config.py
cat > app/config.py << 'EOF'
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    DATABASE_URL: str
    CLAUDE_API_KEY: str
    SECRET_KEY: str
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    FRONTEND_URL: str
    REDIS_URL: str
    ENVIRONMENT: str = "development"

    class Config:
        env_file = ".env"

settings = Settings()
EOF

# Crear __init__.py
touch app/__init__.py
touch app/models/__init__.py
touch app/schemas/__init__.py
touch app/routers/__init__.py
touch app/services/__init__.py
touch app/utils/__init__.py

print_success "Archivos base del backend creados"

cd ..

# 4. Setup Frontend
print_info "Configurando frontend..."

cd frontend

# Crear package.json
cat > package.json << 'EOF'
{
  "name": "gestion-vida-frontend",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "test": "vitest"
  },
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "react-router-dom": "^6.20.0",
    "axios": "^1.6.2",
    "zustand": "^4.4.7",
    "@tanstack/react-query": "^5.12.2",
    "react-hook-form": "^7.48.2",
    "zod": "^3.22.4",
    "lucide-react": "^0.294.0",
    "recharts": "^2.10.3",
    "date-fns": "^2.30.0"
  },
  "devDependencies": {
    "@types/react": "^18.2.43",
    "@types/react-dom": "^18.2.17",
    "@vitejs/plugin-react": "^4.2.1",
    "vite": "^5.0.8",
    "tailwindcss": "^3.3.6",
    "postcss": "^8.4.32",
    "autoprefixer": "^10.4.16",
    "vitest": "^1.0.4"
  }
}
EOF

# Instalar dependencias
npm install
print_success "Dependencias de Node instaladas"

# Crear vite.config.js
cat > vite.config.js << 'EOF'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      }
    }
  }
})
EOF

# Tailwind config
cat > tailwind.config.js << 'EOF'
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: '#0f0f0f',
        surface: '#1a1a1a',
        card: '#252525',
        border: '#333333',
        'text-primary': '#e0e0e0',
        'text-secondary': '#a0a0a0',
        accent: '#3b82f6',
      }
    },
  },
  plugins: [],
}
EOF

# Crear .env.local
cat > .env.local << 'EOF'
VITE_API_URL=http://localhost:8000
VITE_APP_NAME=Gestión Vida Arlex
EOF

# Crear index.html
cat > index.html << 'EOF'
<!doctype html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Gestión Vida - Arlex</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
EOF

# Crear src/main.jsx
mkdir -p src
cat > src/main.jsx << 'EOF'
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
EOF

# Crear src/App.jsx
cat > src/App.jsx << 'EOF'
import React from 'react'

function App() {
  return (
    <div className="min-h-screen bg-background text-text-primary">
      <div className="container mx-auto p-8">
        <h1 className="text-4xl font-bold mb-4">
          Gestión Vida - Arlex 🚀
        </h1>
        <p className="text-text-secondary">
          Sistema de gestión personal y profesional con IA
        </p>
        
        <div className="mt-8 p-6 bg-surface rounded-lg border border-border">
          <h2 className="text-2xl font-semibold mb-2">¡Todo listo!</h2>
          <p className="text-text-secondary">
            El sistema está configurado y corriendo.
          </p>
        </div>
      </div>
    </div>
  )
}

export default App
EOF

# Crear src/index.css
cat > src/index.css << 'EOF'
@tailwind base;
@tailwind components;
@tailwind utilities;

* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: 'Inter', system-ui, -apple-system, sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}
EOF

print_success "Archivos base del frontend creados"

cd ..

# 5. Docker Compose para desarrollo
print_info "Configurando Docker para servicios..."

cat > docker/docker-compose.dev.yml << 'EOF'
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

print_success "Docker Compose configurado"

# 6. Iniciar servicios de Docker
print_info "Iniciando servicios de base de datos..."

cd docker
docker-compose -f docker-compose.dev.yml up -d
sleep 3  # Esperar a que PostgreSQL esté listo

print_success "PostgreSQL y Redis iniciados"

cd ..

# 7. Crear .gitignore
cat > .gitignore << 'EOF'
# Python
__pycache__/
*.py[cod]
*$py.class
*.so
.Python
venv/
env/
*.egg-info/
.pytest_cache/

# Node
node_modules/
dist/
build/
*.log

# Environment
.env
.env.local

# IDEs
.vscode/
.idea/
*.swp
*.swo

# OS
.DS_Store
Thumbs.db

# Database
*.db
*.sqlite
EOF

# 8. Crear README
cat > README.md << 'EOF'
# Gestión Vida - Arlex 🚀

Sistema completo de gestión de vida personal y profesional con IA.

## 🚀 Quick Start

### Backend
```bash
cd backend
source venv/bin/activate
uvicorn app.main:app --reload
```

### Frontend
```bash
cd frontend
npm run dev
```

Visita: http://localhost:5173

## 📚 Documentación

- API Docs: http://localhost:8000/docs
- Ver `docs/` para más información

## 🛠️ Tecnologías

- Backend: FastAPI + PostgreSQL + SQLAlchemy
- Frontend: React + Vite + Tailwind CSS + Zustand
- IA: Claude API
- Cache: Redis
EOF

print_success ".gitignore y README creados"

# 9. Mensaje final
echo ""
echo "================================================"
echo -e "${GREEN}✅ ¡Setup completado exitosamente!${NC}"
echo "================================================"
echo ""
echo -e "${YELLOW}Próximos pasos:${NC}"
echo ""
echo "1. Backend:"
echo "   cd backend"
echo "   source venv/bin/activate"
echo "   uvicorn app.main:app --reload"
echo ""
echo "2. Frontend (en otra terminal):"
echo "   cd frontend"
echo "   npm run dev"
echo ""
echo "3. Abrir navegador:"
echo "   http://localhost:5173"
echo ""
echo "4. Docs de la API:"
echo "   http://localhost:8000/docs"
echo ""
echo -e "${YELLOW}Usa Claude Code para desarrollar:${NC}"
echo "   claude"
echo ""
echo "📖 Lee la guía completa en: guia-desarrollo-local.md"
echo ""
print_success "¡Listo para empezar a desarrollar!"
