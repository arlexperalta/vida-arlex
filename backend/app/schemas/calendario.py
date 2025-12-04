"""
Schemas de Pydantic para el módulo de Calendario

Define la estructura de datos para eventos y validaciones.
"""
from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field, validator
from app.models.evento import TipoEvento, FrecuenciaRecurrencia


# ============================================================================
# Schemas Base
# ============================================================================

class EventoBase(BaseModel):
    """Schema base para eventos"""
    titulo: str = Field(..., min_length=1, max_length=200, description="Título del evento")
    descripcion: Optional[str] = Field(None, description="Descripción detallada")
    tipo: TipoEvento = Field(default=TipoEvento.EVENTO, description="Tipo de evento")
    fecha_inicio: datetime = Field(..., description="Fecha y hora de inicio")
    fecha_fin: datetime = Field(..., description="Fecha y hora de fin")
    todo_el_dia: bool = Field(default=False, description="Evento de todo el día")
    ubicacion: Optional[str] = Field(None, max_length=300, description="Ubicación del evento")
    color: Optional[str] = Field(default="#3b82f6", max_length=7, description="Color en formato hex")
    recordatorio_minutos: Optional[int] = Field(None, ge=0, description="Minutos antes para recordatorio")
    notas: Optional[str] = Field(None, description="Notas adicionales")
    proyecto_id: Optional[str] = Field(None, description="ID del proyecto asociado")
    evento_recurrente_id: Optional[str] = Field(None, description="ID del evento recurrente padre")

    @validator('fecha_fin')
    def fecha_fin_mayor_que_inicio(cls, v, values):
        """Valida que la fecha de fin sea posterior a la de inicio"""
        if 'fecha_inicio' in values and v <= values['fecha_inicio']:
            raise ValueError('La fecha de fin debe ser posterior a la fecha de inicio')
        return v

    @validator('color')
    def validar_color_hex(cls, v):
        """Valida que el color esté en formato hexadecimal"""
        if v and not v.startswith('#'):
            v = f'#{v}'
        if v and len(v) != 7:
            raise ValueError('El color debe estar en formato hexadecimal (#RRGGBB)')
        return v


# ============================================================================
# Schemas para creación
# ============================================================================

class EventoCreate(EventoBase):
    """Schema para crear un nuevo evento"""
    pass


# ============================================================================
# Schemas para actualización
# ============================================================================

class EventoUpdate(BaseModel):
    """Schema para actualizar un evento (todos los campos opcionales)"""
    titulo: Optional[str] = Field(None, min_length=1, max_length=200)
    descripcion: Optional[str] = None
    tipo: Optional[TipoEvento] = None
    fecha_inicio: Optional[datetime] = None
    fecha_fin: Optional[datetime] = None
    todo_el_dia: Optional[bool] = None
    ubicacion: Optional[str] = Field(None, max_length=300)
    color: Optional[str] = Field(None, max_length=7)
    recordatorio_minutos: Optional[int] = Field(None, ge=0)
    notas: Optional[str] = None
    proyecto_id: Optional[str] = None
    evento_recurrente_id: Optional[str] = None

    @validator('color')
    def validar_color_hex(cls, v):
        """Valida que el color esté en formato hexadecimal"""
        if v and not v.startswith('#'):
            v = f'#{v}'
        if v and len(v) != 7:
            raise ValueError('El color debe estar en formato hexadecimal (#RRGGBB)')
        return v


class EventoCompletar(BaseModel):
    """Schema para marcar un evento como completado"""
    completado: bool = Field(..., description="Estado de completado")


# ============================================================================
# Schemas para respuestas
# ============================================================================

class EventoResponse(EventoBase):
    """Schema para respuesta de evento"""
    id: str
    completado: bool
    fecha_completado: Optional[datetime]
    recordatorio_enviado: bool
    proyecto_id: Optional[str]
    evento_recurrente_id: Optional[str]
    fecha_creacion: datetime
    fecha_actualizacion: datetime

    class Config:
        from_attributes = True


class EventoListItem(BaseModel):
    """Schema simplificado para listado de eventos"""
    id: str
    titulo: str
    tipo: TipoEvento
    fecha_inicio: datetime
    fecha_fin: datetime
    todo_el_dia: bool
    color: Optional[str]
    completado: bool
    ubicacion: Optional[str]

    class Config:
        from_attributes = True


class EventosListResponse(BaseModel):
    """Schema para respuesta de lista de eventos"""
    total: int
    eventos: list[EventoListItem]


# ============================================================================
# Schemas para estadísticas
# ============================================================================

class EstadisticasCalendario(BaseModel):
    """Schema para estadísticas del calendario"""
    total_eventos: int
    eventos_hoy: int
    eventos_semana: int
    eventos_mes: int
    eventos_completados: int
    eventos_pendientes: int
    proximos_eventos: list[EventoListItem]
    eventos_por_tipo: dict[str, int]


# ============================================================================
# Schemas para filtros
# ============================================================================

class FiltrosFecha(BaseModel):
    """Schema para filtrar eventos por rango de fechas"""
    fecha_inicio: datetime
    fecha_fin: datetime
    tipo: Optional[TipoEvento] = None
    solo_pendientes: bool = False


# ============================================================================
# Schemas para Eventos Recurrentes
# ============================================================================

