"""
Router de Calendario

Endpoints para gestionar eventos, citas y time blocking.
"""
from datetime import datetime, timedelta
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Path, status
from sqlalchemy.orm import Session
from sqlalchemy import func, and_, or_

from app.database import get_db
from app.models.evento import Evento, TipoEvento, EventoRecurrente, FrecuenciaRecurrencia
from app.schemas.calendario import (
    EventoCreate,
    EventoUpdate,
    EventoResponse,
    EventoListItem,
    EventosListResponse,
    EventoCompletar,
    EstadisticasCalendario,
    EventoRecurrenteCreate,
    EventoRecurrenteUpdate,
    EventoRecurrenteResponse,
    EventoRecurrenteListItem
)
import json
from dateutil.rrule import rrule, DAILY, WEEKLY, MONTHLY, YEARLY
from dateutil.relativedelta import relativedelta

router = APIRouter(prefix="/api/calendario", tags=["calendario"])


# ============================================================================
# Endpoints de utilidad
# ============================================================================

@router.get("/health", status_code=status.HTTP_200_OK)
def health_check():
    """
    Health check del módulo de calendario
    """
    return {
        "status": "healthy",
        "module": "calendario",
        "timestamp": datetime.utcnow().isoformat()
    }


# ============================================================================
# Endpoints CRUD
# ============================================================================

@router.get("/", response_model=EventosListResponse)
def listar_eventos(
    fecha_inicio: Optional[datetime] = Query(None, description="Filtrar desde esta fecha"),
    fecha_fin: Optional[datetime] = Query(None, description="Filtrar hasta esta fecha"),
    tipo: Optional[TipoEvento] = Query(None, description="Filtrar por tipo de evento"),
    solo_pendientes: bool = Query(False, description="Solo eventos no completados"),
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db)
):
    """
    Lista eventos con filtros opcionales
    """
    query = db.query(Evento)

    # Aplicar filtros
    if fecha_inicio:
        query = query.filter(Evento.fecha_inicio >= fecha_inicio)
    if fecha_fin:
        query = query.filter(Evento.fecha_fin <= fecha_fin)
    if tipo:
        query = query.filter(Evento.tipo == tipo)
    if solo_pendientes:
        query = query.filter(Evento.completado == False)

    # Ordenar por fecha de inicio
    query = query.order_by(Evento.fecha_inicio.asc())

    # Contar total
    total = query.count()

    # Aplicar paginación
    eventos = query.offset(offset).limit(limit).all()

    return EventosListResponse(
        total=total,
        eventos=[EventoListItem.model_validate(evento) for evento in eventos]
    )


@router.get("/mes/{year}/{month}", response_model=EventosListResponse)
def obtener_eventos_mes(
    year: int = Path(..., ge=2020, le=2100),
    month: int = Path(..., ge=1, le=12),
    db: Session = Depends(get_db)
):
    """
    Obtiene todos los eventos de un mes específico
    """
    # Calcular primer y último día del mes
    fecha_inicio = datetime(year, month, 1)
    if month == 12:
        fecha_fin = datetime(year + 1, 1, 1)
    else:
        fecha_fin = datetime(year, month + 1, 1)

    eventos = db.query(Evento).filter(
        and_(
            Evento.fecha_inicio >= fecha_inicio,
            Evento.fecha_inicio < fecha_fin
        )
    ).order_by(Evento.fecha_inicio.asc()).all()

    return EventosListResponse(
        total=len(eventos),
        eventos=[EventoListItem.model_validate(evento) for evento in eventos]
    )


@router.get("/semana/{year}/{week}", response_model=EventosListResponse)
def obtener_eventos_semana(
    year: int = Path(..., ge=2020, le=2100),
    week: int = Path(..., ge=1, le=53),
    db: Session = Depends(get_db)
):
    """
    Obtiene todos los eventos de una semana específica
    """
    # Calcular primer día de la semana (lunes)
    jan_4 = datetime(year, 1, 4)
    year_start = jan_4 - timedelta(days=jan_4.weekday())
    fecha_inicio = year_start + timedelta(weeks=week - 1)
    fecha_fin = fecha_inicio + timedelta(days=7)

    eventos = db.query(Evento).filter(
        and_(
            Evento.fecha_inicio >= fecha_inicio,
            Evento.fecha_inicio < fecha_fin
        )
    ).order_by(Evento.fecha_inicio.asc()).all()

    return EventosListResponse(
        total=len(eventos),
        eventos=[EventoListItem.model_validate(evento) for evento in eventos]
    )


