# 🚀 Despliegue en Contabo VPS - Guía Completa

## 📋 Prerrequisitos

- VPS Contabo activo (Ubuntu 22.04 LTS recomendado)
- Dominio configurado apuntando a tu IP del VPS
- Acceso SSH al servidor
- Usuario con permisos sudo

---

## 🎯 Paso 1: Configuración Inicial del Servidor

### Conectarse al VPS

```bash
ssh root@TU_IP_CONTABO
```

### Actualizar el sistema

```bash
apt update && apt upgrade -y
```

### Crear usuario para la aplicación

```bash
# Crear usuario
adduser gestionvida
usermod -aG sudo gestionvida

# Configurar SSH para el nuevo usuario
su - gestionvida
mkdir -p ~/.ssh
chmod 700 ~/.ssh

# Volver a root
exit
```

### Configurar firewall

```bash
# Instalar UFW
apt install ufw -y

# Configurar reglas básicas
ufw default deny incoming
ufw default allow outgoing
ufw allow 22/tcp    # SSH
ufw allow 80/tcp    # HTTP
ufw allow 443/tcp   # HTTPS

# Activar firewall
ufw enable
ufw status
```

---

## 🛠️ Paso 2: Instalar Dependencias

```bash
# Python y herramientas de desarrollo
apt install -y python3.11 python3.11-venv python3-pip python3-dev build-essential

# Node.js 18 LTS
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
apt install -y nodejs

# PostgreSQL 15
apt install -y postgresql postgresql-contrib

# Redis
apt install -y redis-server

# Nginx
apt install -y nginx

# Git
apt install -y git

# Certbot para SSL
apt install -y certbot python3-certbot-nginx

# Verificar instalaciones
python3.11 --version
node --version
psql --version
redis-cli --version
nginx -v
```

---

## 🗄️ Paso 3: Configurar PostgreSQL

```bash
# Cambiar a usuario postgres
sudo -u postgres psql

# Dentro de psql:
CREATE DATABASE gestion_vida;
CREATE USER gestion_user WITH PASSWORD 'TU_PASSWORD_SEGURO_AQUI';
GRANT ALL PRIVILEGES ON DATABASE gestion_vida TO gestion_user;
ALTER DATABASE gestion_vida OWNER TO gestion_user;

# Salir
\q
```

### Configurar acceso local

```bash
# Editar pg_hba.conf
nano /etc/postgresql/15/main/pg_hba.conf

# Agregar esta línea después de las líneas existentes:
# local   gestion_vida    gestion_user                    md5

# Reiniciar PostgreSQL
systemctl restart postgresql

# Verificar conexión
psql -U gestion_user -d gestion_vida -h localhost
# (ingresa la contraseña)
\q
```

---

## 🔴 Paso 4: Configurar Redis

```bash
# Editar configuración
nano /etc/redis/redis.conf

# Cambiar estas líneas:
# supervised no → supervised systemd
# bind 127.0.0.1 ::1 (dejar como está)

# Reiniciar Redis
systemctl restart redis-server
systemctl enable redis-server

# Verificar
redis-cli ping
# Debe responder: PONG
```

---

## 📦 Paso 5: Clonar y Configurar el Proyecto

### Cambiar a usuario gestionvida

```bash
su - gestionvida
cd ~
```

### Clonar repositorio

```bash
# Opción 1: Si tienes el código en GitHub
git clone https://github.com/TU_USUARIO/gestion-vida-arlex.git
cd gestion-vida-arlex

# Opción 2: Si lo subes manualmente
mkdir gestion-vida-arlex
cd gestion-vida-arlex
# Luego sube los archivos con SCP o SFTP
```

### Configurar Backend

