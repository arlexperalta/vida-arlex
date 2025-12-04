from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import and_, func
from datetime import datetime, timedelta
from typing import Optional
from app.database import get_db
from app.models.objetivo import Objetivo, TipoObjetivo, EstadoObjetivo, PrioridadObjetivo
from app.schemas.objetivos import (
    ObjetivoCreate,
    ObjetivoUpdate,
    ObjetivoResponse,
    ObjetivoList,
    ActualizarProgreso,
    CambiarEstado,
    EstadisticasObjetivos,
    ResumenObjetivos
)

router = APIRouter(prefix="/api/objetivos", tags=["Objetivos"])


# ============================================================================
# CRUD Básico
# ============================================================================

@router.get("/", response_model=ObjetivoList)
async def listar_objetivos(
    tipo: Optional[TipoObjetivo] = None,
    estado: Optional[EstadoObjetivo] = None,
    prioridad: Optional[PrioridadObjetivo] = None,
    archivado: bool = False,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    db: Session = Depends(get_db)
):
    """Lista todos los objetivos con filtros opcionales"""
    query = db.query(Objetivo).filter(Objetivo.archivado == archivado)

    if tipo:
        query = query.filter(Objetivo.tipo == tipo)
    if estado:
        query = query.filter(Objetivo.estado == estado)
    if prioridad:
        query = query.filter(Objetivo.prioridad == prioridad)

    total = query.count()
    objetivos = query.order_by(
        Objetivo.prioridad.desc(),
        Objetivo.fecha_objetivo.asc()
    ).offset(skip).limit(limit).all()

    return ObjetivoList(objetivos=objetivos, total=total)


@router.get("/{objetivo_id}", response_model=ObjetivoResponse)
async def obtener_objetivo(objetivo_id: str, db: Session = Depends(get_db)):
    """Obtiene un objetivo por ID"""
    objetivo = db.query(Objetivo).filter(Objetivo.id == objetivo_id).first()
    if not objetivo:
        raise HTTPException(status_code=404, detail="Objetivo no encontrado")
    return objetivo


@router.post("/", response_model=ObjetivoResponse)
async def crear_objetivo(objetivo: ObjetivoCreate, db: Session = Depends(get_db)):
    """Crea un nuevo objetivo"""
    db_objetivo = Objetivo(**objetivo.model_dump())
    db.add(db_objetivo)
    db.commit()
    db.refresh(db_objetivo)
    return db_objetivo


@router.put("/{objetivo_id}", response_model=ObjetivoResponse)
async def actualizar_objetivo(
    objetivo_id: str,
    objetivo: ObjetivoUpdate,
    db: Session = Depends(get_db)
):
    """Actualiza un objetivo existente"""
    db_objetivo = db.query(Objetivo).filter(Objetivo.id == objetivo_id).first()
    if not db_objetivo:
        raise HTTPException(status_code=404, detail="Objetivo no encontrado")

    # Actualizar solo campos proporcionados
    update_data = objetivo.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_objetivo, field, value)

    db_objetivo.fecha_actualizacion = datetime.utcnow()
    db.commit()
    db.refresh(db_objetivo)
    return db_objetivo


@router.delete("/{objetivo_id}")
async def eliminar_objetivo(objetivo_id: str, db: Session = Depends(get_db)):
    """Elimina (archiva) un objetivo"""
    db_objetivo = db.query(Objetivo).filter(Objetivo.id == objetivo_id).first()
    if not db_objetivo:
        raise HTTPException(status_code=404, detail="Objetivo no encontrado")

    db_objetivo.archivado = True
    db_objetivo.fecha_actualizacion = datetime.utcnow()
    db.commit()

    return {"message": "Objetivo archivado exitosamente"}


# ============================================================================
# Operaciones Especiales
# ============================================================================

