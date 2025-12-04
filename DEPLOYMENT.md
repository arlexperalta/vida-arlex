# 🚀 Guía de Despliegue a Producción

## ✅ PWA Configurada

Tu app ahora es una **Progressive Web App** que se puede instalar como aplicación nativa en móviles y computadoras.

---

## 📱 Cómo Instalar la PWA

### En Móvil (Android/iOS):
1. Abre la app en el navegador (Chrome/Safari)
2. Verás un banner o ícono de "Instalar" en la barra de navegación
3. Toca "Agregar a pantalla de inicio" o "Instalar"
4. La app se instalará como una aplicación nativa
5. Accede desde tu pantalla de inicio

### En Computadora (Chrome/Edge):
1. Abre la app en el navegador
2. Verás un ícono de instalación (+) en la barra de dirección
3. Haz clic en "Instalar"
4. La app se abrirá en una ventana independiente

---

## 🏗️ Opciones de Despliegue

### Opción 1: Vercel (Frontend) + Railway/Render (Backend)

#### **Frontend en Vercel** (GRATIS)

1. **Preparar el build:**
   ```bash
   cd frontend
   npm run build
   ```

2. **Subir a GitHub:**
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin <tu-repo-url>
   git push -u origin main
   ```

3. **Desplegar en Vercel:**
   - Ve a https://vercel.com
   - Conecta tu repositorio de GitHub
   - Configura:
     - **Framework Preset**: Vite
     - **Root Directory**: `frontend`
     - **Build Command**: `npm run build`
     - **Output Directory**: `dist`
     - **Environment Variables**:
       ```
       VITE_API_URL=https://tu-backend.railway.app
       ```

#### **Backend en Railway** (GRATIS hasta $5/mes)

1. **Crear cuenta en Railway**: https://railway.app

2. **Crear proyecto nuevo**:
   - Selecciona "Deploy from GitHub repo"
   - Conecta tu repositorio
   - Selecciona el directorio `backend`

3. **Configurar variables de entorno**:
   ```
   DATABASE_URL=postgresql://...
   SECRET_KEY=<genera-uno-nuevo>
   FRONTEND_URL=https://tu-app.vercel.app
   ENVIRONMENT=production
   REDIS_URL=<opcional>
   CLAUDE_API_KEY=<opcional>
   ```

4. **Generar SECRET_KEY**:
   ```bash
   python -c "import secrets; print(secrets.token_urlsafe(32))"
   ```

5. **Configurar PostgreSQL**:
   - Railway ofrece PostgreSQL gratis
   - Agregar servicio PostgreSQL al proyecto
   - Copiar DATABASE_URL a las variables de entorno

6. **Deploy**:
   - Railway detectará automáticamente que es Python
   - Creará el `Procfile` o usará el comando de inicio
   - Comando de inicio: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`

---

### Opción 2: Docker (Para VPS o Servidor Propio)

#### Crear Dockerfiles

**frontend/Dockerfile:**
```dockerfile
FROM node:18-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

**backend/Dockerfile:**
```dockerfile
FROM python:3.11-slim
WORKDIR /app