@router.get("/hoy", response_model=EventosListResponse)
def obtener_eventos_hoy(db: Session = Depends(get_db)):
    """
    Obtiene los eventos de hoy
    """
    hoy = datetime.now().date()
    fecha_inicio = datetime.combine(hoy, datetime.min.time())
    fecha_fin = datetime.combine(hoy, datetime.max.time())

    eventos = db.query(Evento).filter(
        and_(
            Evento.fecha_inicio >= fecha_inicio,
            Evento.fecha_inicio <= fecha_fin
        )
    ).order_by(Evento.fecha_inicio.asc()).all()

    return EventosListResponse(
        total=len(eventos),
        eventos=[EventoListItem.model_validate(evento) for evento in eventos]
    )


@router.get("/proximos", response_model=EventosListResponse)
def obtener_proximos_eventos(
    dias: int = Query(7, ge=1, le=30, description="Número de días hacia adelante"),
    limit: int = Query(10, ge=1, le=50),
    db: Session = Depends(get_db)
):
    """
    Obtiene los próximos eventos (no completados)
    """
    ahora = datetime.now()
    fecha_fin = ahora + timedelta(days=dias)

    eventos = db.query(Evento).filter(
        and_(
            Evento.fecha_inicio >= ahora,
            Evento.fecha_inicio <= fecha_fin,
            Evento.completado == False
        )
    ).order_by(Evento.fecha_inicio.asc()).limit(limit).all()

    return EventosListResponse(
        total=len(eventos),
        eventos=[EventoListItem.model_validate(evento) for evento in eventos]
    )


@router.get("/stats", response_model=EstadisticasCalendario)
def obtener_estadisticas(db: Session = Depends(get_db)):
    """
    Obtiene estadísticas del calendario
    """
    ahora = datetime.now()
    hoy = ahora.date()
    inicio_semana = hoy - timedelta(days=hoy.weekday())
    fin_semana = inicio_semana + timedelta(days=7)
    inicio_mes = datetime(ahora.year, ahora.month, 1)
    if ahora.month == 12:
        fin_mes = datetime(ahora.year + 1, 1, 1)
    else:
        fin_mes = datetime(ahora.year, ahora.month + 1, 1)

    # Contar eventos
    total_eventos = db.query(func.count(Evento.id)).scalar()

    eventos_hoy = db.query(func.count(Evento.id)).filter(
        and_(
            Evento.fecha_inicio >= datetime.combine(hoy, datetime.min.time()),
            Evento.fecha_inicio <= datetime.combine(hoy, datetime.max.time())
        )
    ).scalar()

    eventos_semana = db.query(func.count(Evento.id)).filter(
        and_(
            Evento.fecha_inicio >= inicio_semana,
            Evento.fecha_inicio < fin_semana
        )
    ).scalar()

    eventos_mes = db.query(func.count(Evento.id)).filter(
        and_(
            Evento.fecha_inicio >= inicio_mes,
            Evento.fecha_inicio < fin_mes
        )
    ).scalar()

    eventos_completados = db.query(func.count(Evento.id)).filter(
        Evento.completado == True
    ).scalar()

    eventos_pendientes = total_eventos - eventos_completados

    # Próximos eventos
    proximos = db.query(Evento).filter(
        and_(
            Evento.fecha_inicio >= ahora,
            Evento.completado == False
        )
    ).order_by(Evento.fecha_inicio.asc()).limit(5).all()

    # Eventos por tipo
    eventos_por_tipo = {}
    for tipo in TipoEvento:
        count = db.query(func.count(Evento.id)).filter(Evento.tipo == tipo).scalar()
        eventos_por_tipo[tipo.value] = count

    return EstadisticasCalendario(
        total_eventos=total_eventos,
        eventos_hoy=eventos_hoy,
        eventos_semana=eventos_semana,
        eventos_mes=eventos_mes,
        eventos_completados=eventos_completados,
        eventos_pendientes=eventos_pendientes,
        proximos_eventos=[EventoListItem.model_validate(e) for e in proximos],
        eventos_por_tipo=eventos_por_tipo
    )


