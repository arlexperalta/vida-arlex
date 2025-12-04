from pydantic import BaseModel, Field, ConfigDict
from datetime import datetime
from typing import Optional
from app.models.objetivo import TipoObjetivo, EstadoObjetivo, PrioridadObjetivo, UnidadMedida


# ============================================================================
# Schemas Base
# ============================================================================

class ObjetivoBase(BaseModel):
    """Schema base para objetivos"""
    titulo: str = Field(..., min_length=1, max_length=200)
    descripcion: Optional[str] = None
    tipo: TipoObjetivo = TipoObjetivo.PERSONAL

    valor_actual: float = Field(0.0, ge=0)
    valor_objetivo: float = Field(..., gt=0)
    unidad_medida: UnidadMedida = UnidadMedida.NUMERO

    estado: EstadoObjetivo = EstadoObjetivo.ACTIVO
    prioridad: PrioridadObjetivo = PrioridadObjetivo.MEDIA

    fecha_inicio: Optional[datetime] = None
    fecha_objetivo: Optional[datetime] = None

    icono: Optional[str] = Field(None, max_length=10)
    color: Optional[str] = Field(None, max_length=20)

    notas: Optional[str] = None
    recordatorio_activo: bool = False
    frecuencia_recordatorio: Optional[str] = None


class ObjetivoCreate(ObjetivoBase):
    """Schema para crear un objetivo"""
    pass


class ObjetivoUpdate(BaseModel):
    """Schema para actualizar un objetivo"""
    titulo: Optional[str] = Field(None, min_length=1, max_length=200)
    descripcion: Optional[str] = None
    tipo: Optional[TipoObjetivo] = None

    valor_actual: Optional[float] = Field(None, ge=0)
    valor_objetivo: Optional[float] = Field(None, gt=0)
    unidad_medida: Optional[UnidadMedida] = None

    estado: Optional[EstadoObjetivo] = None
    prioridad: Optional[PrioridadObjetivo] = None

    fecha_inicio: Optional[datetime] = None
    fecha_objetivo: Optional[datetime] = None

    icono: Optional[str] = Field(None, max_length=10)
    color: Optional[str] = Field(None, max_length=20)

    notas: Optional[str] = None
    recordatorio_activo: Optional[bool] = None
    frecuencia_recordatorio: Optional[str] = None
    archivado: Optional[bool] = None


class ObjetivoResponse(ObjetivoBase):
    """Schema de respuesta para un objetivo"""
    model_config = ConfigDict(from_attributes=True)

    id: str
    fecha_completado: Optional[datetime] = None
    fecha_creacion: datetime
    fecha_actualizacion: datetime
    archivado: bool

    # Propiedades computadas
    progreso_porcentaje: float
    dias_restantes: Optional[int]
    esta_vencido: bool


class ObjetivoList(BaseModel):
    """Schema para listado de objetivos"""
    objetivos: list[ObjetivoResponse]
    total: int


# ============================================================================
# Schemas de Operaciones
# ============================================================================

class ActualizarProgreso(BaseModel):
    """Schema para actualizar progreso de un objetivo"""
    valor_actual: float = Field(..., ge=0)
    notas: Optional[str] = None


class CambiarEstado(BaseModel):
    """Schema para cambiar estado de un objetivo"""
    estado: EstadoObjetivo


# ============================================================================
# Schemas de Estadísticas
# ============================================================================

class EstadisticasObjetivos(BaseModel):
    """Estadísticas generales de objetivos"""
    total_objetivos: int
    objetivos_activos: int
    objetivos_completados: int
    objetivos_pausados: int
    objetivos_cancelados: int

    promedio_progreso: float
    objetivos_por_tipo: dict[str, int]
    objetivos_proximos_vencer: int  # Próximos 7 días
    objetivos_vencidos: int


class ObjetivoPorTipo(BaseModel):
    """Objetivos agrupados por tipo"""
    tipo: TipoObjetivo
    cantidad: int
    progreso_promedio: float


class ProgresoDiario(BaseModel):
    """Progreso de un día específico"""
    fecha: datetime
    objetivos_actualizados: int
    progreso_total: float


class ResumenObjetivos(BaseModel):
    """Resumen completo de objetivos"""
    estadisticas: EstadisticasObjetivos
    objetivos_prioritarios: list[ObjetivoResponse]
    objetivos_proximos_completar: list[ObjetivoResponse]
    objetivos_requieren_atencion: list[ObjetivoResponse]
