#!/bin/bash

#############################################
# Script de Instalación Automática
# Gestión Vida - vida.arlexperalta.com
# Contabo VPS - 157.173.206.22
#############################################

set -e  # Exit on error

# Configuración pre-definida
DOMAIN="vida.arlexperalta.com"
EMAIL="arlexperalta@gmail.com"
DB_PASSWORD="Gv2025SecureDB!"

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${GREEN}"
cat << "EOF"
╔═══════════════════════════════════════════╗
║     Gestión Vida - Auto Installer        ║
║     vida.arlexperalta.com                ║
╚═══════════════════════════════════════════╝
EOF
echo -e "${NC}"

# Check if running as root
if [ "$EUID" -ne 0 ]; then
   echo -e "${RED}❌ Por favor ejecuta como root${NC}"
   exit 1
fi

echo -e "${BLUE}[INFO]${NC} Instalación iniciada en: $(date)"
echo ""

# Generar SECRET_KEY
SECRET_KEY=$(python3 -c "import secrets; print(secrets.token_urlsafe(32))" 2>/dev/null || openssl rand -base64 32)

# 1. Actualizar sistema
echo -e "${YELLOW}[1/13]${NC} Actualizando sistema..."
export DEBIAN_FRONTEND=noninteractive
apt update -qq > /dev/null 2>&1
apt upgrade -y -qq > /dev/null 2>&1
echo -e "${GREEN}✓${NC} Sistema actualizado"

# 2. Instalar dependencias básicas
echo -e "${YELLOW}[2/13]${NC} Instalando herramientas básicas..."
apt install -y -qq curl wget git htop ufw > /dev/null 2>&1
echo -e "${GREEN}✓${NC} Herramientas instaladas"

# 3. Instalar Python 3.11
echo -e "${YELLOW}[3/13]${NC} Instalando Python 3.11..."
apt install -y -qq software-properties-common > /dev/null 2>&1
add-apt-repository -y ppa:deadsnakes/ppa > /dev/null 2>&1
apt update -qq > /dev/null 2>&1
apt install -y -qq python3.11 python3.11-venv python3.11-dev python3-pip build-essential > /dev/null 2>&1
echo -e "${GREEN}✓${NC} Python 3.11 instalado"

# 4. Instalar Node.js 18
echo -e "${YELLOW}[4/13]${NC} Instalando Node.js 18..."
curl -fsSL https://deb.nodesource.com/setup_18.x | bash - > /dev/null 2>&1
apt install -y -qq nodejs > /dev/null 2>&1
echo -e "${GREEN}✓${NC} Node.js $(node --version) instalado"

# 5. Instalar PostgreSQL
echo -e "${YELLOW}[5/13]${NC} Instalando PostgreSQL..."
apt install -y -qq postgresql postgresql-contrib > /dev/null 2>&1
systemctl start postgresql
systemctl enable postgresql > /dev/null 2>&1
echo -e "${GREEN}✓${NC} PostgreSQL instalado"

# 6. Instalar Redis
echo -e "${YELLOW}[6/13]${NC} Instalando Redis..."
apt install -y -qq redis-server > /dev/null 2>&1
sed -i 's/^supervised no/supervised systemd/' /etc/redis/redis.conf
systemctl restart redis-server
systemctl enable redis-server > /dev/null 2>&1
echo -e "${GREEN}✓${NC} Redis instalado"

# 7. Instalar Nginx
echo -e "${YELLOW}[7/13]${NC} Instalando Nginx..."
apt install -y -qq nginx > /dev/null 2>&1
systemctl start nginx
systemctl enable nginx > /dev/null 2>&1
echo -e "${GREEN}✓${NC} Nginx instalado"

# 8. Instalar Certbot
echo -e "${YELLOW}[8/13]${NC} Instalando Certbot..."
apt install -y -qq certbot python3-certbot-nginx > /dev/null 2>&1
echo -e "${GREEN}✓${NC} Certbot instalado"