# ============================================================================
# Endpoints de Eventos Recurrentes (ANTES de /{evento_id} para evitar conflictos)
# ============================================================================

@router.get("/recurrentes", response_model=list[EventoRecurrenteListItem])
def listar_eventos_recurrentes(
    activo: Optional[bool] = Query(None, description="Filtrar por activo/inactivo"),
    tipo: Optional[TipoEvento] = Query(None, description="Filtrar por tipo"),
    db: Session = Depends(get_db)
):
    """
    Lista todos los eventos recurrentes
    """
    query = db.query(EventoRecurrente)

    if activo is not None:
        query = query.filter(EventoRecurrente.activo == activo)
    if tipo:
        query = query.filter(EventoRecurrente.tipo == tipo)

    recurrentes = query.order_by(EventoRecurrente.fecha_inicio.desc()).all()

    # Construir lista items manualmente
    return [
        EventoRecurrenteListItem(
            id=rec.id,
            titulo=rec.titulo,
            tipo=rec.tipo,
            frecuencia=rec.frecuencia,
            intervalo=rec.intervalo,
            fecha_inicio=rec.fecha_inicio,
            fecha_fin=rec.fecha_fin,
            activo=rec.activo,
            num_ocurrencias_creadas=len(rec.ocurrencias) if rec.ocurrencias else 0
        )
        for rec in recurrentes
    ]


@router.get("/recurrentes/{recurrente_id}", response_model=EventoRecurrenteResponse)
def obtener_evento_recurrente(recurrente_id: str, db: Session = Depends(get_db)):
    """
    Obtiene un evento recurrente por ID
    """
    recurrente = db.query(EventoRecurrente).filter(EventoRecurrente.id == recurrente_id).first()
    if not recurrente:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Evento recurrente no encontrado"
        )

    # Usar to_dict() que ya parsea los JSON strings
    return EventoRecurrenteResponse(**recurrente.to_dict())


@router.post("/recurrentes", response_model=EventoRecurrenteResponse, status_code=status.HTTP_201_CREATED)
def crear_evento_recurrente(evento: EventoRecurrenteCreate, db: Session = Depends(get_db)):
    """
    Crea un nuevo evento recurrente
    """
    # Crear dict para BD (con JSON strings)
    evento_data = evento.model_dump()
    db_data = evento_data.copy()

    if db_data.get('dias_semana'):
        db_data['dias_semana'] = json.dumps(db_data['dias_semana'])
    if db_data.get('excepciones'):
        db_data['excepciones'] = json.dumps(db_data['excepciones'])

    nuevo_recurrente = EventoRecurrente(**db_data)
    db.add(nuevo_recurrente)
    db.commit()
    db.refresh(nuevo_recurrente)

    # Crear response con datos originales (listas intactas)
    response_data = {
        **evento_data,  # Datos originales sin modificar
        "id": nuevo_recurrente.id,
        "fecha_creacion": nuevo_recurrente.fecha_creacion,
        "fecha_actualizacion": nuevo_recurrente.fecha_actualizacion,
        "num_ocurrencias_creadas": 0
    }
    return EventoRecurrenteResponse(**response_data)


@router.put("/recurrentes/{recurrente_id}", response_model=EventoRecurrenteResponse)
def actualizar_evento_recurrente(
    recurrente_id: str,
    evento_data: EventoRecurrenteUpdate,
    db: Session = Depends(get_db)
):
    """
    Actualiza un evento recurrente existente
    """
    recurrente = db.query(EventoRecurrente).filter(EventoRecurrente.id == recurrente_id).first()
    if not recurrente:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Evento recurrente no encontrado"
        )

    # Actualizar solo los campos proporcionados
    update_data = evento_data.model_dump(exclude_unset=True)

    # Convertir listas a JSON strings
    if 'dias_semana' in update_data and update_data['dias_semana'] is not None:
        update_data['dias_semana'] = json.dumps(update_data['dias_semana'])
    if 'excepciones' in update_data and update_data['excepciones'] is not None:
        update_data['excepciones'] = json.dumps(update_data['excepciones'])

    for field, value in update_data.items():
        setattr(recurrente, field, value)

    recurrente.fecha_actualizacion = datetime.utcnow()
    db.commit()
    db.refresh(recurrente)

    # Usar to_dict() que ya parsea los JSON strings
    return EventoRecurrenteResponse(**recurrente.to_dict())