class EventoRecurrenteBase(BaseModel):
    """Schema base para eventos recurrentes"""
    titulo: str = Field(..., min_length=1, max_length=200, description="Título del evento recurrente")
    descripcion: Optional[str] = Field(None, description="Descripción detallada")
    tipo: TipoEvento = Field(default=TipoEvento.EVENTO, description="Tipo de evento")
    frecuencia: FrecuenciaRecurrencia = Field(..., description="Frecuencia de recurrencia")
    intervalo: int = Field(default=1, ge=1, description="Cada cuántas unidades se repite")
    dias_semana: Optional[List[int]] = Field(None, description="Días de la semana (0=Lunes, 6=Domingo)")
    dia_mes: Optional[int] = Field(None, ge=1, le=31, description="Día del mes para recurrencia mensual")
    fecha_inicio: datetime = Field(..., description="Fecha de inicio de la recurrencia")
    fecha_fin: Optional[datetime] = Field(None, description="Fecha de fin de la recurrencia (opcional)")
    num_ocurrencias: Optional[int] = Field(None, ge=1, description="Número máximo de ocurrencias")
    hora_inicio: str = Field(..., pattern=r"^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$", description="Hora de inicio (HH:MM)")
    hora_fin: str = Field(..., pattern=r"^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$", description="Hora de fin (HH:MM)")
    todo_el_dia: bool = Field(default=False, description="Evento de todo el día")
    ubicacion: Optional[str] = Field(None, max_length=300, description="Ubicación del evento")
    color: Optional[str] = Field(default="#3b82f6", max_length=7, description="Color en formato hex")
    recordatorio_minutos: Optional[int] = Field(None, ge=0, description="Minutos antes para recordatorio")
    notas: Optional[str] = Field(None, description="Notas adicionales")
    proyecto_id: Optional[str] = Field(None, description="ID del proyecto asociado")
    excepciones: Optional[List[str]] = Field(None, description="Fechas ISO donde no crear el evento")
    activo: bool = Field(default=True, description="Si la recurrencia está activa")

    @validator('color')
    def validar_color_hex(cls, v):
        """Valida que el color esté en formato hexadecimal"""
        if v and not v.startswith('#'):
            v = f'#{v}'
        if v and len(v) != 7:
            raise ValueError('El color debe estar en formato hexadecimal (#RRGGBB)')
        return v

    @validator('dias_semana')
    def validar_dias_semana(cls, v):
        """Valida que los días de la semana sean válidos"""
        if v:
            for dia in v:
                if dia < 0 or dia > 6:
                    raise ValueError('Los días de la semana deben estar entre 0 (Lunes) y 6 (Domingo)')
        return v

    @validator('fecha_fin')
    def fecha_fin_mayor_que_inicio(cls, v, values):
        """Valida que la fecha de fin sea posterior a la de inicio"""
        if v and 'fecha_inicio' in values and v <= values['fecha_inicio']:
            raise ValueError('La fecha de fin debe ser posterior a la fecha de inicio')
        return v


class EventoRecurrenteCreate(EventoRecurrenteBase):
    """Schema para crear un nuevo evento recurrente"""
    pass


class EventoRecurrenteUpdate(BaseModel):
    """Schema para actualizar un evento recurrente (todos los campos opcionales)"""
    titulo: Optional[str] = Field(None, min_length=1, max_length=200)
    descripcion: Optional[str] = None
    tipo: Optional[TipoEvento] = None
    frecuencia: Optional[FrecuenciaRecurrencia] = None
    intervalo: Optional[int] = Field(None, ge=1)
    dias_semana: Optional[List[int]] = None
    dia_mes: Optional[int] = Field(None, ge=1, le=31)
    fecha_inicio: Optional[datetime] = None
    fecha_fin: Optional[datetime] = None
    num_ocurrencias: Optional[int] = Field(None, ge=1)
    hora_inicio: Optional[str] = Field(None, pattern=r"^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$")
    hora_fin: Optional[str] = Field(None, pattern=r"^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$")
    todo_el_dia: Optional[bool] = None
    ubicacion: Optional[str] = Field(None, max_length=300)
    color: Optional[str] = Field(None, max_length=7)
    recordatorio_minutos: Optional[int] = Field(None, ge=0)
    notas: Optional[str] = None
    proyecto_id: Optional[str] = None
    excepciones: Optional[List[str]] = None
    activo: Optional[bool] = None

    @validator('color')
    def validar_color_hex(cls, v):
        """Valida que el color esté en formato hexadecimal"""
        if v and not v.startswith('#'):
            v = f'#{v}'
        if v and len(v) != 7:
            raise ValueError('El color debe estar en formato hexadecimal (#RRGGBB)')
        return v

    @validator('dias_semana')
    def validar_dias_semana(cls, v):
        """Valida que los días de la semana sean válidos"""
        if v:
            for dia in v:
                if dia < 0 or dia > 6:
                    raise ValueError('Los días de la semana deben estar entre 0 (Lunes) y 6 (Domingo)')
        return v


class EventoRecurrenteResponse(EventoRecurrenteBase):
    """Schema para respuesta de evento recurrente"""
    id: str
    fecha_creacion: datetime
    fecha_actualizacion: datetime
    num_ocurrencias_creadas: int = Field(0, description="Número de ocurrencias ya generadas")

    class Config:
        from_attributes = True


class EventoRecurrenteListItem(BaseModel):
    """Schema simplificado para listado de eventos recurrentes"""
    id: str
    titulo: str
    tipo: TipoEvento
    frecuencia: FrecuenciaRecurrencia
    intervalo: int
    fecha_inicio: datetime
    fecha_fin: Optional[datetime]
    activo: bool
    num_ocurrencias_creadas: int

    class Config:
        from_attributes = True