# 9. Configurar firewall
echo -e "${YELLOW}[9/13]${NC} Configurando firewall..."
ufw --force enable > /dev/null 2>&1
ufw allow 22/tcp > /dev/null 2>&1
ufw allow 80/tcp > /dev/null 2>&1
ufw allow 443/tcp > /dev/null 2>&1
echo -e "${GREEN}✓${NC} Firewall configurado"

# 10. Crear usuario
echo -e "${YELLOW}[10/13]${NC} Configurando usuario gestionvida..."
if ! id -u gestionvida > /dev/null 2>&1; then
    useradd -m -s /bin/bash gestionvida
    echo -e "${GREEN}✓${NC} Usuario gestionvida creado"
else
    echo -e "${BLUE}ℹ${NC} Usuario gestionvida ya existe"
fi

# 11. Configurar PostgreSQL
echo -e "${YELLOW}[11/13]${NC} Configurando PostgreSQL..."
sudo -u postgres psql << EOF > /dev/null 2>&1
DO \$\$
BEGIN
    IF NOT EXISTS (SELECT FROM pg_database WHERE datname = 'gestion_vida') THEN
        CREATE DATABASE gestion_vida;
    END IF;
    IF NOT EXISTS (SELECT FROM pg_user WHERE usename = 'gestion_user') THEN
        CREATE USER gestion_user WITH PASSWORD '$DB_PASSWORD';
    END IF;
    GRANT ALL PRIVILEGES ON DATABASE gestion_vida TO gestion_user;
    ALTER DATABASE gestion_vida OWNER TO gestion_user;
END
\$\$;
EOF
echo -e "${GREEN}✓${NC} Base de datos configurada"

# 12. Configurar aplicación
echo -e "${YELLOW}[12/13]${NC} Configurando aplicación..."
APP_DIR="/home/gestionvida/gestion-vida-arlex"

# Verificar que existe el directorio
if [ ! -d "$APP_DIR" ]; then
    echo -e "${RED}❌ ERROR: Directorio $APP_DIR no encontrado${NC}"
    echo -e "${YELLOW}Por favor sube primero el código al servidor${NC}"
    exit 1
fi

# Backend
cd $APP_DIR/backend
sudo -u gestionvida python3.11 -m venv venv
sudo -u gestionvida bash -c "source venv/bin/activate && pip install --upgrade pip -q && pip install -r requirements.txt -q"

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
echo -e "${BLUE}  → Ejecutando migraciones...${NC}"
sudo -u gestionvida bash -c "source venv/bin/activate && alembic upgrade head" 2>&1 | grep -v "INFO"

# Frontend
cd $APP_DIR/frontend
echo "VITE_API_URL=https://${DOMAIN}/api" > .env
chown gestionvida:gestionvida .env

echo -e "${BLUE}  → Instalando dependencias frontend...${NC}"
sudo -u gestionvida npm install -q 2>&1 | grep -v "npm WARN"

echo -e "${BLUE}  → Building frontend...${NC}"
sudo -u gestionvida npm run build -q