@router.delete("/recurrentes/{recurrente_id}", status_code=status.HTTP_204_NO_CONTENT)
def eliminar_evento_recurrente(
    recurrente_id: str,
    eliminar_ocurrencias: bool = Query(False, description="También eliminar todas las ocurrencias generadas"),
    db: Session = Depends(get_db)
):
    """
    Elimina un evento recurrente
    """
    recurrente = db.query(EventoRecurrente).filter(EventoRecurrente.id == recurrente_id).first()
    if not recurrente:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Evento recurrente no encontrado"
        )

    # Si se solicita, eliminar todas las ocurrencias generadas
    if eliminar_ocurrencias:
        db.query(Evento).filter(Evento.evento_recurrente_id == recurrente_id).delete()
    else:
        # Solo desvincular las ocurrencias
        db.query(Evento).filter(Evento.evento_recurrente_id == recurrente_id).update({
            "evento_recurrente_id": None
        })

    db.delete(recurrente)
    db.commit()
    return None


@router.post("/recurrentes/{recurrente_id}/generar")
def generar_ocurrencias(
    recurrente_id: str,
    hasta_fecha: Optional[datetime] = Query(None, description="Generar hasta esta fecha"),
    num_ocurrencias: Optional[int] = Query(None, ge=1, le=100, description="Número de ocurrencias a generar"),
    db: Session = Depends(get_db)
):
    """
    Genera ocurrencias de eventos a partir de un evento recurrente
    """
    recurrente = db.query(EventoRecurrente).filter(EventoRecurrente.id == recurrente_id).first()
    if not recurrente:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Evento recurrente no encontrado"
        )

    if not recurrente.activo:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="El evento recurrente está inactivo"
        )

    # Determinar hasta qué fecha generar
    if hasta_fecha is None:
        if recurrente.fecha_fin:
            hasta_fecha = recurrente.fecha_fin
        else:
            # Por defecto, generar para los próximos 6 meses
            hasta_fecha = datetime.now() + relativedelta(months=6)

    # Parsear excepciones
    excepciones = []
    if recurrente.excepciones:
        try:
            excepciones = [datetime.fromisoformat(e).date() for e in json.loads(recurrente.excepciones)]
        except (json.JSONDecodeError, ValueError):
            excepciones = []

    # Generar fechas según frecuencia
    fechas_generadas = []

    if recurrente.frecuencia == FrecuenciaRecurrencia.DIARIA:
        current_date = recurrente.fecha_inicio
        while current_date <= hasta_fecha:
            if current_date.date() not in excepciones:
                fechas_generadas.append(current_date)
            current_date += timedelta(days=recurrente.intervalo)
            if num_ocurrencias and len(fechas_generadas) >= num_ocurrencias:
                break

    elif recurrente.frecuencia == FrecuenciaRecurrencia.SEMANAL:
        # Parsear días de la semana
        dias_semana = []
        if recurrente.dias_semana:
            try:
                dias_semana = json.loads(recurrente.dias_semana)
            except json.JSONDecodeError:
                dias_semana = [recurrente.fecha_inicio.weekday()]
        else:
            dias_semana = [recurrente.fecha_inicio.weekday()]

        current_date = recurrente.fecha_inicio
        semanas = 0
        while current_date <= hasta_fecha:
            for dia in dias_semana:
                # Calcular el día de la semana correspondiente
                days_ahead = dia - current_date.weekday()
                if days_ahead < 0:
                    days_ahead += 7
                fecha_evento = current_date + timedelta(days=days_ahead)

                if fecha_evento >= recurrente.fecha_inicio and fecha_evento <= hasta_fecha:
                    if fecha_evento.date() not in excepciones:
                        fechas_generadas.append(fecha_evento)
                        if num_ocurrencias and len(fechas_generadas) >= num_ocurrencias:
                            break

            if num_ocurrencias and len(fechas_generadas) >= num_ocurrencias:
                break

            current_date += timedelta(weeks=recurrente.intervalo)
            semanas += 1
            if semanas > 520:  # Máximo 10 años
                break

    elif recurrente.frecuencia == FrecuenciaRecurrencia.MENSUAL:
        current_date = recurrente.fecha_inicio
        dia_mes = recurrente.dia_mes or current_date.day

        while current_date <= hasta_fecha:
            try:
                # Intentar crear la fecha con el día del mes especificado
                if current_date.month + recurrente.intervalo > 12:
                    next_year = current_date.year + ((current_date.month + recurrente.intervalo - 1) // 12)
                    next_month = ((current_date.month + recurrente.intervalo - 1) % 12) + 1
                else:
                    next_year = current_date.year
                    next_month = current_date.month + recurrente.intervalo

                # Ajustar el día si el mes no tiene suficientes días
                try:
                    fecha_evento = datetime(next_year, next_month, dia_mes,
                                           current_date.hour, current_date.minute, current_date.second)
                except ValueError:
                    # Si el día no existe en ese mes (ej: 31 de febrero), usar el último día del mes
                    import calendar
                    ultimo_dia = calendar.monthrange(next_year, next_month)[1]
                    fecha_evento = datetime(next_year, next_month, ultimo_dia,
                                           current_date.hour, current_date.minute, current_date.second)

                if fecha_evento >= recurrente.fecha_inicio and fecha_evento <= hasta_fecha:
                    if fecha_evento.date() not in excepciones:
                        fechas_generadas.append(fecha_evento)
                        if num_ocurrencias and len(fechas_generadas) >= num_ocurrencias:
                            break

                current_date = fecha_evento
            except Exception as e:
                break

    elif recurrente.frecuencia == FrecuenciaRecurrencia.ANUAL:
        current_date = recurrente.fecha_inicio
        while current_date <= hasta_fecha:
            if current_date.date() not in excepciones:
                fechas_generadas.append(current_date)
            current_date = datetime(
                current_date.year + recurrente.intervalo,
                current_date.month,
                current_date.day,
                current_date.hour,
                current_date.minute,
                current_date.second
            )
            if num_ocurrencias and len(fechas_generadas) >= num_ocurrencias:
                break

    # Verificar límite de ocurrencias del evento recurrente
    if recurrente.num_ocurrencias:
        ocurrencias_existentes = len(recurrente.ocurrencias) if recurrente.ocurrencias else 0
        max_nuevas = recurrente.num_ocurrencias - ocurrencias_existentes
        fechas_generadas = fechas_generadas[:max_nuevas]

    # Crear eventos para cada fecha
    eventos_creados = []
    for fecha in fechas_generadas:
        # Verificar si ya existe un evento en esta fecha
        hora_inicio_parts = recurrente.hora_inicio.split(':')
        hora_fin_parts = recurrente.hora_fin.split(':')

        fecha_inicio_completa = datetime(
            fecha.year, fecha.month, fecha.day,
            int(hora_inicio_parts[0]), int(hora_inicio_parts[1])
        )
        fecha_fin_completa = datetime(
            fecha.year, fecha.month, fecha.day,
            int(hora_fin_parts[0]), int(hora_fin_parts[1])
        )

        # Verificar si ya existe
        existe = db.query(Evento).filter(
            and_(
                Evento.evento_recurrente_id == recurrente.id,
                Evento.fecha_inicio == fecha_inicio_completa
            )
        ).first()

        if not existe:
            nuevo_evento = Evento(
                titulo=recurrente.titulo,
                descripcion=recurrente.descripcion,
                tipo=recurrente.tipo,
                fecha_inicio=fecha_inicio_completa,
                fecha_fin=fecha_fin_completa,
                todo_el_dia=recurrente.todo_el_dia,
                ubicacion=recurrente.ubicacion,
                color=recurrente.color,
                recordatorio_minutos=recurrente.recordatorio_minutos,
                notas=recurrente.notas,
                proyecto_id=recurrente.proyecto_id,
                evento_recurrente_id=recurrente.id
            )
            db.add(nuevo_evento)
            eventos_creados.append(nuevo_evento)

    db.commit()

    return {
        "mensaje": f"Se generaron {len(eventos_creados)} nuevas ocurrencias",
        "eventos_creados": len(eventos_creados),
        "total_ocurrencias": len(recurrente.ocurrencias) + len(eventos_creados) if recurrente.ocurrencias else len(eventos_creados)
    }


@router.post("/recurrentes/{recurrente_id}/excepciones")
def agregar_excepcion(
    recurrente_id: str,
    fecha: str = Query(..., description="Fecha en formato ISO (YYYY-MM-DD)"),
    db: Session = Depends(get_db)
):
    """
    Agrega una fecha de excepción a un evento recurrente
    """
    recurrente = db.query(EventoRecurrente).filter(EventoRecurrente.id == recurrente_id).first()
    if not recurrente:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Evento recurrente no encontrado"
        )

    # Parsear excepciones actuales
    excepciones = []
    if recurrente.excepciones:
        try:
            excepciones = json.loads(recurrente.excepciones)
        except json.JSONDecodeError:
            excepciones = []

    # Agregar nueva excepción si no existe
    if fecha not in excepciones:
        excepciones.append(fecha)
        recurrente.excepciones = json.dumps(excepciones)
        recurrente.fecha_actualizacion = datetime.utcnow()
        db.commit()

    return {
        "mensaje": "Excepción agregada",
        "excepciones": excepciones
    }


