"""
Modelo de Usuario para autenticación

Define la estructura del usuario y sus relaciones con otros módulos.
"""
import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, Boolean, Text
from sqlalchemy.orm import relationship
from app.database import Base


class Usuario(Base):
    """
    Modelo de Usuario

    Representa un usuario del sistema con autenticación JWT.
    """
    __tablename__ = "usuarios"

    # Campos principales
    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    email = Column(String(255), unique=True, nullable=False, index=True)
    username = Column(String(100), unique=True, nullable=False, index=True)
    hashed_password = Column(String(255), nullable=False)

    # Información personal
    nombre_completo = Column(String(200), nullable=True)
    avatar_url = Column(String(500), nullable=True)
    bio = Column(Text, nullable=True)

    # Estado de la cuenta
    is_active = Column(Boolean, nullable=False, default=True)
    is_verified = Column(Boolean, nullable=False, default=False)
    verificacion_token = Column(String(255), nullable=True)

    # Configuración
    timezone = Column(String(50), nullable=True, default="America/Caracas")
    idioma = Column(String(10), nullable=True, default="es")

    # Metadatos
    fecha_creacion = Column(DateTime, nullable=False, default=datetime.utcnow)
    fecha_actualizacion = Column(DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)
    ultimo_acceso = Column(DateTime, nullable=True)

    # Relaciones (se agregarán cuando se implemente multiusuario completo)
    # proyectos = relationship("Proyecto", back_populates="usuario")
    # eventos = relationship("Evento", back_populates="usuario")
    # transacciones = relationship("Transaccion", back_populates="usuario")

    def __repr__(self):
        return f"<Usuario {self.username} ({self.email})>"

    def to_dict(self):
        """Convierte el modelo a diccionario (sin password)"""
        return {
            "id": self.id,
            "email": self.email,
            "username": self.username,
            "nombre_completo": self.nombre_completo,
            "avatar_url": self.avatar_url,
            "bio": self.bio,
            "is_active": self.is_active,
            "is_verified": self.is_verified,
            "timezone": self.timezone,
            "idioma": self.idioma,
            "fecha_creacion": self.fecha_creacion.isoformat() if self.fecha_creacion else None,
            "fecha_actualizacion": self.fecha_actualizacion.isoformat() if self.fecha_actualizacion else None,
            "ultimo_acceso": self.ultimo_acceso.isoformat() if self.ultimo_acceso else None
        }
