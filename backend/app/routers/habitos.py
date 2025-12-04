"""
Router de Hábitos

Endpoints para gestionar hábitos y tracking de rutinas diarias.
"""
from datetime import datetime, date, timedelta
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import func, and_, extract

from app.database import get_db
from app.models.habito import Habito, RegistroHabito, FrecuenciaHabito, CategoriaHabito
from app.schemas.habitos import (
    HabitoCreate,
    HabitoUpdate,
    HabitoResponse,
    HabitoListItem,
    HabitosListResponse,
    RegistroHabitoCreate,
    RegistroHabitoUpdate,
    RegistroHabitoResponse,
    EstadisticasHabito,
    EstadisticasGenerales,
    CalendarioHabitos
)
import json

router = APIRouter(prefix="/api/habitos", tags=["hábitos"])


# ============================================================================
# Helpers
# ============================================================================

def actualizar_racha(habito: Habito, db: Session):
    """Actualiza la racha actual de un hábito basado en registros"""
    hoy = date.today()
    racha = 0

    # Contar días consecutivos hacia atrás desde hoy
    fecha_actual = hoy
    while True:
        registro = db.query(RegistroHabito).filter(
            and_(
                RegistroHabito.habito_id == habito.id,
                RegistroHabito.fecha == fecha_actual,
                RegistroHabito.completado == True
            )
        ).first()

        if registro:
            racha += 1
            fecha_actual -= timedelta(days=1)
        else:
            break

    habito.racha_actual = racha
    if racha > habito.racha_maxima:
        habito.racha_maxima = racha

    db.commit()


# ============================================================================
# Endpoints de Hábitos
# ============================================================================

@router.get("/", response_model=HabitosListResponse)
def listar_habitos(
    categoria: Optional[CategoriaHabito] = Query(None),
    activo: Optional[bool] = Query(None),
    archivado: bool = Query(False),
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db)
):
    """Lista todos los hábitos con filtros opcionales"""
    query = db.query(Habito)

    if categoria:
        query = query.filter(Habito.categoria == categoria)
    if activo is not None:
        query = query.filter(Habito.activo == activo)
    query = query.filter(Habito.archivado == archivado)

    query = query.order_by(Habito.fecha_creacion.desc())

    total = query.count()
    habitos = query.offset(offset).limit(limit).all()

    return HabitosListResponse(
        total=total,
        habitos=[HabitoListItem.model_validate(h) for h in habitos]
    )


@router.get("/{habito_id}", response_model=HabitoResponse)
def obtener_habito(habito_id: str, db: Session = Depends(get_db)):
    """Obtiene un hábito por ID"""
    habito = db.query(Habito).filter(Habito.id == habito_id).first()
    if not habito:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Hábito no encontrado"
        )
    return HabitoResponse.model_validate(habito)


@router.post("/", response_model=HabitoResponse, status_code=status.HTTP_201_CREATED)
def crear_habito(habito_data: HabitoCreate, db: Session = Depends(get_db)):
    """Crea un nuevo hábito"""
    # Preparar datos
    habito_dict = habito_data.model_dump()

    # Convertir dias_semana a JSON string si existe
    if habito_dict.get('dias_semana'):
        habito_dict['dias_semana'] = json.dumps(habito_dict['dias_semana'])

    nuevo_habito = Habito(**habito_dict)
    db.add(nuevo_habito)
    db.commit()
    db.refresh(nuevo_habito)

    return HabitoResponse.model_validate(nuevo_habito)


@router.put("/{habito_id}", response_model=HabitoResponse)
def actualizar_habito(
    habito_id: str,
    habito_data: HabitoUpdate,
    db: Session = Depends(get_db)
):
    """Actualiza un hábito existente"""
    habito = db.query(Habito).filter(Habito.id == habito_id).first()
    if not habito:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Hábito no encontrado"
        )

    update_data = habito_data.model_dump(exclude_unset=True)

    # Convertir dias_semana a JSON string si existe
    if 'dias_semana' in update_data and update_data['dias_semana'] is not None:
        update_data['dias_semana'] = json.dumps(update_data['dias_semana'])

    for field, value in update_data.items():
        setattr(habito, field, value)

    habito.fecha_actualizacion = datetime.utcnow()
    db.commit()
    db.refresh(habito)

    return HabitoResponse.model_validate(habito)