@router.patch("/{objetivo_id}/progreso", response_model=ObjetivoResponse)
async def actualizar_progreso(
    objetivo_id: str,
    progreso: ActualizarProgreso,
    db: Session = Depends(get_db)
):
    """Actualiza el progreso de un objetivo"""
    db_objetivo = db.query(Objetivo).filter(Objetivo.id == objetivo_id).first()
    if not db_objetivo:
        raise HTTPException(status_code=404, detail="Objetivo no encontrado")

    db_objetivo.valor_actual = progreso.valor_actual

    # Si se proporciona una nota, agregarla
    if progreso.notas:
        if db_objetivo.notas:
            db_objetivo.notas += f"\n\n[{datetime.utcnow().strftime('%Y-%m-%d %H:%M')}] {progreso.notas}"
        else:
            db_objetivo.notas = f"[{datetime.utcnow().strftime('%Y-%m-%d %H:%M')}] {progreso.notas}"

    # Si alcanzó el objetivo, marcarlo como completado automáticamente
    if db_objetivo.valor_actual >= db_objetivo.valor_objetivo and db_objetivo.estado != EstadoObjetivo.COMPLETADO:
        db_objetivo.estado = EstadoObjetivo.COMPLETADO
        db_objetivo.fecha_completado = datetime.utcnow()

    db_objetivo.fecha_actualizacion = datetime.utcnow()
    db.commit()
    db.refresh(db_objetivo)
    return db_objetivo


@router.patch("/{objetivo_id}/estado", response_model=ObjetivoResponse)
async def cambiar_estado(
    objetivo_id: str,
    estado_data: CambiarEstado,
    db: Session = Depends(get_db)
):
    """Cambia el estado de un objetivo"""
    db_objetivo = db.query(Objetivo).filter(Objetivo.id == objetivo_id).first()
    if not db_objetivo:
        raise HTTPException(status_code=404, detail="Objetivo no encontrado")

    db_objetivo.estado = estado_data.estado

    # Si se marca como completado, establecer fecha
    if estado_data.estado == EstadoObjetivo.COMPLETADO and not db_objetivo.fecha_completado:
        db_objetivo.fecha_completado = datetime.utcnow()
        # Actualizar valor_actual al objetivo si no está ya
        if db_objetivo.valor_actual < db_objetivo.valor_objetivo:
            db_objetivo.valor_actual = db_objetivo.valor_objetivo

    db_objetivo.fecha_actualizacion = datetime.utcnow()
    db.commit()
    db.refresh(db_objetivo)
    return db_objetivo


# ============================================================================
# Estadísticas y Reportes
# ============================================================================

