from sqlalchemy import Column, String, Integer, Float, DateTime, Boolean, Text, Enum as SQLEnum
from datetime import datetime
import enum
import uuid
from app.database import Base


class TipoObjetivo(str, enum.Enum):
    """Tipo de objetivo"""
    FINANCIERO = "financiero"
    SALUD = "salud"
    CARRERA = "carrera"
    EDUCACION = "educacion"
    PERSONAL = "personal"
    HABITO = "habito"
    PROYECTO = "proyecto"
    OTRO = "otro"


class EstadoObjetivo(str, enum.Enum):
    """Estado del objetivo"""
    ACTIVO = "activo"
    COMPLETADO = "completado"
    PAUSADO = "pausado"
    CANCELADO = "cancelado"


class PrioridadObjetivo(str, enum.Enum):
    """Prioridad del objetivo"""
    BAJA = "baja"
    MEDIA = "media"
    ALTA = "alta"
    URGENTE = "urgente"


class UnidadMedida(str, enum.Enum):
    """Unidad de medida para el progreso"""
    NUMERO = "numero"  # 0-100, conteo simple
    PORCENTAJE = "porcentaje"  # 0-100%
    DINERO = "dinero"  # $1000
    HORAS = "horas"
    DIAS = "dias"
    KILOGRAMOS = "kilogramos"
    KILOMETROS = "kilometros"
    ITEMS = "items"  # tareas, libros, etc.
    OTRO = "otro"


class Objetivo(Base):
    """
    Modelo para objetivos y metas personales.
    Permite tracking de progreso hacia una meta específica.
    """
    __tablename__ = "objetivos"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))

    # Información básica
    titulo = Column(String(200), nullable=False)
    descripcion = Column(Text, nullable=True)
    tipo = Column(SQLEnum(TipoObjetivo), nullable=False, default=TipoObjetivo.PERSONAL)

    # Progreso
    valor_actual = Column(Float, nullable=False, default=0.0)
    valor_objetivo = Column(Float, nullable=False)
    unidad_medida = Column(SQLEnum(UnidadMedida), nullable=False, default=UnidadMedida.NUMERO)

    # Estado y prioridad
    estado = Column(SQLEnum(EstadoObjetivo), nullable=False, default=EstadoObjetivo.ACTIVO)
    prioridad = Column(SQLEnum(PrioridadObjetivo), nullable=False, default=PrioridadObjetivo.MEDIA)

    # Fechas
    fecha_inicio = Column(DateTime, nullable=False, default=datetime.utcnow)
    fecha_objetivo = Column(DateTime, nullable=True)  # Fecha límite opcional
    fecha_completado = Column(DateTime, nullable=True)

    # Visualización
    icono = Column(String(10), nullable=True)  # Emoji o icono
    color = Column(String(20), nullable=True)  # Color hex o nombre

    # Notas y recordatorios
    notas = Column(Text, nullable=True)
    recordatorio_activo = Column(Boolean, default=False)
    frecuencia_recordatorio = Column(String(50), nullable=True)  # diaria, semanal, mensual

    # Metadatos
    fecha_creacion = Column(DateTime, nullable=False, default=datetime.utcnow)
    fecha_actualizacion = Column(DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)
    archivado = Column(Boolean, nullable=False, default=False)

    def __repr__(self):
        return f"<Objetivo(id={self.id}, titulo={self.titulo}, progreso={self.progreso_porcentaje}%)>"

    @property
    def progreso_porcentaje(self) -> float:
        """Calcula el porcentaje de progreso"""
        if self.valor_objetivo == 0:
            return 0.0
        porcentaje = (self.valor_actual / self.valor_objetivo) * 100
        return min(porcentaje, 100.0)  # Máximo 100%

    @property
    def dias_restantes(self) -> int | None:
        """Calcula días restantes hasta la fecha objetivo"""
        if not self.fecha_objetivo:
            return None
        delta = self.fecha_objetivo - datetime.utcnow()
        return max(delta.days, 0)

    @property
    def esta_vencido(self) -> bool:
        """Verifica si el objetivo está vencido"""
        if not self.fecha_objetivo or self.estado == EstadoObjetivo.COMPLETADO:
            return False
        return datetime.utcnow() > self.fecha_objetivo