@router.get("/proyectos/{proyecto_id}/eventos", response_model=EventosListResponse)
def obtener_eventos_proyecto(
    proyecto_id: str,
    incluir_deadlines: bool = Query(True, description="Incluir fechas límite de tareas"),
    db: Session = Depends(get_db)
):
    """
    Obtiene todos los eventos asociados a un proyecto
    """
    eventos = db.query(Evento).filter(Evento.proyecto_id == proyecto_id).order_by(Evento.fecha_inicio.asc()).all()

    return EventosListResponse(
        total=len(eventos),
        eventos=[EventoListItem.model_validate(evento) for evento in eventos]
    )

# ============================================================================
# Endpoints CRUD de Eventos Individuales
# ============================================================================

@router.get("/{evento_id}", response_model=EventoResponse)
def obtener_evento(evento_id: str, db: Session = Depends(get_db)):
    """
    Obtiene un evento por ID
    """
    evento = db.query(Evento).filter(Evento.id == evento_id).first()
    if not evento:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Evento no encontrado"
        )
    return EventoResponse.model_validate(evento)


@router.post("/", response_model=EventoResponse, status_code=status.HTTP_201_CREATED)
def crear_evento(evento: EventoCreate, db: Session = Depends(get_db)):
    """
    Crea un nuevo evento
    """
    nuevo_evento = Evento(**evento.model_dump())
    db.add(nuevo_evento)
    db.commit()
    db.refresh(nuevo_evento)
    return EventoResponse.model_validate(nuevo_evento)