@router.delete("/{habito_id}", status_code=status.HTTP_204_NO_CONTENT)
def eliminar_habito(habito_id: str, db: Session = Depends(get_db)):
    """Elimina un hábito (soft delete - lo archiva)"""
    habito = db.query(Habito).filter(Habito.id == habito_id).first()
    if not habito:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Hábito no encontrado"
        )

    habito.archivado = True
    habito.activo = False
    db.commit()
    return None


# ============================================================================
# Endpoints de Registros
# ============================================================================

@router.post("/{habito_id}/completar")
def marcar_habito(
    habito_id: str,
    fecha: date = Query(default_factory=date.today),
    completado: bool = Query(True),
    notas: Optional[str] = Query(None),
    calificacion: Optional[int] = Query(None, ge=1, le=5),
    db: Session = Depends(get_db)
):
    """Marca un hábito como completado/no completado para una fecha"""
    habito = db.query(Habito).filter(Habito.id == habito_id).first()
    if not habito:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Hábito no encontrado"
        )

    # Buscar registro existente
    registro = db.query(RegistroHabito).filter(
        and_(
            RegistroHabito.habito_id == habito_id,
            RegistroHabito.fecha == fecha
        )
    ).first()

    if registro:
        # Actualizar registro existente
        registro.completado = completado
        if notas is not None:
            registro.notas = notas
        if calificacion is not None:
            registro.calificacion = calificacion
        registro.fecha_actualizacion = datetime.utcnow()
    else:
        # Crear nuevo registro
        registro = RegistroHabito(
            habito_id=habito_id,
            fecha=fecha,
            completado=completado,
            notas=notas,
            calificacion=calificacion
        )
        db.add(registro)

    # Actualizar contador total
    if completado:
        habito.total_completados = db.query(func.count(RegistroHabito.id)).filter(
            and_(
                RegistroHabito.habito_id == habito_id,
                RegistroHabito.completado == True
            )
        ).scalar() + (0 if registro.id else 1)

    db.commit()

    # Actualizar racha
    actualizar_racha(habito, db)

    return {
        "mensaje": f"Hábito {'completado' if completado else 'marcado como no completado'}",
        "racha_actual": habito.racha_actual,
        "racha_maxima": habito.racha_maxima
    }


@router.get("/{habito_id}/registros")
def obtener_registros(
    habito_id: str,
    fecha_inicio: Optional[date] = Query(None),
    fecha_fin: Optional[date] = Query(None),
    db: Session = Depends(get_db)
):
    """Obtiene los registros de un hábito en un rango de fechas"""
    query = db.query(RegistroHabito).filter(RegistroHabito.habito_id == habito_id)

    if fecha_inicio:
        query = query.filter(RegistroHabito.fecha >= fecha_inicio)
    if fecha_fin:
        query = query.filter(RegistroHabito.fecha <= fecha_fin)

    registros = query.order_by(RegistroHabito.fecha.desc()).all()

    return {
        "total": len(registros),
        "registros": [RegistroHabitoResponse.model_validate(r) for r in registros]
    }


# ============================================================================
# Endpoints de Estadísticas
# ============================================================================

