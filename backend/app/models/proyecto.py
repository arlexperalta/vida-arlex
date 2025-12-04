from sqlalchemy import Column, String, Integer, DateTime, Enum, Text, ForeignKey, Boolean, Float
from sqlalchemy.orm import relationship
from datetime import datetime
import uuid
import enum
import json

from app.database import Base


class EstadoProyecto(str, enum.Enum):
    """Estados posibles de un proyecto"""
    PENDIENTE = "pendiente"
    EN_PROGRESO = "en_progreso"
    COMPLETADO = "completado"
    PAUSADO = "pausado"


class PrioridadProyecto(str, enum.Enum):
    """Niveles de prioridad de un proyecto"""
    BAJA = "baja"
    MEDIA = "media"
    ALTA = "alta"
    URGENTE = "urgente"


class Proyecto(Base):
    """
    Modelo de Proyecto

    Representa un proyecto con sus atributos principales,
    subtareas asociadas y seguimiento de progreso.
    """
    __tablename__ = "proyectos"

    # Campos principales
    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    nombre = Column(String(200), nullable=False, index=True)
    descripcion = Column(Text, nullable=True)

    # Estado y prioridad
    estado = Column(
        Enum(EstadoProyecto),
        nullable=False,
        default=EstadoProyecto.PENDIENTE,
        index=True
    )
    prioridad = Column(
        Enum(PrioridadProyecto),
        nullable=False,
        default=PrioridadProyecto.MEDIA,
        index=True
    )

    # Fechas
    fecha_creacion = Column(DateTime, nullable=False, default=datetime.utcnow)
    fecha_limite = Column(DateTime, nullable=True)
    fecha_completado = Column(DateTime, nullable=True)

    # Progreso
    progreso = Column(Integer, nullable=False, default=0)  # 0-100

    # Etiquetas
    etiquetas = Column(Text, nullable=True)  # Guardado como JSON string: ["tag1", "tag2"]

    # Notas adicionales
    notas = Column(Text, nullable=True)

    # Relaciones
    subtareas = relationship(
        "Subtarea",
        back_populates="proyecto",
        cascade="all, delete-orphan",
        lazy="joined"
    )

    def __repr__(self):
        return f"<Proyecto {self.nombre} ({self.estado})>"

    def to_dict(self):
        """Convierte el modelo a diccionario"""
        # Convertir etiquetas de JSON string a lista
        etiquetas_list = []
        if self.etiquetas:
            try:
                etiquetas_list = json.loads(self.etiquetas)
            except (json.JSONDecodeError, TypeError):
                etiquetas_list = []

        return {
            "id": self.id,
            "nombre": self.nombre,
            "descripcion": self.descripcion,
            "estado": self.estado.value if self.estado else None,
            "prioridad": self.prioridad.value if self.prioridad else None,
            "fecha_creacion": self.fecha_creacion.isoformat() if self.fecha_creacion else None,
            "fecha_limite": self.fecha_limite.isoformat() if self.fecha_limite else None,
            "fecha_completado": self.fecha_completado.isoformat() if self.fecha_completado else None,
            "progreso": self.progreso,
            "etiquetas": etiquetas_list,
            "notas": self.notas,
            "subtareas": [subtarea.to_dict() for subtarea in self.subtareas] if self.subtareas else []
        }


class Subtarea(Base):
    """
    Modelo de Subtarea

    Representa una subtarea asociada a un proyecto.
    Ayuda a dividir proyectos grandes en pasos más pequeños.
    """
    __tablename__ = "subtareas"

    # Campos principales
    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    proyecto_id = Column(String(36), ForeignKey("proyectos.id"), nullable=False, index=True)
    nombre = Column(String(200), nullable=False)
    descripcion = Column(Text, nullable=True)
    completada = Column(Boolean, nullable=False, default=False)

    # Fechas
    fecha_creacion = Column(DateTime, nullable=False, default=datetime.utcnow)
    fecha_completado = Column(DateTime, nullable=True)
    fecha_inicio = Column(DateTime, nullable=True)
    fecha_limite = Column(DateTime, nullable=True)

    # Tiempo (en horas)
    tiempo_estimado = Column(Float, nullable=True)  # Horas estimadas
    tiempo_real = Column(Float, nullable=True, default=0)  # Horas reales trabajadas

    # Orden (para ordenar subtareas)
    orden = Column(Integer, nullable=False, default=0)

    # Relaciones
    proyecto = relationship("Proyecto", back_populates="subtareas")

    # Dependencias - subtareas que bloquean a esta
    dependencias = relationship(
        "DependenciaSubtarea",
        foreign_keys="DependenciaSubtarea.subtarea_dependiente_id",
        back_populates="subtarea_dependiente",
        cascade="all, delete-orphan"
    )

    # Subtareas que esta bloquea
    bloqueadas = relationship(
        "DependenciaSubtarea",
        foreign_keys="DependenciaSubtarea.subtarea_bloqueadora_id",
        back_populates="subtarea_bloqueadora",
        cascade="all, delete-orphan"
    )

    def __repr__(self):
        status = "✓" if self.completada else "○"
        return f"<Subtarea {status} {self.nombre}>"

    def to_dict(self):
        """Convierte el modelo a diccionario"""
        return {
            "id": self.id,
            "proyecto_id": self.proyecto_id,
            "nombre": self.nombre,
            "descripcion": self.descripcion,
            "completada": self.completada,
            "fecha_creacion": self.fecha_creacion.isoformat() if self.fecha_creacion else None,
            "fecha_completado": self.fecha_completado.isoformat() if self.fecha_completado else None,
            "fecha_inicio": self.fecha_inicio.isoformat() if self.fecha_inicio else None,
            "fecha_limite": self.fecha_limite.isoformat() if self.fecha_limite else None,
            "tiempo_estimado": self.tiempo_estimado,
            "tiempo_real": self.tiempo_real,
            "orden": self.orden,
            "dependencias": [dep.subtarea_bloqueadora_id for dep in self.dependencias] if self.dependencias else [],
            "bloqueadas": [dep.subtarea_dependiente_id for dep in self.bloqueadas] if self.bloqueadas else []
        }


