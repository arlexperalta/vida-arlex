"""
Modelo de Evento para el Calendario

Este módulo define la estructura de eventos en el calendario,
incluyendo eventos regulares, time blocks y recordatorios.
"""
import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, Boolean, Integer, Text, Enum, ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base
import enum


class TipoEvento(str, enum.Enum):
    """Tipos de eventos en el calendario"""
    EVENTO = "evento"
    TAREA = "tarea"
    TIME_BLOCK = "time_block"
    RECORDATORIO = "recordatorio"


class FrecuenciaRecurrencia(str, enum.Enum):
    """Frecuencias de recurrencia"""
    DIARIA = "diaria"
    SEMANAL = "semanal"
    MENSUAL = "mensual"
    ANUAL = "anual"
    PERSONALIZADA = "personalizada"


class Evento(Base):
    """
    Modelo de Evento

    Representa un evento en el calendario que puede ser:
    - Evento regular (reuniones, citas)
    - Tarea con fecha/hora específica
    - Time block (bloques de tiempo para trabajo enfocado)
    - Recordatorio
    """
    __tablename__ = "eventos"

    # Campos principales
    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    titulo = Column(String(200), nullable=False, index=True)
    descripcion = Column(Text, nullable=True)

    # Tipo de evento
    tipo = Column(
        Enum(TipoEvento),
        nullable=False,
        default=TipoEvento.EVENTO,
        index=True
    )

    # Fechas y horarios
    fecha_inicio = Column(DateTime, nullable=False, index=True)
    fecha_fin = Column(DateTime, nullable=False)
    todo_el_dia = Column(Boolean, nullable=False, default=False)

    # Detalles adicionales
    ubicacion = Column(String(300), nullable=True)
    color = Column(String(7), nullable=True, default="#3b82f6")  # Hex color

    # Recordatorio
    recordatorio_minutos = Column(Integer, nullable=True)  # Minutos antes del evento
    recordatorio_enviado = Column(Boolean, nullable=False, default=False)

    # Estado (para tareas)
    completado = Column(Boolean, nullable=False, default=False)
    fecha_completado = Column(DateTime, nullable=True)

    # Notas adicionales
    notas = Column(Text, nullable=True)

    # Integración con proyectos
    proyecto_id = Column(String(36), ForeignKey("proyectos.id"), nullable=True, index=True)

    # Recurrencia
    evento_recurrente_id = Column(String(36), ForeignKey("eventos_recurrentes.id"), nullable=True, index=True)

    # Metadatos
    fecha_creacion = Column(DateTime, nullable=False, default=datetime.utcnow)
    fecha_actualizacion = Column(DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relaciones
    proyecto = relationship("Proyecto", foreign_keys=[proyecto_id])
    evento_recurrente = relationship("EventoRecurrente", back_populates="ocurrencias")

    def __repr__(self):
        return f"<Evento {self.titulo} ({self.tipo}) - {self.fecha_inicio.strftime('%Y-%m-%d %H:%M')}>"

    def to_dict(self):
        """Convierte el modelo a diccionario"""
        return {
            "id": self.id,
            "titulo": self.titulo,
            "descripcion": self.descripcion,
            "tipo": self.tipo.value if self.tipo else None,
            "fecha_inicio": self.fecha_inicio.isoformat() if self.fecha_inicio else None,
            "fecha_fin": self.fecha_fin.isoformat() if self.fecha_fin else None,
            "todo_el_dia": self.todo_el_dia,
            "ubicacion": self.ubicacion,
            "color": self.color,
            "recordatorio_minutos": self.recordatorio_minutos,
            "recordatorio_enviado": self.recordatorio_enviado,
            "completado": self.completado,
            "fecha_completado": self.fecha_completado.isoformat() if self.fecha_completado else None,
            "notas": self.notas,
            "proyecto_id": self.proyecto_id,
            "evento_recurrente_id": self.evento_recurrente_id,
            "fecha_creacion": self.fecha_creacion.isoformat() if self.fecha_creacion else None,
            "fecha_actualizacion": self.fecha_actualizacion.isoformat() if self.fecha_actualizacion else None
        }


class EventoRecurrente(Base):
    """
    Modelo de Evento Recurrente

    Define las reglas de recurrencia para eventos que se repiten.
    """
    __tablename__ = "eventos_recurrentes"

    # Campos principales
    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    titulo = Column(String(200), nullable=False)
    descripcion = Column(Text, nullable=True)

    # Tipo de evento
    tipo = Column(
        Enum(TipoEvento),
        nullable=False,
        default=TipoEvento.EVENTO
    )

    # Frecuencia y patrón de recurrencia
    frecuencia = Column(
        Enum(FrecuenciaRecurrencia),
        nullable=False,
        default=FrecuenciaRecurrencia.SEMANAL
    )

    # Intervalo (cada cuántas unidades de frecuencia: cada 1 semana, cada 2 semanas, etc)
    intervalo = Column(Integer, nullable=False, default=1)

    # Días de la semana para recurrencia semanal (JSON: [0,1,2,3,4,5,6] donde 0=Lunes)
    dias_semana = Column(Text, nullable=True)  # JSON string: "[1,3,5]" para Martes, Jueves, Sábado

    # Día del mes para recurrencia mensual (1-31)
    dia_mes = Column(Integer, nullable=True)

    # Fecha de inicio de la recurrencia
    fecha_inicio = Column(DateTime, nullable=False)

    # Fecha de fin de la recurrencia (nullable = sin fin)
    fecha_fin = Column(DateTime, nullable=True)

    # Número máximo de ocurrencias (nullable = ilimitado)
    num_ocurrencias = Column(Integer, nullable=True)

    # Horarios
    hora_inicio = Column(String(5), nullable=False)  # "HH:MM"
    hora_fin = Column(String(5), nullable=False)  # "HH:MM"
    todo_el_dia = Column(Boolean, nullable=False, default=False)

    # Detalles adicionales
    ubicacion = Column(String(300), nullable=True)
    color = Column(String(7), nullable=True, default="#3b82f6")

    # Recordatorio
    recordatorio_minutos = Column(Integer, nullable=True)

    # Notas
    notas = Column(Text, nullable=True)

    # Integración con proyectos
    proyecto_id = Column(String(36), ForeignKey("proyectos.id"), nullable=True, index=True)

    # Excepciones (fechas donde NO se debe crear el evento)
    # JSON string de fechas ISO: ["2025-12-25", "2026-01-01"]
    excepciones = Column(Text, nullable=True)

    # Metadatos
    activo = Column(Boolean, nullable=False, default=True)
    fecha_creacion = Column(DateTime, nullable=False, default=datetime.utcnow)
    fecha_actualizacion = Column(DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relaciones
    ocurrencias = relationship("Evento", back_populates="evento_recurrente")
    proyecto = relationship("Proyecto", foreign_keys=[proyecto_id])

    def __repr__(self):
        return f"<EventoRecurrente {self.titulo} ({self.frecuencia}) - desde {self.fecha_inicio.strftime('%Y-%m-%d')}>"

    def to_dict(self):
        """Convierte el modelo a diccionario"""
        import json

        # Parsear dias_semana si existe
        dias_semana_list = []
        if self.dias_semana:
            try:
                dias_semana_list = json.loads(self.dias_semana)
            except (json.JSONDecodeError, TypeError):
                dias_semana_list = []

        # Parsear excepciones si existe
        excepciones_list = []
        if self.excepciones:
            try:
                excepciones_list = json.loads(self.excepciones)
            except (json.JSONDecodeError, TypeError):
                excepciones_list = []

        return {
            "id": self.id,
            "titulo": self.titulo,
            "descripcion": self.descripcion,
            "tipo": self.tipo.value if self.tipo else None,
            "frecuencia": self.frecuencia.value if self.frecuencia else None,
            "intervalo": self.intervalo,
            "dias_semana": dias_semana_list,
            "dia_mes": self.dia_mes,
            "fecha_inicio": self.fecha_inicio.isoformat() if self.fecha_inicio else None,
            "fecha_fin": self.fecha_fin.isoformat() if self.fecha_fin else None,
            "num_ocurrencias": self.num_ocurrencias,
            "hora_inicio": self.hora_inicio,
            "hora_fin": self.hora_fin,
            "todo_el_dia": self.todo_el_dia,
            "ubicacion": self.ubicacion,
            "color": self.color,
            "recordatorio_minutos": self.recordatorio_minutos,
            "notas": self.notas,
            "proyecto_id": self.proyecto_id,
            "excepciones": excepciones_list,
            "activo": self.activo,
            "fecha_creacion": self.fecha_creacion.isoformat() if self.fecha_creacion else None,
            "fecha_actualizacion": self.fecha_actualizacion.isoformat() if self.fecha_actualizacion else None,
            "num_ocurrencias_creadas": len(self.ocurrencias) if self.ocurrencias else 0
        }