@router.put("/{evento_id}", response_model=EventoResponse)
def actualizar_evento(
    evento_id: str,
    evento_data: EventoUpdate,
    db: Session = Depends(get_db)
):
    """
    Actualiza un evento existente
    """
    evento = db.query(Evento).filter(Evento.id == evento_id).first()
    if not evento:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Evento no encontrado"
        )

    # Actualizar solo los campos proporcionados
    update_data = evento_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(evento, field, value)

    evento.fecha_actualizacion = datetime.utcnow()
    db.commit()
    db.refresh(evento)
    return EventoResponse.model_validate(evento)


@router.patch("/{evento_id}/completar", response_model=EventoResponse)
def completar_evento(
    evento_id: str,
    data: EventoCompletar,
    db: Session = Depends(get_db)
):
    """
    Marca un evento como completado o pendiente
    """
    evento = db.query(Evento).filter(Evento.id == evento_id).first()
    if not evento:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Evento no encontrado"
        )

    evento.completado = data.completado
    if data.completado:
        evento.fecha_completado = datetime.utcnow()
    else:
        evento.fecha_completado = None

    evento.fecha_actualizacion = datetime.utcnow()
    db.commit()
    db.refresh(evento)
    return EventoResponse.model_validate(evento)


@router.delete("/{evento_id}", status_code=status.HTTP_204_NO_CONTENT)
def eliminar_evento(evento_id: str, db: Session = Depends(get_db)):
    """
    Elimina un evento
    """
    evento = db.query(Evento).filter(Evento.id == evento_id).first()
    if not evento:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Evento no encontrado"
        )

    db.delete(evento)
    db.commit()
    return None
