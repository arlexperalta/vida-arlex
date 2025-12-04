"""
Schemas de Pydantic para el módulo de Hábitos

Define la estructura de datos para hábitos y registros.
"""
from datetime import datetime, date
from typing import Optional, List
from pydantic import BaseModel, Field, validator
from app.models.habito import FrecuenciaHabito, CategoriaHabito


# ============================================================================
# Schemas de Hábito
# ============================================================================

class HabitoBase(BaseModel):
    """Schema base para hábito"""
    nombre: str = Field(..., min_length=1, max_length=200, description="Nombre del hábito")
    descripcion: Optional[str] = Field(None, description="Descripción detallada")
    categoria: CategoriaHabito = Field(default=CategoriaHabito.OTRO, description="Categoría del hábito")
    frecuencia: FrecuenciaHabito = Field(default=FrecuenciaHabito.DIARIA, description="Frecuencia del hábito")
    meta_dias_semana: Optional[int] = Field(None, ge=1, le=7, description="Meta de días por semana")
    meta_dias_mes: Optional[int] = Field(None, ge=1, le=31, description="Meta de días por mes")
    dias_semana: Optional[List[int]] = Field(None, description="Días de la semana (0-6)")
    recordatorio_hora: Optional[str] = Field(None, pattern=r"^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$")
    icono: Optional[str] = Field(default="✓", max_length=10)
    color: Optional[str] = Field(default="#3b82f6", max_length=7)
    fecha_inicio: date = Field(default_factory=date.today)
    fecha_fin: Optional[date] = None
    activo: bool = Field(default=True)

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


class HabitoCreate(HabitoBase):
    """Schema para crear un nuevo hábito"""
    pass


class HabitoUpdate(BaseModel):
    """Schema para actualizar un hábito"""
    nombre: Optional[str] = Field(None, min_length=1, max_length=200)
    descripcion: Optional[str] = None
    categoria: Optional[CategoriaHabito] = None
    frecuencia: Optional[FrecuenciaHabito] = None
    meta_dias_semana: Optional[int] = Field(None, ge=1, le=7)
    meta_dias_mes: Optional[int] = Field(None, ge=1, le=31)
    dias_semana: Optional[List[int]] = None
    recordatorio_hora: Optional[str] = Field(None, pattern=r"^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$")
    icono: Optional[str] = Field(None, max_length=10)
    color: Optional[str] = Field(None, max_length=7)
    fecha_fin: Optional[date] = None
    activo: Optional[bool] = None
    archivado: Optional[bool] = None


class HabitoResponse(HabitoBase):
    """Schema para respuesta de hábito"""
    id: str
    racha_actual: int
    racha_maxima: int
    total_completados: int
    archivado: bool
    fecha_creacion: datetime
    fecha_actualizacion: datetime

    class Config:
        from_attributes = True


class HabitoListItem(BaseModel):
    """Schema simplificado para listado de hábitos"""
    id: str
    nombre: str
    categoria: CategoriaHabito
    frecuencia: FrecuenciaHabito
    icono: Optional[str]
    color: Optional[str]
    racha_actual: int
    total_completados: int
    activo: bool
    archivado: bool

    class Config:
        from_attributes = True


class HabitosListResponse(BaseModel):
    """Schema para respuesta de lista de hábitos"""
    total: int
    habitos: List[HabitoListItem]


# ============================================================================
# Schemas de Registro de Hábito
# ============================================================================

class RegistroHabitoBase(BaseModel):
    """Schema base para registro de hábito"""
    habito_id: str
    fecha: date
    completado: bool = Field(default=True)
    notas: Optional[str] = None
    calificacion: Optional[int] = Field(None, ge=1, le=5, description="Calificación 1-5")


class RegistroHabitoCreate(RegistroHabitoBase):
    """Schema para crear un nuevo registro"""
    pass


class RegistroHabitoUpdate(BaseModel):
    """Schema para actualizar un registro"""
    completado: Optional[bool] = None
    notas: Optional[str] = None
    calificacion: Optional[int] = Field(None, ge=1, le=5)


class RegistroHabitoResponse(RegistroHabitoBase):
    """Schema para respuesta de registro"""
    id: str
    fecha_creacion: datetime
    fecha_actualizacion: datetime

    class Config:
        from_attributes = True


# ============================================================================
# Schemas de Estadísticas
# ============================================================================

class EstadisticasHabito(BaseModel):
    """Schema para estadísticas de un hábito"""
    habito_id: str
    nombre: str
    racha_actual: int
    racha_maxima: int
    total_completados: int
    total_dias: int
    tasa_cumplimiento: float  # Porcentaje
    dias_desde_inicio: int
    ultimo_completado: Optional[date]


class EstadisticasGenerales(BaseModel):
    """Schema para estadísticas generales de hábitos"""
    total_habitos: int
    habitos_activos: int
    habitos_completados_hoy: int
    racha_promedio: float
    mejor_racha: Optional[EstadisticasHabito]
    habitos_por_categoria: dict


class CalendarioHabitos(BaseModel):
    """Schema para calendario de hábitos de un mes"""
    mes: int
    año: int
    habitos: List[HabitoListItem]
    registros: dict  # {fecha: {habito_id: completado}}
