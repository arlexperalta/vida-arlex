# 🚀 Despliegue Rápido en Contabo VPS

## Opción 1: Instalación Automatizada (Recomendado)

### Paso 1: Subir código al servidor

Desde tu computadora local:

```bash
# Comprimir el proyecto
tar -czf gestion-vida.tar.gz gestion-vida-arlex/

# Subir al servidor
scp gestion-vida.tar.gz root@TU_IP_CONTABO:/root/

# O usa FileZilla/WinSCP si prefieres interfaz gráfica
```

### Paso 2: Conectar al VPS

```bash
ssh root@TU_IP_CONTABO
```

### Paso 3: Extraer y ejecutar instalador

```bash
# Extraer
cd /root
tar -xzf gestion-vida.tar.gz
cd gestion-vida-arlex

# Dar permisos al script
chmod +x deploy-contabo.sh

# Ejecutar instalador
sudo ./deploy-contabo.sh
```

El script te pedirá:
- ✅ Tu dominio (ej: gestion.midominio.com)
- ✅ Email para SSL
- ✅ Password para PostgreSQL

**¡Y listo!** El script configura todo automáticamente:
- Sistema actualizado
- PostgreSQL + Redis + Nginx
- SSL con Let's Encrypt
- Servicio systemd para backend
- Backups automáticos
- Firewall configurado

---

## Opción 2: Instalación Manual

Ver guía completa en: **[DEPLOYMENT_CONTABO.md](DEPLOYMENT_CONTABO.md)**

---

## Después de la instalación

### Verificar que todo funciona

```bash
# 1. Estado del backend
systemctl status gestion-vida-backend

# 2. Logs del backend
journalctl -u gestion-vida-backend -f

# 3. Probar API
curl https://tu-dominio.com/api/health

# 4. Abrir en navegador
https://tu-dominio.com
```

### Comandos útiles

```bash
# Reiniciar backend
sudo systemctl restart gestion-vida-backend

# Ver logs en tiempo real
sudo journalctl -u gestion-vida-backend -f

# Backup manual
sudo -u gestionvida /home/gestionvida/backup.sh

# Ver estado de servicios
sudo systemctl status gestion-vida-backend
sudo systemctl status nginx
sudo systemctl status postgresql
sudo systemctl status redis-server
```

---

## Actualizar la aplicación

```bash
# 1. Conectar al servidor
ssh gestionvida@tu-dominio.com

# 2. Ir al directorio
cd ~/gestion-vida-arlex

# 3. Pull cambios
git pull origin main

# O subir archivos manualmente si no usas git

# 4. Actualizar backend
cd backend
source venv/bin/activate
pip install -r requirements.txt
alembic upgrade head
deactivate

# 5. Actualizar frontend
cd ../frontend
npm install
npm run build
sudo cp -r dist/* /var/www/gestion-vida/

# 6. Reiniciar servicios
sudo systemctl restart gestion-vida-backend
sudo systemctl reload nginx
```

---

## Instalar la PWA

Una vez desplegado:

1. Abre https://tu-dominio.com en Chrome/Safari
2. Verás un botón "Instalar app"
3. Haz clic y la app se instalará como nativa
4. Accede desde tu pantalla de inicio

---

## Configuración de Dominio

### Antes de desplegar, configura tu dominio:

**En tu proveedor de dominio (ej: Namecheap, GoDaddy):**

```
Tipo    Nombre      Valor
A       @           IP_DE_TU_VPS_CONTABO
A       www         IP_DE_TU_VPS_CONTABO
```

Espera 5-30 minutos para que se propaguen los DNS.

Verifica:
```bash
ping tu-dominio.com
```

---

## Costos Estimados

- **VPS Contabo**: ~€5-10/mes
- **Dominio**: ~$10-15/año
- **SSL**: GRATIS (Let's Encrypt)
- **Total**: ~€6-11/mes

---

## Troubleshooting Rápido

### Backend no responde
```bash
sudo journalctl -u gestion-vida-backend -n 50
sudo systemctl restart gestion-vida-backend
```

### Frontend muestra error 502
```bash
# Verificar que backend está corriendo
sudo systemctl status gestion-vida-backend

# Reiniciar nginx
sudo systemctl restart nginx
```

### Error de base de datos
```bash
# Verificar PostgreSQL
sudo systemctl status postgresql

# Probar conexión
psql -U gestion_user -d gestion_vida -h localhost
```

### SSL no funciona
```bash
# Renovar certificado
sudo certbot renew

# Verificar nginx
sudo nginx -t
sudo systemctl restart nginx
```

---

## Soporte

Si tienes problemas:

1. Revisa los logs: `journalctl -u gestion-vida-backend -f`
2. Verifica DNS: `ping tu-dominio.com`
3. Verifica servicios: `systemctl status gestion-vida-backend`
4. Consulta la guía completa: [DEPLOYMENT_CONTABO.md](DEPLOYMENT_CONTABO.md)

---

## ✅ Checklist Pre-Despliegue

- [ ] VPS Contabo activo
- [ ] Dominio comprado y configurado (DNS A records)
- [ ] Código del proyecto listo
- [ ] Email para SSL certificado
- [ ] Password seguro para PostgreSQL preparado

---

## Próximos Pasos

1. **Desplegar** siguiendo esta guía
2. **Probar** la aplicación en tu dominio
3. **Usar** durante la semana
4. **Anotar** mejoras que quieras hacer
5. **Actualizar** cuando sea necesario

---

¡Tu app estará en producción en menos de 30 minutos! 🚀