@router.get("/stats/general", response_model=EstadisticasGenerales)
def obtener_estadisticas_generales(db: Session = Depends(get_db)):
    """Obtiene estadísticas generales de todos los hábitos"""
    hoy = date.today()

    total_habitos = db.query(func.count(Habito.id)).filter(
        Habito.archivado == False
    ).scalar()

    habitos_activos = db.query(func.count(Habito.id)).filter(
        and_(
            Habito.activo == True,
            Habito.archivado == False
        )
    ).scalar()

    # Contar hábitos completados hoy
    habitos_completados_hoy = db.query(func.count(RegistroHabito.id)).filter(
        and_(
            RegistroHabito.fecha == hoy,
            RegistroHabito.completado == True
        )
    ).scalar()

    # Racha promedio
    habitos = db.query(Habito).filter(Habito.archivado == False).all()
    racha_promedio = sum(h.racha_actual for h in habitos) / len(habitos) if habitos else 0

    # Mejor racha
    mejor_habito = max(habitos, key=lambda h: h.racha_maxima) if habitos else None
    mejor_racha = None
    if mejor_habito:
        dias_desde_inicio = (hoy - mejor_habito.fecha_inicio).days + 1
        tasa = (mejor_habito.total_completados / dias_desde_inicio * 100) if dias_desde_inicio > 0 else 0
        mejor_racha = EstadisticasHabito(
            habito_id=mejor_habito.id,
            nombre=mejor_habito.nombre,
            racha_actual=mejor_habito.racha_actual,
            racha_maxima=mejor_habito.racha_maxima,
            total_completados=mejor_habito.total_completados,
            total_dias=dias_desde_inicio,
            tasa_cumplimiento=round(tasa, 2),
            dias_desde_inicio=dias_desde_inicio,
            ultimo_completado=db.query(RegistroHabito.fecha).filter(
                and_(
                    RegistroHabito.habito_id == mejor_habito.id,
                    RegistroHabito.completado == True
                )
            ).order_by(RegistroHabito.fecha.desc()).first()[0] if db.query(RegistroHabito).filter(
                RegistroHabito.habito_id == mejor_habito.id
            ).first() else None
        )

    # Hábitos por categoría
    habitos_por_categoria = {}
    for categoria in CategoriaHabito:
        count = db.query(func.count(Habito.id)).filter(
            and_(
                Habito.categoria == categoria,
                Habito.archivado == False
            )
        ).scalar()
        habitos_por_categoria[categoria.value] = count

    return EstadisticasGenerales(
        total_habitos=total_habitos,
        habitos_activos=habitos_activos,
        habitos_completados_hoy=habitos_completados_hoy,
        racha_promedio=round(racha_promedio, 2),
        mejor_racha=mejor_racha,
        habitos_por_categoria=habitos_por_categoria
    )


@router.get("/stats/calendario/{year}/{month}")
def obtener_calendario_mes(
    year: int,
    month: int,
    db: Session = Depends(get_db)
):
    """Obtiene el calendario de hábitos de un mes"""
    # Obtener hábitos activos
    habitos = db.query(Habito).filter(
        and_(
            Habito.activo == True,
            Habito.archivado == False
        )
    ).all()

    # Obtener registros del mes
    primer_dia = date(year, month, 1)
    if month == 12:
        ultimo_dia = date(year + 1, 1, 1) - timedelta(days=1)
    else:
        ultimo_dia = date(year, month + 1, 1) - timedelta(days=1)

    registros = db.query(RegistroHabito).filter(
        and_(
            RegistroHabito.fecha >= primer_dia,
            RegistroHabito.fecha <= ultimo_dia
        )
    ).all()

    # Organizar registros por fecha
    registros_dict = {}
    for registro in registros:
        fecha_str = registro.fecha.isoformat()
        if fecha_str not in registros_dict:
            registros_dict[fecha_str] = {}
        registros_dict[fecha_str][registro.habito_id] = registro.completado

    return CalendarioHabitos(
        mes=month,
        año=year,
        habitos=[HabitoListItem.model_validate(h) for h in habitos],
        registros=registros_dict
    )


@router.get("/health", status_code=status.HTTP_200_OK)
def health_check():
    """Health check del módulo de hábitos"""
    return {
        "status": "healthy",
        "module": "habitos",
        "timestamp": datetime.utcnow().isoformat()
    }
