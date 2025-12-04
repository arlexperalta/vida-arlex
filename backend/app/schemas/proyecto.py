from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime
from app.models.proyecto import EstadoProyecto, PrioridadProyecto, TipoDependencia


# ===== SCHEMAS PARA SUBTAREAS =====

class SubtareaBase(BaseModel):
    """Schema base para Subtarea"""
    nombre: str = Field(..., min_length=1, max_length=200)
    descripcion: Optional[str] = None


class SubtareaCreate(SubtareaBase):
    """Schema para crear una subtarea"""
    orden: int = Field(default=0, ge=0)
    fecha_inicio: Optional[datetime] = None
    fecha_limite: Optional[datetime] = None
    tiempo_estimado: Optional[float] = Field(None, ge=0)  # Horas


class SubtareaUpdate(BaseModel):
    """Schema para actualizar una subtarea"""
    nombre: Optional[str] = Field(None, min_length=1, max_length=200)
    descripcion: Optional[str] = None
    completada: Optional[bool] = None
    orden: Optional[int] = Field(None, ge=0)
    fecha_inicio: Optional[datetime] = None
    fecha_limite: Optional[datetime] = None
    tiempo_estimado: Optional[float] = Field(None, ge=0)
    tiempo_real: Optional[float] = Field(None, ge=0)


class SubtareaResponse(SubtareaBase):
    """Schema de respuesta para Subtarea"""
    id: str
    proyecto_id: str
    completada: bool
    fecha_creacion: datetime
    fecha_completado: Optional[datetime] = None
    fecha_inicio: Optional[datetime] = None
    fecha_limite: Optional[datetime] = None
    tiempo_estimado: Optional[float] = None
    tiempo_real: Optional[float] = None
    orden: int
    dependencias: List[str] = []  # IDs de subtareas bloqueadoras
    bloqueadas: List[str] = []  # IDs de subtareas que esta bloquea

    class Config:
        from_attributes = True


# ===== SCHEMAS PARA PROYECTOS =====

class ProyectoBase(BaseModel):
    """Schema base para Proyecto"""
    nombre: str = Field(..., min_length=1, max_length=200)
    descripcion: Optional[str] = None
    etiquetas: Optional[List[str]] = Field(default_factory=list)


class ProyectoCreate(ProyectoBase):
    """Schema para crear un proyecto"""
    estado: EstadoProyecto = Field(default=EstadoProyecto.PENDIENTE)
    prioridad: PrioridadProyecto = Field(default=PrioridadProyecto.MEDIA)
    fecha_limite: Optional[datetime] = None
    progreso: int = Field(default=0, ge=0, le=100)
    notas: Optional[str] = None


class ProyectoUpdate(BaseModel):
    """Schema para actualizar un proyecto"""
    nombre: Optional[str] = Field(None, min_length=1, max_length=200)
    descripcion: Optional[str] = None
    estado: Optional[EstadoProyecto] = None
    prioridad: Optional[PrioridadProyecto] = None
    fecha_limite: Optional[datetime] = None
    progreso: Optional[int] = Field(None, ge=0, le=100)
    etiquetas: Optional[List[str]] = None
    notas: Optional[str] = None


class ProyectoResponse(ProyectoBase):
    """Schema de respuesta para Proyecto"""
    id: str
    estado: EstadoProyecto
    prioridad: PrioridadProyecto
    fecha_creacion: datetime
    fecha_limite: Optional[datetime] = None
    fecha_completado: Optional[datetime] = None
    progreso: int
    notas: Optional[str] = None
    subtareas: List[SubtareaResponse] = []

    class Config:
        from_attributes = True


class ProyectoWithStats(ProyectoResponse):
    """Schema de proyecto con estadísticas de subtareas"""
    total_subtareas: int = 0
    subtareas_completadas: int = 0
    porcentaje_subtareas: float = 0.0


# ===== SCHEMAS PARA LISTADOS Y STATS =====

class ProyectosList(BaseModel):
    """Schema para lista de proyectos con paginación"""
    total: int
    proyectos: List[ProyectoResponse]


class ProyectosStats(BaseModel):
    """Schema para estadísticas generales de proyectos"""
    total: int
    pendientes: int
    en_progreso: int
    completados: int
    pausados: int
    por_prioridad: dict = {
        "baja": 0,
        "media": 0,
        "alta": 0,
        "urgente": 0
    }
    progreso_promedio: float = 0.0


# ===== SCHEMAS PARA OPERACIONES =====

class ProyectoProgresoUpdate(BaseModel):
    """Schema para actualizar solo el progreso de un proyecto"""
    progreso: int = Field(..., ge=0, le=100)


class ProyectoEstadoUpdate(BaseModel):
    """Schema para actualizar solo el estado de un proyecto"""
    estado: EstadoProyecto


# ===== SCHEMAS PARA DEPENDENCIAS =====

class DependenciaSubtareaBase(BaseModel):
    """Schema base para Dependencia de Subtarea"""
    subtarea_bloqueadora_id: str
    subtarea_dependiente_id: str
    tipo: TipoDependencia = Field(default=TipoDependencia.FIN_A_INICIO)
    retraso_dias: int = Field(default=0, ge=0)


class DependenciaSubtareaCreate(DependenciaSubtareaBase):
    """Schema para crear una dependencia entre subtareas"""
    pass


class DependenciaSubtareaUpdate(BaseModel):
    """Schema para actualizar una dependencia"""
    tipo: Optional[TipoDependencia] = None
    retraso_dias: Optional[int] = Field(None, ge=0)


class DependenciaSubtareaResponse(DependenciaSubtareaBase):
    """Schema de respuesta para Dependencia"""
    id: str
    fecha_creacion: datetime

    class Config:
        from_attributes = True


# ===== SCHEMAS PARA ADJUNTOS =====

class AdjuntoBase(BaseModel):
    """Schema base para Adjunto"""
    nombre_archivo: str = Field(..., min_length=1, max_length=255)
    tipo_archivo: Optional[str] = Field(None, max_length=100)
    descripcion: Optional[str] = None


class AdjuntoCreate(AdjuntoBase):
    """Schema para crear un adjunto"""
    ruta: str = Field(..., min_length=1, max_length=500)  # Puede ser base64 o ruta de archivo
    tamaño: Optional[int] = Field(None, ge=0)  # Tamaño en bytes


class AdjuntoUpdate(BaseModel):
    """Schema para actualizar un adjunto"""
    nombre_archivo: Optional[str] = Field(None, min_length=1, max_length=255)
    descripcion: Optional[str] = None


class AdjuntoResponse(AdjuntoBase):
    """Schema de respuesta para Adjunto"""
    id: str
    proyecto_id: str
    ruta: str
    tamaño: Optional[int] = None
    fecha_creacion: datetime

    class Config:
        from_attributes = True


# ===== SCHEMAS PARA NOTAS =====

class NotaBase(BaseModel):
    """Schema base para Nota"""
    contenido: str = Field(..., min_length=1)


class NotaCreate(NotaBase):
    """Schema para crear una nota"""
    pass


class NotaUpdate(BaseModel):
    """Schema para actualizar una nota"""
    contenido: str = Field(..., min_length=1)


class NotaResponse(NotaBase):
    """Schema de respuesta para Nota"""
    id: str
    proyecto_id: str
    fecha_creacion: datetime
    fecha_actualizacion: Optional[datetime] = None

    class Config:
        from_attributes = True
