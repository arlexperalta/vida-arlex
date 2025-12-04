#!/bin/bash

#############################################
# Script de Instalación Automática
# Gestión Vida - Contabo VPS
# Ubuntu 22.04 LTS
#############################################

set -e  # Exit on error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${GREEN}"
echo "========================================="
echo "  Gestión Vida - Instalación Automática"
echo "========================================="
echo -e "${NC}"

# Check if running as root
if [ "$EUID" -ne 0 ]; then
   echo -e "${RED}Por favor ejecuta como root (sudo)${NC}"
   exit 1
fi

# Solicitar información
echo -e "${YELLOW}Configuración inicial:${NC}"
read -p "Dominio (ej: gestion.example.com): " DOMAIN
read -p "Email para SSL: " EMAIL
read -sp "Password para PostgreSQL: " DB_PASSWORD
echo ""

# Generar SECRET_KEY
SECRET_KEY=$(python3 -c "import secrets; print(secrets.token_urlsafe(32))")

echo -e "${GREEN}✓ Configuración guardada${NC}"
echo ""

# 1. Actualizar sistema
echo -e "${YELLOW}[1/12] Actualizando sistema...${NC}"
apt update && apt upgrade -y
echo -e "${GREEN}✓ Sistema actualizado${NC}"

# 2. Instalar dependencias
echo -e "${YELLOW}[2/12] Instalando dependencias...${NC}"

# Python
apt install -y python3.11 python3.11-venv python3-pip python3-dev build-essential

# Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | bash -
apt install -y nodejs

# PostgreSQL
apt install -y postgresql postgresql-contrib

# Redis
apt install -y redis-server

# Nginx
apt install -y nginx

# Git y herramientas
apt install -y git curl wget htop

# Certbot
apt install -y certbot python3-certbot-nginx

echo -e "${GREEN}✓ Dependencias instaladas${NC}"

# 3. Configurar firewall
echo -e "${YELLOW}[3/12] Configurando firewall...${NC}"
ufw --force enable
ufw allow 22/tcp
ufw allow 80/tcp
ufw allow 443/tcp
echo -e "${GREEN}✓ Firewall configurado${NC}"

# 4. Crear usuario
echo -e "${YELLOW}[4/12] Creando usuario gestionvida...${NC}"
if ! id -u gestionvida > /dev/null 2>&1; then
    useradd -m -s /bin/bash gestionvida
    usermod -aG sudo gestionvida
    echo -e "${GREEN}✓ Usuario creado${NC}"
else
    echo -e "${YELLOW}✓ Usuario ya existe${NC}"
fi

# 5. Configurar PostgreSQL
echo -e "${YELLOW}[5/12] Configurando PostgreSQL...${NC}"
sudo -u postgres psql << EOF
SELECT 'CREATE DATABASE gestion_vida' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'gestion_vida')\gexec
SELECT 'CREATE USER gestion_user WITH PASSWORD ''$DB_PASSWORD''' WHERE NOT EXISTS (SELECT FROM pg_user WHERE usename = 'gestion_user')\gexec
GRANT ALL PRIVILEGES ON DATABASE gestion_vida TO gestion_user;
ALTER DATABASE gestion_vida OWNER TO gestion_user;
EOF
echo -e "${GREEN}✓ PostgreSQL configurado${NC}"

# 6. Configurar Redis
echo -e "${YELLOW}[6/12] Configurando Redis...${NC}"
sed -i 's/^supervised no/supervised systemd/' /etc/redis/redis.conf
systemctl restart redis-server
systemctl enable redis-server
echo -e "${GREEN}✓ Redis configurado${NC}"

# 7. Clonar repositorio (si no existe)
echo -e "${YELLOW}[7/12] Descargando código...${NC}"
APP_DIR="/home/gestionvida/gestion-vida-arlex"

if [ ! -d "$APP_DIR" ]; then
    echo -e "${RED}NOTA: Necesitas subir el código manualmente${NC}"
    echo "Ejecuta en tu máquina local:"
    echo "  scp -r gestion-vida-arlex gestionvida@$DOMAIN:~/"
    read -p "Presiona Enter cuando hayas subido el código..."
fi

# 8. Configurar backend
echo -e "${YELLOW}[8/12] Configurando backend...${NC}"

# Cambiar al directorio del backend
cd $APP_DIR/backend

# Crear virtualenv como usuario gestionvida
sudo -u gestionvida python3.11 -m venv venv

# Instalar dependencias
sudo -u gestionvida bash -c "source venv/bin/activate && pip install --upgrade pip && pip install -r requirements.txt"

# Crear .env
cat > .env << EOF
DATABASE_URL=postgresql://gestion_user:${DB_PASSWORD}@localhost/gestion_vida
SECRET_KEY=${SECRET_KEY}
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=1800
FRONTEND_URL=https://${DOMAIN}
ENVIRONMENT=production
REDIS_URL=redis://localhost:6379
EOF

chown gestionvida:gestionvida .env

# Ejecutar migraciones
sudo -u gestionvida bash -c "source venv/bin/activate && alembic upgrade head"

echo -e "${GREEN}✓ Backend configurado${NC}"

# 9. Configurar frontend
echo -e "${YELLOW}[9/12] Configurando frontend...${NC}"
cd $APP_DIR/frontend