@router.get("/stats/general", response_model=EstadisticasObjetivos)
async def obtener_estadisticas(db: Session = Depends(get_db)):
    """Obtiene estadísticas generales de objetivos"""
    ahora = datetime.utcnow()
    en_7_dias = ahora + timedelta(days=7)

    # Contadores por estado
    total = db.query(func.count(Objetivo.id)).filter(Objetivo.archivado == False).scalar()
    activos = db.query(func.count(Objetivo.id)).filter(
        and_(Objetivo.archivado == False, Objetivo.estado == EstadoObjetivo.ACTIVO)
    ).scalar()
    completados = db.query(func.count(Objetivo.id)).filter(
        and_(Objetivo.archivado == False, Objetivo.estado == EstadoObjetivo.COMPLETADO)
    ).scalar()
    pausados = db.query(func.count(Objetivo.id)).filter(
        and_(Objetivo.archivado == False, Objetivo.estado == EstadoObjetivo.PAUSADO)
    ).scalar()
    cancelados = db.query(func.count(Objetivo.id)).filter(
        and_(Objetivo.archivado == False, Objetivo.estado == EstadoObjetivo.CANCELADO)
    ).scalar()

    # Promedio de progreso (solo objetivos activos)
    objetivos_activos = db.query(Objetivo).filter(
        and_(Objetivo.archivado == False, Objetivo.estado == EstadoObjetivo.ACTIVO)
    ).all()

    if objetivos_activos:
        progreso_total = sum(obj.progreso_porcentaje for obj in objetivos_activos)
        promedio_progreso = progreso_total / len(objetivos_activos)
    else:
        promedio_progreso = 0.0

    # Objetivos por tipo
    objetivos_por_tipo = {}
    for tipo in TipoObjetivo:
        count = db.query(func.count(Objetivo.id)).filter(
            and_(Objetivo.archivado == False, Objetivo.tipo == tipo)
        ).scalar()
        if count > 0:
            objetivos_por_tipo[tipo.value] = count

    # Objetivos próximos a vencer
    proximos_vencer = db.query(func.count(Objetivo.id)).filter(
        and_(
            Objetivo.archivado == False,
            Objetivo.estado == EstadoObjetivo.ACTIVO,
            Objetivo.fecha_objetivo.isnot(None),
            Objetivo.fecha_objetivo <= en_7_dias,
            Objetivo.fecha_objetivo >= ahora
        )
    ).scalar()

    # Objetivos vencidos
    vencidos = db.query(func.count(Objetivo.id)).filter(
        and_(
            Objetivo.archivado == False,
            Objetivo.estado == EstadoObjetivo.ACTIVO,
            Objetivo.fecha_objetivo.isnot(None),
            Objetivo.fecha_objetivo < ahora
        )
    ).scalar()

    return EstadisticasObjetivos(
        total_objetivos=total,
        objetivos_activos=activos,
        objetivos_completados=completados,
        objetivos_pausados=pausados,
        objetivos_cancelados=cancelados,
        promedio_progreso=round(promedio_progreso, 2),
        objetivos_por_tipo=objetivos_por_tipo,
        objetivos_proximos_vencer=proximos_vencer,
        objetivos_vencidos=vencidos
    )


@router.get("/stats/resumen", response_model=ResumenObjetivos)
async def obtener_resumen(db: Session = Depends(get_db)):
    """Obtiene un resumen completo de objetivos"""
    estadisticas = await obtener_estadisticas(db)

    # Objetivos prioritarios (activos, alta prioridad o urgente)
    prioritarios = db.query(Objetivo).filter(
        and_(
            Objetivo.archivado == False,
            Objetivo.estado == EstadoObjetivo.ACTIVO,
            Objetivo.prioridad.in_([PrioridadObjetivo.ALTA, PrioridadObjetivo.URGENTE])
        )
    ).order_by(Objetivo.prioridad.desc()).limit(5).all()

    # Objetivos próximos a completar (>80% de progreso)
    proximos_completar = db.query(Objetivo).filter(
        and_(
            Objetivo.archivado == False,
            Objetivo.estado == EstadoObjetivo.ACTIVO
        )
    ).all()
    proximos_completar = [obj for obj in proximos_completar if obj.progreso_porcentaje >= 80]
    proximos_completar = sorted(proximos_completar, key=lambda x: x.progreso_porcentaje, reverse=True)[:5]

    # Objetivos que requieren atención (vencidos o próximos a vencer con progreso <50%)
    ahora = datetime.utcnow()
    en_7_dias = ahora + timedelta(days=7)
    requieren_atencion = db.query(Objetivo).filter(
        and_(
            Objetivo.archivado == False,
            Objetivo.estado == EstadoObjetivo.ACTIVO,
            Objetivo.fecha_objetivo.isnot(None),
            Objetivo.fecha_objetivo <= en_7_dias
        )
    ).all()
    requieren_atencion = [obj for obj in requieren_atencion if obj.progreso_porcentaje < 50]
    requieren_atencion = sorted(requieren_atencion, key=lambda x: x.fecha_objetivo)[:5]

    return ResumenObjetivos(
        estadisticas=estadisticas,
        objetivos_prioritarios=prioritarios,
        objetivos_proximos_completar=proximos_completar,
        objetivos_requieren_atencion=requieren_atencion
    )


# ============================================================================
# Health Check
# ============================================================================

@router.get("/health/check")
async def health_check():
    """Health check para el módulo de objetivos"""
    return {"status": "healthy", "module": "objetivos"}