# Instalar dependencias del sistema
RUN apt-get update && apt-get install -y \
    gcc \
    postgresql-client \
    && rm -rf /var/lib/apt/lists/*

# Copiar requirements
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copiar código
COPY . .

# Ejecutar migraciones y servidor
CMD alembic upgrade head && \
    uvicorn app.main:app --host 0.0.0.0 --port 8000
```

**docker-compose.yml:**
```yaml
version: '3.8'

services:
  postgres:
    image: postgres:15-alpine
    environment:
      POSTGRES_DB: gestion_vida
      POSTGRES_USER: gestion_user
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"

  backend:
    build: ./backend
    environment:
      DATABASE_URL: postgresql://gestion_user:${POSTGRES_PASSWORD}@postgres:5432/gestion_vida
      SECRET_KEY: ${SECRET_KEY}
      REDIS_URL: redis://redis:6379
      FRONTEND_URL: ${FRONTEND_URL}
      ENVIRONMENT: production
    depends_on:
      - postgres
      - redis
    ports:
      - "8000:8000"

  frontend:
    build: ./frontend
    environment:
      VITE_API_URL: ${BACKEND_URL}
    ports:
      - "80:80"
    depends_on:
      - backend

volumes:
  postgres_data:
```

**Desplegar con Docker:**
```bash
# Crear archivo .env
cat > .env << EOF
POSTGRES_PASSWORD=tu_password_seguro
SECRET_KEY=$(python -c "import secrets; print(secrets.token_urlsafe(32))")
FRONTEND_URL=https://tu-dominio.com
BACKEND_URL=https://api.tu-dominio.com
EOF

# Construir y ejecutar
docker-compose up -d

# Ver logs
docker-compose logs -f
```

---

### Opción 3: Servidor VPS (DigitalOcean, AWS, etc.)

#### 1. Configurar servidor Ubuntu

```bash
# Actualizar sistema
sudo apt update && sudo apt upgrade -y

# Instalar dependencias
sudo apt install -y python3-pip python3-venv nginx postgresql redis-server nodejs npm

# Instalar certbot para HTTPS
sudo apt install -y certbot python3-certbot-nginx
```

#### 2. Configurar PostgreSQL

```bash
sudo -u postgres psql
CREATE DATABASE gestion_vida;
CREATE USER gestion_user WITH PASSWORD 'tu_password';
GRANT ALL PRIVILEGES ON DATABASE gestion_vida TO gestion_user;
\q
```

#### 3. Clonar y configurar backend

```bash
cd /var/www
git clone <tu-repo> gestion-vida
cd gestion-vida/backend

# Crear virtualenv
python3 -m venv venv
source venv/bin/activate

# Instalar dependencias
pip install -r requirements.txt

# Configurar .env
cat > .env << EOF
DATABASE_URL=postgresql://gestion_user:tu_password@localhost/gestion_vida
SECRET_KEY=$(python -c "import secrets; print(secrets.token_urlsafe(32))")
FRONTEND_URL=https://tu-dominio.com
ENVIRONMENT=production
REDIS_URL=redis://localhost:6379
EOF

# Ejecutar migraciones
alembic upgrade head
```

#### 4. Configurar systemd para backend

```bash
sudo nano /etc/systemd/system/gestion-vida-backend.service
```

```ini
[Unit]
Description=Gestion Vida Backend
After=network.target

[Service]
User=www-data
Group=www-data
WorkingDirectory=/var/www/gestion-vida/backend
Environment="PATH=/var/www/gestion-vida/backend/venv/bin"
ExecStart=/var/www/gestion-vida/backend/venv/bin/uvicorn app.main:app --host 0.0.0.0 --port 8001

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl enable gestion-vida-backend
sudo systemctl start gestion-vida-backend
```

#### 5. Configurar frontend

```bash
cd /var/www/gestion-vida/frontend

# Crear .env
echo "VITE_API_URL=https://api.tu-dominio.com" > .env

# Buildear
npm install
npm run build

# Mover build a nginx
sudo cp -r dist/* /var/www/html/
```

#### 6. Configurar Nginx

```bash
sudo nano /etc/nginx/sites-available/gestion-vida
```

```nginx
# Frontend
server {
    listen 80;
    server_name tu-dominio.com;

    root /var/www/html;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api {
        proxy_pass http://localhost:8001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}

# Backend
server {
    listen 80;
    server_name api.tu-dominio.com;

    location / {
        proxy_pass http://localhost:8001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/gestion-vida /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

#### 7. Configurar HTTPS

```bash
sudo certbot --nginx -d tu-dominio.com -d api.tu-dominio.com
```

---

## 📋 Checklist Pre-Despliegue

- [ ] Generar nuevo SECRET_KEY para producción
- [ ] Configurar variables de entorno
- [ ] Verificar que DATABASE_URL apunta a PostgreSQL de producción
- [ ] Actualizar FRONTEND_URL y CORS allowed origins
- [ ] Ejecutar migraciones: `alembic upgrade head`
- [ ] Verificar que los íconos PWA están en `/public`
- [ ] Configurar HTTPS (SSL/TLS)
- [ ] Configurar dominio personalizado
- [ ] Habilitar backups automáticos de la base de datos

---

## 🔧 Post-Despliegue

### Monitoreo
- Configurar logs: Sentry, LogRocket, etc.
- Monitoreo de uptime: UptimeRobot
- Analytics: Google Analytics o Plausible

### Backups
```bash
# Backup PostgreSQL diario
pg_dump -U gestion_user gestion_vida > backup_$(date +%Y%m%d).sql

# Configurar cron
crontab -e
0 2 * * * pg_dump -U gestion_user gestion_vida > /backups/backup_$(date +\%Y\%m\%d).sql
```

### Actualizaciones
```bash
# Actualizar código
git pull origin main

# Backend
cd backend
source venv/bin/activate
pip install -r requirements.txt
alembic upgrade head
sudo systemctl restart gestion-vida-backend

# Frontend
cd ../frontend
npm install
npm run build
sudo cp -r dist/* /var/www/html/
```

---

## 🌐 Servicios Recomendados

| Servicio | Uso | Costo | URL |
|----------|-----|-------|-----|
| **Vercel** | Frontend hosting | Gratis | vercel.com |
| **Railway** | Backend + DB | $5/mes | railway.app |
| **Render** | Backend + DB | Gratis tier | render.com |
| **Fly.io** | Backend | Gratis tier | fly.io |
| **Supabase** | PostgreSQL | Gratis tier | supabase.com |
| **PlanetScale** | MySQL | Gratis tier | planetscale.com |

---

## 📱 Instalar PWA después del despliegue

1. Abre tu app en producción: `https://tu-dominio.com`
2. El navegador mostrará una opción para instalar
3. La app funcionará offline con service workers
4. Se actualizará automáticamente cuando haya cambios

---

## ✅ Tu App Ya Está Lista

- ✅ PWA configurada
- ✅ Íconos generados
- ✅ Service worker configurado
- ✅ Cache strategy configurada
- ✅ Manifest.json listo

**¡Solo falta desplegar!**
