# Comandos Manuales de Instalación

Conéctate al servidor por SSH y ejecuta estos comandos uno por uno:

```bash
ssh root@157.173.206.22
# Password: JdcRK4hoO095G6.
```

## Paso 1: Crear usuario y extraer código

```bash
# Crear usuario gestionvida
useradd -m -s /bin/bash gestionvida

# Extraer código
rm -rf /home/gestionvida/gestion-vida-arlex
mkdir -p /home/gestionvida/gestion-vida-arlex
tar -xzf /root/gestion-vida.tar.gz -C /home/gestionvida/gestion-vida-arlex/
chown -R gestionvida:gestionvida /home/gestionvida
```

## Paso 2: Configurar Backend

```bash
cd /home/gestionvida/gestion-vida-arlex/backend

# Crear virtualenv
python3.11 -m venv venv

# Instalar dependencias
./venv/bin/pip install --upgrade pip
./venv/bin/pip install -r requirements.txt
```

## Paso 3: Variables de entorno

```bash
cat > /home/gestionvida/gestion-vida-arlex/backend/.env << 'EOF'
DATABASE_URL=postgresql://gestion_user:Gv2025SecureDB!@localhost/gestion_vida
SECRET_KEY=un_secret_key_muy_seguro_cambiar_luego
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=1800
FRONTEND_URL=https://vida.arlexperalta.com
ENVIRONMENT=production
REDIS_URL=redis://localhost:6379
EOF

chown gestionvida:gestionvida .env
```

## Paso 4: Ejecutar migraciones

```bash
cd /home/gestionvida/gestion-vida-arlex/backend
./venv/bin/alembic upgrade head
```

## Paso 5: Configurar Frontend

```bash
cd /home/gestionvida/gestion-vida-arlex/frontend

# Variables de entorno
echo 'VITE_API_URL=https://vida.arlexperalta.com/api' > .env

# Instalar dependencias (toma 3-5 minutos)
npm install

# Construir (toma 1-2 minutos)
npm run build

# Copiar a directorio de Nginx
mkdir -p /var/www/gestion-vida
cp -r dist/* /var/www/gestion-vida/
chown -R www-data:www-data /var/www/gestion-vida
chmod -R 755 /var/www/gestion-vida
```

## Paso 6: Arreglar permisos

```bash
chown -R gestionvida:gestionvida /home/gestionvida/gestion-vida-arlex
```

## Paso 7: Reiniciar servicios

```bash
# Verificar configuración de Nginx
nginx -t

# Si dice "test is successful", reiniciar:
systemctl restart nginx

# Reiniciar backend
systemctl daemon-reload
systemctl restart gestion-vida-backend

# Esperar 5 segundos
sleep 5
```

## Paso 8: Verificar servicios

```bash
# Ver estado de todos los servicios
systemctl status gestion-vida-backend --no-pager
systemctl status nginx --no-pager
systemctl status postgresql --no-pager
systemctl status redis-server --no-pager

# Probar API
curl http://localhost:8001/api/health

# Ver logs del backend si hay problemas
journalctl -u gestion-vida-backend -n 50 --no-pager
```

## Paso 9: Probar en navegador

Abre en tu navegador:
```
https://vida.arlexperalta.com
```

Si ves la página de login, ¡funcionó!

---

## Troubleshooting

### Si el backend no inicia:

```bash
# Ver logs
journalctl -u gestion-vida-backend -n 100 --no-pager

# Probar manualmente
cd /home/gestionvida/gestion-vida-arlex/backend
./venv/bin/uvicorn app.main:app --host 0.0.0.0 --port 8001
# Ctrl+C para detener
```

### Si Nginx falla:

```bash
# Ver error
nginx -t

# Ver logs
tail -n 50 /var/log/nginx/error.log

# Verificar que el puerto 80 no esté ocupado
netstat -tlnp | grep :80
```

### Si la base de datos da error:

```bash
# Conectar a PostgreSQL
psql -U gestion_user -d gestion_vida -h localhost
# Password: Gv2025SecureDB!

# Dentro de psql:
\dt  # Ver tablas
\q   # Salir
```

---

## Comandos útiles para después

```bash
# Ver logs en tiempo real
journalctl -u gestion-vida-backend -f

# Reiniciar backend
systemctl restart gestion-vida-backend

# Reiniciar nginx
systemctl reload nginx

# Backup de base de datos
pg_dump -U gestion_user -h localhost gestion_vida > backup.sql
```