```bash
cd ~/gestion-vida-arlex/backend

# Crear virtual environment
python3.11 -m venv venv
source venv/bin/activate

# Instalar dependencias
pip install --upgrade pip
pip install -r requirements.txt

# Crear archivo .env
cat > .env << 'EOF'
# Database
DATABASE_URL=postgresql://gestion_user:TU_PASSWORD_SEGURO_AQUI@localhost/gestion_vida

# Security - IMPORTANTE: Genera un nuevo SECRET_KEY
SECRET_KEY=GENERA_UNO_NUEVO_AQUI
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=1800

# CORS - Cambia por tu dominio
FRONTEND_URL=https://tu-dominio.com

# Environment
ENVIRONMENT=production

# Redis
REDIS_URL=redis://localhost:6379

# Optional: Claude API
# CLAUDE_API_KEY=tu_api_key_aqui
EOF

# Generar SECRET_KEY seguro
python3 -c "import secrets; print('SECRET_KEY=' + secrets.token_urlsafe(32))"
# Copia el output y pégalo en .env reemplazando SECRET_KEY=GENERA_UNO_NUEVO_AQUI

# Editar .env con tu editor preferido
nano .env
```

### Ejecutar migraciones

```bash
source venv/bin/activate
alembic upgrade head

# Verificar que las tablas se crearon
psql -U gestion_user -d gestion_vida -h localhost -c "\dt"
```

### Probar backend manualmente

```bash
source venv/bin/activate
uvicorn app.main:app --host 0.0.0.0 --port 8001

# En otra terminal, probar:
curl http://localhost:8001/api/health
# Debe responder con {"status":"ok"}

# Detener con Ctrl+C
```

---

## 🎨 Paso 6: Configurar Frontend

```bash
cd ~/gestion-vida-arlex/frontend

# Crear archivo .env
cat > .env << EOF
VITE_API_URL=https://api.tu-dominio.com
EOF

# Si usarás el mismo dominio para frontend y backend:
# VITE_API_URL=https://tu-dominio.com/api

# Instalar dependencias
npm install

# Build para producción
npm run build

# El build estará en la carpeta dist/
ls -la dist/
```

---

## 🔧 Paso 7: Configurar Systemd para Backend

### Volver a usuario root

```bash
exit  # Salir de usuario gestionvida
```

### Crear servicio systemd

```bash
cat > /etc/systemd/system/gestion-vida-backend.service << 'EOF'
[Unit]
Description=Gestion Vida Backend API
After=network.target postgresql.service redis.service
Requires=postgresql.service

[Service]
Type=exec
User=gestionvida
Group=gestionvida
WorkingDirectory=/home/gestionvida/gestion-vida-arlex/backend
Environment="PATH=/home/gestionvida/gestion-vida-arlex/backend/venv/bin"
ExecStart=/home/gestionvida/gestion-vida-arlex/backend/venv/bin/uvicorn app.main:app --host 0.0.0.0 --port 8001 --workers 2
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
EOF

# Recargar systemd
systemctl daemon-reload

# Habilitar e iniciar servicio
systemctl enable gestion-vida-backend
systemctl start gestion-vida-backend

# Verificar estado
systemctl status gestion-vida-backend

# Ver logs
journalctl -u gestion-vida-backend -f
```

---

## 🌐 Paso 8: Configurar Nginx

### Copiar frontend build a nginx

```bash
# Crear directorio para la app
mkdir -p /var/www/gestion-vida

# Copiar archivos del build
cp -r /home/gestionvida/gestion-vida-arlex/frontend/dist/* /var/www/gestion-vida/

# Establecer permisos
chown -R www-data:www-data /var/www/gestion-vida
chmod -R 755 /var/www/gestion-vida
```

### Configurar Nginx

