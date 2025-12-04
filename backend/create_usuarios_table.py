"""Script para crear la tabla usuarios"""
from app.database import engine, Base
from app.models.usuario import Usuario

print("Creando tabla usuarios...")
Base.metadata.create_all(bind=engine, tables=[Usuario.__table__])
print("✅ Tabla usuarios creada exitosamente!")