# Crear .env
echo "VITE_API_URL=https://${DOMAIN}/api" > .env
chown gestionvida:gestionvida .env

# Instalar y buildear
sudo -u gestionvida npm install
sudo -u gestionvida npm run build

# Copiar a directorio de nginx
mkdir -p /var/www/gestion-vida
cp -r dist/* /var/www/gestion-vida/
chown -R www-data:www-data /var/www/gestion-vida
chmod -R 755 /var/www/gestion-vida

echo -e "${GREEN}✓ Frontend configurado${NC}"

# 10. Configurar servicio systemd
echo -e "${YELLOW}[10/12] Configurando servicio backend...${NC}"
cat > /etc/systemd/system/gestion-vida-backend.service << EOF
[Unit]
Description=Gestion Vida Backend API
After=network.target postgresql.service redis.service
Requires=postgresql.service

[Service]
Type=exec
User=gestionvida
Group=gestionvida
WorkingDirectory=${APP_DIR}/backend
Environment="PATH=${APP_DIR}/backend/venv/bin"
ExecStart=${APP_DIR}/backend/venv/bin/uvicorn app.main:app --host 0.0.0.0 --port 8001 --workers 2
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable gestion-vida-backend
systemctl start gestion-vida-backend

echo -e "${GREEN}✓ Servicio backend configurado${NC}"

# 11. Configurar Nginx
echo -e "${YELLOW}[11/12] Configurando Nginx...${NC}"
cat > /etc/nginx/sites-available/gestion-vida << EOF
server {
    listen 80;
    listen [::]:80;
    server_name ${DOMAIN} www.${DOMAIN};

    location / {
        root /var/www/gestion-vida;
        index index.html;
        try_files \$uri \$uri/ /index.html;
    }

    location /api {
        proxy_pass http://localhost:8001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_cache_bypass \$http_upgrade;
    }

    location ~* \.(jpg|jpeg|png|gif|ico|css|js|svg|woff|woff2)$ {
        root /var/www/gestion-vida;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css text/xml text/javascript application/x-javascript application/xml+rss application/json application/javascript;
}
EOF

ln -sf /etc/nginx/sites-available/gestion-vida /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default

nginx -t
systemctl restart nginx

echo -e "${GREEN}✓ Nginx configurado${NC}"

# 12. Configurar SSL
echo -e "${YELLOW}[12/12] Configurando SSL (puede tomar un momento)...${NC}"
certbot --nginx -d $DOMAIN -d www.$DOMAIN --non-interactive --agree-tos --email $EMAIL --redirect

echo -e "${GREEN}✓ SSL configurado${NC}"

# Crear scripts de mantenimiento
echo -e "${YELLOW}Creando scripts de mantenimiento...${NC}"

# Script de backup
cat > /home/gestionvida/backup.sh << 'EOFSCRIPT'
#!/bin/bash
BACKUP_DIR="/home/gestionvida/backups"
mkdir -p $BACKUP_DIR
DATE=$(date +%Y%m%d_%H%M%S)
pg_dump -U gestion_user -h localhost gestion_vida > $BACKUP_DIR/db_backup_$DATE.sql
gzip $BACKUP_DIR/db_backup_$DATE.sql
find $BACKUP_DIR -name "db_backup_*.sql.gz" -mtime +7 -delete
echo "Backup completado: db_backup_$DATE.sql.gz"
EOFSCRIPT

chmod +x /home/gestionvida/backup.sh
chown gestionvida:gestionvida /home/gestionvida/backup.sh

# Configurar cron para backups
(crontab -u gestionvida -l 2>/dev/null; echo "0 2 * * * /home/gestionvida/backup.sh") | crontab -u gestionvida -

echo -e "${GREEN}✓ Scripts de mantenimiento creados${NC}"

# Verificación final
echo ""
echo -e "${GREEN}========================================="
echo "  ✓ Instalación Completada"
echo "=========================================${NC}"
echo ""
echo "Tu aplicación está disponible en:"
echo -e "${GREEN}https://${DOMAIN}${NC}"
echo ""
echo "Información importante:"
echo "  • Usuario app: gestionvida"
echo "  • Directorio: $APP_DIR"
echo "  • Logs backend: journalctl -u gestion-vida-backend -f"
echo "  • Logs nginx: /var/log/nginx/"
echo "  • Backups: /home/gestionvida/backups/"
echo ""
echo "Comandos útiles:"
echo "  • Reiniciar backend: systemctl restart gestion-vida-backend"
echo "  • Ver logs: journalctl -u gestion-vida-backend -f"
echo "  • Backup manual: /home/gestionvida/backup.sh"
echo ""
echo -e "${YELLOW}Credenciales guardadas en:${NC}"
echo "  /root/gestion-vida-credentials.txt"

# Guardar credenciales
cat > /root/gestion-vida-credentials.txt << EOF
Gestión Vida - Credenciales de Instalación
===========================================

Dominio: https://${DOMAIN}
Email SSL: ${EMAIL}

PostgreSQL:
  Database: gestion_vida
  User: gestion_user
  Password: ${DB_PASSWORD}

Backend SECRET_KEY: ${SECRET_KEY}

Usuario Sistema: gestionvida
Directorio App: ${APP_DIR}

Generado: $(date)
EOF

chmod 600 /root/gestion-vida-credentials.txt

echo -e "${GREEN}¡Instalación exitosa!${NC} 🎉"
