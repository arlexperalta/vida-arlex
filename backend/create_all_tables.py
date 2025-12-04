"""Script para crear todas las tablas necesarias"""
from app.database import engine, Base

# Importar todos los modelos para que SQLAlchemy los registre
import app.models.usuario
import app.models.proyecto
import app.models.evento
import app.models.finanzas
import app.models.habito
import app.models.objetivo

print("Creando todas las tablas...")
Base.metadata.create_all(bind=engine)
print("✅ Todas las tablas creadas exitosamente!")