# Copiar frontend build
mkdir -p /var/www/gestion-vida
cp -r dist/* /var/www/gestion-vida/
chown -R www-data:www-data /var/www/gestion-vida
chmod -R 755 /var/www/gestion-vida

echo -e "${GREEN}✓${NC} Aplicación configurada"

# 13. Configurar servicios
echo -e "${YELLOW}[13/13]${NC} Configurando servicios..."

# Servicio systemd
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
StandardOutput=journal
StandardError=journal

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable gestion-vida-backend > /dev/null 2>&1
systemctl start gestion-vida-backend

# Nginx
cat > /etc/nginx/sites-available/gestion-vida << EOF
server {
    listen 80;
    listen [::]:80;
    server_name ${DOMAIN};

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
nginx -t > /dev/null 2>&1
systemctl restart nginx

echo -e "${GREEN}✓${NC} Servicios configurados"

# SSL
echo ""
echo -e "${BLUE}[SSL]${NC} Configurando certificado SSL..."
certbot --nginx -d $DOMAIN --non-interactive --agree-tos --email $EMAIL --redirect > /dev/null 2>&1

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓${NC} SSL configurado correctamente"
else
    echo -e "${YELLOW}⚠${NC} SSL pendiente - configurar manualmente después"
fi

# Scripts de mantenimiento
cat > /home/gestionvida/backup.sh << 'EOFSCRIPT'
#!/bin/bash
BACKUP_DIR="/home/gestionvida/backups"
mkdir -p $BACKUP_DIR
DATE=$(date +%Y%m%d_%H%M%S)
PGPASSWORD="Gv2025SecureDB!" pg_dump -U gestion_user -h localhost gestion_vida > $BACKUP_DIR/db_backup_$DATE.sql
gzip $BACKUP_DIR/db_backup_$DATE.sql
find $BACKUP_DIR -name "db_backup_*.sql.gz" -mtime +7 -delete
echo "Backup completado: db_backup_$DATE.sql.gz"
EOFSCRIPT

chmod +x /home/gestionvida/backup.sh
chown gestionvida:gestionvida /home/gestionvida/backup.sh

# Cron para backups
(crontab -u gestionvida -l 2>/dev/null; echo "0 2 * * * /home/gestionvida/backup.sh") | crontab -u gestionvida -

# Guardar credenciales
cat > /root/gestion-vida-credentials.txt << EOF
═══════════════════════════════════════════
  Gestión Vida - Credenciales
═══════════════════════════════════════════

🌐 URL: https://${DOMAIN}
📧 Email SSL: ${EMAIL}

🗄️  PostgreSQL:
   Database: gestion_vida
   User: gestion_user
   Password: ${DB_PASSWORD}

🔐 Backend SECRET_KEY:
   ${SECRET_KEY}

👤 Usuario Sistema: gestionvida
📁 Directorio: ${APP_DIR}

📅 Generado: $(date)
═══════════════════════════════════════════
EOF

chmod 600 /root/gestion-vida-credentials.txt

# Resumen final
clear
echo -e "${GREEN}"
cat << "EOF"
╔═══════════════════════════════════════════╗
║   ✓ Instalación Completada Exitosamente  ║
╚═══════════════════════════════════════════╝
EOF
echo -e "${NC}"

echo -e "${GREEN}🎉 Tu aplicación está lista!${NC}"
echo ""
echo -e "${BLUE}📍 URL:${NC} https://${DOMAIN}"
echo -e "${BLUE}🔐 Credenciales:${NC} /root/gestion-vida-credentials.txt"
echo ""
echo -e "${YELLOW}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${GREEN}Servicios Activos:${NC}"
systemctl is-active --quiet gestion-vida-backend && echo -e "  ✓ Backend: ${GREEN}Activo${NC}" || echo -e "  ✗ Backend: ${RED}Inactivo${NC}"
systemctl is-active --quiet postgresql && echo -e "  ✓ PostgreSQL: ${GREEN}Activo${NC}" || echo -e "  ✗ PostgreSQL: ${RED}Inactivo${NC}"
systemctl is-active --quiet redis-server && echo -e "  ✓ Redis: ${GREEN}Activo${NC}" || echo -e "  ✗ Redis: ${RED}Inactivo${NC}"
systemctl is-active --quiet nginx && echo -e "  ✓ Nginx: ${GREEN}Activo${NC}" || echo -e "  ✗ Nginx: ${RED}Inactivo${NC}"

echo ""
echo -e "${YELLOW}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${GREEN}Comandos Útiles:${NC}"
echo "  • Ver logs: journalctl -u gestion-vida-backend -f"
echo "  • Reiniciar: systemctl restart gestion-vida-backend"
echo "  • Backup: /home/gestionvida/backup.sh"
echo ""
echo -e "${GREEN}✨ ¡Disfruta tu nueva app!${NC}"