```bash
cat > /etc/nginx/sites-available/gestion-vida << 'EOF'
# Redirigir HTTP a HTTPS
server {
    listen 80;
    listen [::]:80;
    server_name tu-dominio.com www.tu-dominio.com;

    # Redirigir todo a HTTPS
    return 301 https://$server_name$request_uri;
}

# Frontend y API en el mismo dominio
server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name tu-dominio.com www.tu-dominio.com;

    # SSL certificates (se configurarán con certbot)
    # ssl_certificate /etc/letsencrypt/live/tu-dominio.com/fullchain.pem;
    # ssl_certificate_key /etc/letsencrypt/live/tu-dominio.com/privkey.pem;

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;

    # Frontend (React app)
    location / {
        root /var/www/gestion-vida;
        index index.html;
        try_files $uri $uri/ /index.html;
    }

    # Backend API
    location /api {
        proxy_pass http://localhost:8001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;

        # Timeouts
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }

    # Cache static assets
    location ~* \.(jpg|jpeg|png|gif|ico|css|js|svg|woff|woff2)$ {
        root /var/www/gestion-vida;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # Gzip compression
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css text/xml text/javascript application/x-javascript application/xml+rss application/json application/javascript;
}
EOF

# IMPORTANTE: Reemplazar "tu-dominio.com" con tu dominio real
nano /etc/nginx/sites-available/gestion-vida

# Activar configuración
ln -s /etc/nginx/sites-available/gestion-vida /etc/nginx/sites-enabled/

# Eliminar configuración default
rm /etc/nginx/sites-enabled/default

# Verificar configuración
nginx -t

# Si todo está bien, reiniciar nginx
systemctl restart nginx
```

---

## 🔒 Paso 9: Configurar SSL con Let's Encrypt

```bash
# Obtener certificado SSL
certbot --nginx -d tu-dominio.com -d www.tu-dominio.com

# Seguir las instrucciones:
# 1. Ingresa tu email
# 2. Acepta términos de servicio
# 3. Certbot configurará automáticamente Nginx

# Verificar renovación automática
certbot renew --dry-run

# El cron de certbot ya está configurado para renovar automáticamente
```

---

## 🔄 Paso 10: Scripts de Mantenimiento

### Script de backup

```bash
cat > /home/gestionvida/backup.sh << 'EOF'
#!/bin/bash

# Directorio de backups
BACKUP_DIR="/home/gestionvida/backups"
mkdir -p $BACKUP_DIR

# Fecha actual
DATE=$(date +%Y%m%d_%H%M%S)

# Backup de base de datos
pg_dump -U gestion_user -h localhost gestion_vida > $BACKUP_DIR/db_backup_$DATE.sql

# Comprimir
gzip $BACKUP_DIR/db_backup_$DATE.sql

# Mantener solo últimos 7 días
find $BACKUP_DIR -name "db_backup_*.sql.gz" -mtime +7 -delete

echo "Backup completado: db_backup_$DATE.sql.gz"
EOF

chmod +x /home/gestionvida/backup.sh
chown gestionvida:gestionvida /home/gestionvida/backup.sh

# Configurar cron para backup diario a las 2 AM
(crontab -u gestionvida -l 2>/dev/null; echo "0 2 * * * /home/gestionvida/backup.sh") | crontab -u gestionvida -
```

### Script de actualización

```bash
cat > /home/gestionvida/update.sh << 'EOF'
#!/bin/bash

echo "=== Actualizando Gestión Vida ==="

cd /home/gestionvida/gestion-vida-arlex

# Pull últimos cambios
git pull origin main

# Backend
echo "Actualizando backend..."
cd backend
source venv/bin/activate
pip install -r requirements.txt
alembic upgrade head
deactivate

# Frontend
echo "Actualizando frontend..."
cd ../frontend
npm install
npm run build
sudo cp -r dist/* /var/www/gestion-vida/

# Reiniciar servicios
echo "Reiniciando servicios..."
sudo systemctl restart gestion-vida-backend
sudo systemctl reload nginx

echo "=== Actualización completada ==="
EOF

chmod +x /home/gestionvida/update.sh
chown gestionvida:gestionvida /home/gestionvida/update.sh
```

---

## 📊 Paso 11: Monitoreo y Logs

### Ver logs del backend

```bash
# Logs en tiempo real
journalctl -u gestion-vida-backend -f

# Últimas 100 líneas
journalctl -u gestion-vida-backend -n 100

# Logs de hoy
journalctl -u gestion-vida-backend --since today
```

### Ver logs de Nginx

```bash
# Access log
tail -f /var/log/nginx/access.log

# Error log
tail -f /var/log/nginx/error.log
```

### Ver estado de servicios

