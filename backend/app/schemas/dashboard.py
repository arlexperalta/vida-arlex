from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime


class EventSummary(BaseModel):
    """Resumen de un evento próximo"""
    id: str
    titulo: str
    fecha_inicio: datetime
    tipo: str
    tiempo_hasta: str  # "en 1 hora", "en 30 minutos"


class TaskSummary(BaseModel):
    """Resumen de una tarea prioritaria"""
    id: str
    nombre: str
    prioridad: str
    proyecto: Optional[str] = None


class MetricasDia(BaseModel):
    """Métricas del día actual"""
    eventos_hoy: int
    balance_usd: float
    balance_bs: float
    habitos_completados: int
    habitos_totales: int
    tareas_prioritarias: int


class MetricasSemana(BaseModel):
    """Métricas semanales"""
    productividad: int  # porcentaje 0-100
    promedio_sueno: float  # horas
    dias_ejercicio: int
    gastos_totales: float
    tiempo_lectura: int  # minutos
    progreso_objetivos: int  # porcentaje 0-100


class ObjetivoProgreso(BaseModel):
    """Progreso de un objetivo clave"""
    id: str
    titulo: str
    progreso: int  # 0-100
    valor_actual: float
    valor_objetivo: float
    emoji: str


class InsightIA(BaseModel):
    """Insight generado por IA"""
    tipo: str  # "sugerencia", "alerta", "felicitacion"
    emoji: str
    mensaje: str


class DashboardSummary(BaseModel):
    """Resumen completo del dashboard"""
    # Información general
    nombre_usuario: str
    fecha_actual: datetime
    dia_semana: str
    ubicacion: str
    clima: Optional[str] = None
    temperatura: Optional[str] = None

    # Resumen del día
    metricas_dia: MetricasDia

    # Próximo evento
    proximo_evento: Optional[EventSummary] = None

    # Tareas prioritarias
    tareas_prioritarias: List[TaskSummary]

    # Métricas semanales
    metricas_semana: MetricasSemana

    # Insights de IA
    insights_ia: List[InsightIA]

    # Progreso de objetivos clave
    objetivos_clave: List[ObjetivoProgreso]

    class Config:
        json_schema_extra = {
            "example": {
                "nombre_usuario": "Arlex",
                "fecha_actual": "2025-11-30T16:00:00",
                "dia_semana": "Sábado",
                "ubicacion": "Chicago, Illinois",
                "clima": "Nublado",
                "temperatura": "18°C",
                "metricas_dia": {
                    "eventos_hoy": 3,
                    "balance_usd": 2450,
                    "balance_bs": 89415,
                    "habitos_completados": 5,
                    "habitos_totales": 8,
                    "tareas_prioritarias": 3
                }
            }
        }
