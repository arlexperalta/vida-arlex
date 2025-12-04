"""
Modelo de Hábito para tracking de rutinas diarias

Permite crear y seguir hábitos con frecuencias personalizables.
"""
import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, Boolean, Integer, Text, Enum, Date, ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base
import enum


class FrecuenciaHabito(str, enum.Enum):
    """Frecuencias de hábitos"""
    DIARIA = "diaria"
    SEMANAL = "semanal"  # X días por semana
    MENSUAL = "mensual"  # X días por mes
    PERSONALIZADA = "personalizada"


class CategoriaHabito(str, enum.Enum):
    """Categorías de hábitos"""
    SALUD = "salud"
    EJERCICIO = "ejercicio"
    PRODUCTIVIDAD = "productividad"
    APRENDIZAJE = "aprendizaje"
    MINDFULNESS = "mindfulness"
    SOCIAL = "social"
    FINANCIERO = "financiero"
    OTRO = "otro"


class Habito(Base):
    """
    Modelo de Hábito

    Representa un hábito que el usuario quiere desarrollar.
    """
    __tablename__ = "habitos"

    # Campos principales
    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    nombre = Column(String(200), nullable=False, index=True)
    descripcion = Column(Text, nullable=True)
    categoria = Column(Enum(CategoriaHabito), nullable=False, default=CategoriaHabito.OTRO)

    # Frecuencia y meta
    frecuencia = Column(Enum(FrecuenciaHabito), nullable=False, default=FrecuenciaHabito.DIARIA)
    meta_dias_semana = Column(Integer, nullable=True)  # Para frecuencia semanal (ej: 3 días por semana)
    meta_dias_mes = Column(Integer, nullable=True)  # Para frecuencia mensual
    dias_semana = Column(String(50), nullable=True)  # JSON string: "[0,1,2,3,4]" para L-V

    # Configuración
    recordatorio_hora = Column(String(5), nullable=True)  # "HH:MM"
    icono = Column(String(10), nullable=True, default="✓")
    color = Column(String(7), nullable=True, default="#3b82f6")

    # Tracking
    racha_actual = Column(Integer, nullable=False, default=0)
    racha_maxima = Column(Integer, nullable=False, default=0)
    total_completados = Column(Integer, nullable=False, default=0)

    # Fechas
    fecha_inicio = Column(Date, nullable=False, default=datetime.utcnow)
    fecha_fin = Column(Date, nullable=True)  # Opcional, para hábitos temporales

    # Estado
    activo = Column(Boolean, nullable=False, default=True)
    archivado = Column(Boolean, nullable=False, default=False)

    # Metadatos
    fecha_creacion = Column(DateTime, nullable=False, default=datetime.utcnow)
    fecha_actualizacion = Column(DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relaciones
    registros = relationship("RegistroHabito", back_populates="habito", cascade="all, delete-orphan")

    def __repr__(self):
        return f"<Habito {self.nombre} ({self.frecuencia})>"


class RegistroHabito(Base):
    """
    Modelo de Registro de Hábito

    Representa la completación de un hábito en una fecha específica.
    """
    __tablename__ = "registros_habitos"

    # Campos principales
    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    habito_id = Column(String(36), ForeignKey("habitos.id"), nullable=False, index=True)
    fecha = Column(Date, nullable=False, index=True)

    # Información adicional
    completado = Column(Boolean, nullable=False, default=True)
    notas = Column(Text, nullable=True)
    calificacion = Column(Integer, nullable=True)  # 1-5, qué tan bien se hizo

    # Metadatos
    fecha_creacion = Column(DateTime, nullable=False, default=datetime.utcnow)
    fecha_actualizacion = Column(DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relaciones
    habito = relationship("Habito", back_populates="registros")

    def __repr__(self):
        return f"<RegistroHabito {self.habito_id} - {self.fecha}>"