```bash
# Backend
systemctl status gestion-vida-backend

# PostgreSQL
systemctl status postgresql

# Redis
systemctl status redis-server

# Nginx
systemctl status nginx
```

---

## 🧪 Paso 12: Verificación Final

### Checklist

```bash
# 1. Verificar que el backend responde
curl https://tu-dominio.com/api/health

# 2. Verificar que el frontend carga
curl -I https://tu-dominio.com

# 3. Verificar SSL
curl -I https://tu-dominio.com | grep -i ssl

# 4. Verificar servicios
systemctl is-active gestion-vida-backend
systemctl is-active postgresql
systemctl is-active redis-server
systemctl is-active nginx
```

### Probar la aplicación

1. Abre https://tu-dominio.com en el navegador
2. Regístrate como nuevo usuario
3. Verifica que puedes hacer login
4. Navega por los módulos

---

## 🚨 Troubleshooting

### Backend no inicia

```bash
# Ver logs detallados
journalctl -u gestion-vida-backend -n 50

# Verificar que el puerto 8001 está escuchando
ss -tlnp | grep 8001

# Verificar permisos
ls -la /home/gestionvida/gestion-vida-arlex/backend

# Probar manualmente
su - gestionvida
cd ~/gestion-vida-arlex/backend
source venv/bin/activate
uvicorn app.main:app --host 0.0.0.0 --port 8001
```

### Frontend no carga

```bash
# Verificar archivos
ls -la /var/www/gestion-vida

# Verificar configuración de Nginx
nginx -t

# Ver logs de Nginx
tail -f /var/log/nginx/error.log
```

### Error de base de datos

```bash
# Verificar que PostgreSQL está corriendo
systemctl status postgresql

# Probar conexión
psql -U gestion_user -d gestion_vida -h localhost

# Ver logs de PostgreSQL
tail -f /var/log/postgresql/postgresql-15-main.log
```

### Error de CORS

```bash
# Verificar FRONTEND_URL en backend/.env
cat /home/gestionvida/gestion-vida-arlex/backend/.env | grep FRONTEND_URL

# Debe ser: FRONTEND_URL=https://tu-dominio.com
```

---

## 📈 Optimización (Opcional)

### Aumentar workers de Gunicorn/Uvicorn

```bash
# Editar servicio
nano /etc/systemd/system/gestion-vida-backend.service

# Cambiar:
# --workers 2  →  --workers 4  (para más CPUs)

# Reiniciar
systemctl daemon-reload
systemctl restart gestion-vida-backend
```

### Configurar cache en Nginx

Ya está configurado en el paso 8, pero puedes ajustar los tiempos en:
```nginx
expires 1y;  # Cambiar según necesites
```

---

## 🎉 ¡Listo!

Tu aplicación está ahora en producción en tu VPS de Contabo:

- ✅ HTTPS configurado
- ✅ Backend corriendo como servicio
- ✅ Frontend servido por Nginx
- ✅ Base de datos PostgreSQL
- ✅ Redis configurado
- ✅ Backups automáticos
- ✅ SSL auto-renovable
- ✅ Logs centralizados

**URL**: https://tu-dominio.com

---

## 📝 Comandos Útiles

```bash
# Reiniciar backend
sudo systemctl restart gestion-vida-backend

# Ver logs backend
sudo journalctl -u gestion-vida-backend -f

# Reiniciar nginx
sudo systemctl restart nginx

# Actualizar app
sudo su - gestionvida
cd ~/gestion-vida-arlex
./update.sh

# Backup manual
./backup.sh

# Ver uso de recursos
htop
```

---

## 🔐 Seguridad Adicional (Recomendado)

### Fail2ban para proteger SSH

```bash
apt install fail2ban -y
systemctl enable fail2ban
systemctl start fail2ban
```

### Cambiar puerto SSH (opcional)

```bash
nano /etc/ssh/sshd_config
# Cambiar: Port 22 → Port 2222
systemctl restart sshd

# Actualizar firewall
ufw allow 2222/tcp
ufw delete allow 22/tcp
```

---

¡Tu aplicación está lista para producción en Contabo! 🚀