class TipoDependencia(str, enum.Enum):
    """Tipos de dependencia entre subtareas"""
    FIN_A_INICIO = "fin_a_inicio"  # La bloqueadora debe terminar antes de que la dependiente empiece
    INICIO_A_INICIO = "inicio_a_inicio"  # Ambas deben empezar al mismo tiempo
    FIN_A_FIN = "fin_a_fin"  # Ambas deben terminar al mismo tiempo
    INICIO_A_FIN = "inicio_a_fin"  # La bloqueadora debe empezar antes de que la dependiente termine


class DependenciaSubtarea(Base):
    """
    Modelo de Dependencia entre Subtareas

    Representa una relación de dependencia donde una subtarea bloquea a otra.
    """
    __tablename__ = "dependencias_subtareas"

    # Campos principales
    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    subtarea_bloqueadora_id = Column(String(36), ForeignKey("subtareas.id"), nullable=False, index=True)
    subtarea_dependiente_id = Column(String(36), ForeignKey("subtareas.id"), nullable=False, index=True)

    # Tipo de dependencia
    tipo = Column(
        Enum(TipoDependencia),
        nullable=False,
        default=TipoDependencia.FIN_A_INICIO
    )

    # Retraso en días (opcional)
    retraso_dias = Column(Integer, nullable=False, default=0)

    # Fecha de creación
    fecha_creacion = Column(DateTime, nullable=False, default=datetime.utcnow)

    # Relaciones
    subtarea_bloqueadora = relationship(
        "Subtarea",
        foreign_keys=[subtarea_bloqueadora_id],
        back_populates="bloqueadas"
    )
    subtarea_dependiente = relationship(
        "Subtarea",
        foreign_keys=[subtarea_dependiente_id],
        back_populates="dependencias"
    )

    def __repr__(self):
        return f"<Dependencia {self.subtarea_bloqueadora_id} -> {self.subtarea_dependiente_id}>"

    def to_dict(self):
        """Convierte el modelo a diccionario"""
        return {
            "id": self.id,
            "subtarea_bloqueadora_id": self.subtarea_bloqueadora_id,
            "subtarea_dependiente_id": self.subtarea_dependiente_id,
            "tipo": self.tipo.value if self.tipo else None,
            "retraso_dias": self.retraso_dias,
            "fecha_creacion": self.fecha_creacion.isoformat() if self.fecha_creacion else None
        }


class Adjunto(Base):
    """
    Modelo de Adjunto

    Representa un archivo adjunto a un proyecto.
    """
    __tablename__ = "adjuntos"

    # Campos principales
    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    proyecto_id = Column(String(36), ForeignKey("proyectos.id"), nullable=False, index=True)
    nombre_archivo = Column(String(255), nullable=False)
    tipo_archivo = Column(String(100), nullable=True)  # MIME type
    tamaño = Column(Integer, nullable=True)  # Tamaño en bytes
    ruta = Column(String(500), nullable=False)  # Ruta del archivo o base64

    # Metadata
    descripcion = Column(Text, nullable=True)
    fecha_creacion = Column(DateTime, nullable=False, default=datetime.utcnow)

    # Relación
    proyecto = relationship("Proyecto")

    def __repr__(self):
        return f"<Adjunto {self.nombre_archivo}>"

    def to_dict(self):
        """Convierte el modelo a diccionario"""
        return {
            "id": self.id,
            "proyecto_id": self.proyecto_id,
            "nombre_archivo": self.nombre_archivo,
            "tipo_archivo": self.tipo_archivo,
            "tamaño": self.tamaño,
            "ruta": self.ruta,
            "descripcion": self.descripcion,
            "fecha_creacion": self.fecha_creacion.isoformat() if self.fecha_creacion else None
        }


class Nota(Base):
    """
    Modelo de Nota

    Representa una nota con timestamp asociada a un proyecto.
    """
    __tablename__ = "notas"

    # Campos principales
    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    proyecto_id = Column(String(36), ForeignKey("proyectos.id"), nullable=False, index=True)
    contenido = Column(Text, nullable=False)

    # Metadata
    fecha_creacion = Column(DateTime, nullable=False, default=datetime.utcnow)
    fecha_actualizacion = Column(DateTime, nullable=True)

    # Relación
    proyecto = relationship("Proyecto")

    def __repr__(self):
        preview = self.contenido[:50] + "..." if len(self.contenido) > 50 else self.contenido
        return f"<Nota {preview}>"

    def to_dict(self):
        """Convierte el modelo a diccionario"""
        return {
            "id": self.id,
            "proyecto_id": self.proyecto_id,
            "contenido": self.contenido,
            "fecha_creacion": self.fecha_creacion.isoformat() if self.fecha_creacion else None,
            "fecha_actualizacion": self.fecha_actualizacion.isoformat() if self.fecha_actualizacion else None
        }
