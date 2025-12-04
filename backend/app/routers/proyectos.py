from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from sqlalchemy import case
from typing import List, Optional
from datetime import datetime
import json
import csv
from io import StringIO

from app.database import get_db
from app.models.proyecto import (
    Proyecto, Subtarea, EstadoProyecto, PrioridadProyecto,
    DependenciaSubtarea, TipoDependencia, Adjunto, Nota
)
from app.schemas.proyecto import (
    ProyectoCreate,
    ProyectoUpdate,
    ProyectoResponse,
    ProyectosList,
    ProyectosStats,
    ProyectoProgresoUpdate,
    ProyectoEstadoUpdate,
    SubtareaCreate,
    SubtareaUpdate,
    SubtareaResponse,
    DependenciaSubtareaCreate,
    DependenciaSubtareaUpdate,
    DependenciaSubtareaResponse,
    AdjuntoCreate,
    AdjuntoUpdate,
    AdjuntoResponse,
    NotaCreate,
    NotaUpdate,
    NotaResponse
)

router = APIRouter(prefix="/api/proyectos", tags=["Proyectos"])


# ===== ENDPOINTS DE PROYECTOS =====

@router.get("/", response_model=ProyectosList)
def listar_proyectos(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    estado: Optional[EstadoProyecto] = None,
    prioridad: Optional[PrioridadProyecto] = None,
    buscar: Optional[str] = None,
    etiqueta: Optional[str] = None,
    orden: Optional[str] = Query("fecha_desc", description="Orden: fecha_desc, fecha_asc, nombre_asc, nombre_desc, prioridad, progreso"),
    db: Session = Depends(get_db)
):
    """
    Lista todos los proyectos con filtros opcionales y ordenamiento

    - **skip**: Número de proyectos a saltar (para paginación)
    - **limit**: Máximo número de proyectos a retornar
    - **estado**: Filtrar por estado (pendiente, en_progreso, completado, pausado)
    - **prioridad**: Filtrar por prioridad (baja, media, alta, urgente)
    - **buscar**: Buscar en nombre, descripción y notas
    - **etiqueta**: Filtrar por etiqueta específica
    - **orden**: Ordenamiento (fecha_desc, fecha_asc, nombre_asc, nombre_desc, prioridad, progreso)
    """
    query = db.query(Proyecto)

    # Aplicar filtros
    if estado:
        query = query.filter(Proyecto.estado == estado)
    if prioridad:
        query = query.filter(Proyecto.prioridad == prioridad)
    if buscar:
        search_pattern = f"%{buscar}%"
        query = query.filter(
            (Proyecto.nombre.ilike(search_pattern)) |
            (Proyecto.descripcion.ilike(search_pattern)) |
            (Proyecto.notas.ilike(search_pattern))
        )
    if etiqueta:
        # Buscar etiqueta en el JSON string
        etiqueta_pattern = f'%"{etiqueta}"%'
        query = query.filter(Proyecto.etiquetas.ilike(etiqueta_pattern))

    # Aplicar ordenamiento
    if orden == "fecha_desc":
        query = query.order_by(Proyecto.fecha_creacion.desc())
    elif orden == "fecha_asc":
        query = query.order_by(Proyecto.fecha_creacion.asc())
    elif orden == "nombre_asc":
        query = query.order_by(Proyecto.nombre.asc())
    elif orden == "nombre_desc":
        query = query.order_by(Proyecto.nombre.desc())
    elif orden == "prioridad":
        # Ordenar por prioridad: urgente > alta > media > baja
        query = query.order_by(
            case(
                (Proyecto.prioridad == PrioridadProyecto.URGENTE, 4),
                (Proyecto.prioridad == PrioridadProyecto.ALTA, 3),
                (Proyecto.prioridad == PrioridadProyecto.MEDIA, 2),
                (Proyecto.prioridad == PrioridadProyecto.BAJA, 1),
                else_=0
            ).desc()
        )
    elif orden == "progreso":
        query = query.order_by(Proyecto.progreso.desc())
    else:
        query = query.order_by(Proyecto.fecha_creacion.desc())

    # Contar total
    total = query.count()

    # Obtener proyectos con paginación
    proyectos = query.offset(skip).limit(limit).all()

    return ProyectosList(total=total, proyectos=proyectos)


@router.post("/", response_model=ProyectoResponse, status_code=201)
def crear_proyecto(
    proyecto: ProyectoCreate,
    db: Session = Depends(get_db)
):
    """
    Crea un nuevo proyecto

    - **nombre**: Nombre del proyecto (requerido)
    - **descripcion**: Descripción opcional del proyecto
    - **estado**: Estado inicial (default: pendiente)
    - **prioridad**: Prioridad (default: media)
    - **fecha_limite**: Fecha límite opcional
    - **progreso**: Progreso inicial 0-100 (default: 0)
    - **etiquetas**: Lista de etiquetas
    - **notas**: Notas adicionales
    """
    proyecto_data = proyecto.model_dump()

    # Convertir etiquetas de lista a JSON string
    if proyecto_data.get('etiquetas'):
        proyecto_data['etiquetas'] = json.dumps(proyecto_data['etiquetas'])

    db_proyecto = Proyecto(**proyecto_data)
    db.add(db_proyecto)
    db.commit()
    db.refresh(db_proyecto)
    return db_proyecto


@router.get("/exportar")
def exportar_proyectos_csv(
    estado: Optional[EstadoProyecto] = None,
    prioridad: Optional[PrioridadProyecto] = None,
    buscar: Optional[str] = None,
    etiqueta: Optional[str] = None,
    orden: Optional[str] = Query("fecha_desc", description="Orden: fecha_desc, fecha_asc, nombre_asc, nombre_desc, prioridad, progreso"),
    db: Session = Depends(get_db)
):
    """
    Exportar proyectos y sus subtareas a CSV con los mismos filtros que la lista de proyectos
    """
    # Aplicar los mismos filtros que en listar_proyectos
    query = db.query(Proyecto)

    if estado:
        query = query.filter(Proyecto.estado == estado)
    if prioridad:
        query = query.filter(Proyecto.prioridad == prioridad)
    if buscar:
        search_pattern = f"%{buscar}%"
        query = query.filter(
            (Proyecto.nombre.ilike(search_pattern)) |
            (Proyecto.descripcion.ilike(search_pattern)) |
            (Proyecto.notas.ilike(search_pattern))
        )
    if etiqueta:
        etiqueta_pattern = f'%"{etiqueta}"%'
        query = query.filter(Proyecto.etiquetas.ilike(etiqueta_pattern))

    # Aplicar ordenamiento
    if orden == "fecha_desc":
        query = query.order_by(Proyecto.fecha_creacion.desc())
    elif orden == "fecha_asc":
        query = query.order_by(Proyecto.fecha_creacion.asc())
    elif orden == "nombre_asc":
        query = query.order_by(Proyecto.nombre.asc())
    elif orden == "nombre_desc":
        query = query.order_by(Proyecto.nombre.desc())
    elif orden == "prioridad":
        query = query.order_by(
            case(
                (Proyecto.prioridad == PrioridadProyecto.URGENTE, 4),
                (Proyecto.prioridad == PrioridadProyecto.ALTA, 3),
                (Proyecto.prioridad == PrioridadProyecto.MEDIA, 2),
                (Proyecto.prioridad == PrioridadProyecto.BAJA, 1),
                else_=0
            ).desc()
        )
    elif orden == "progreso":
        query = query.order_by(Proyecto.progreso.desc())
    else:
        query = query.order_by(Proyecto.fecha_creacion.desc())

    proyectos = query.all()

    # Crear CSV en memoria
    output = StringIO()
    writer = csv.writer(output)

    # Escribir encabezados
    writer.writerow([
        'ID Proyecto',
        'Nombre',
        'Descripción',
        'Estado',
        'Prioridad',
        'Progreso (%)',
        'Fecha Creación',
        'Fecha Límite',
        'Fecha Completado',
        'Etiquetas',
        'Notas',
        'Subtarea',
        'Subtarea Completada'
    ])

    # Escribir datos - cada subtarea en su propia fila
    for proyecto in proyectos:
        # Parsear etiquetas
        etiquetas_str = ''
        if proyecto.etiquetas:
            try:
                etiquetas_list = json.loads(proyecto.etiquetas) if isinstance(proyecto.etiquetas, str) else proyecto.etiquetas
                etiquetas_str = ', '.join(etiquetas_list)
            except (json.JSONDecodeError, TypeError):
                etiquetas_str = ''

        # Si el proyecto tiene subtareas, escribir una fila por cada subtarea
        if proyecto.subtareas and len(proyecto.subtareas) > 0:
            for subtarea in proyecto.subtareas:
                writer.writerow([
                    proyecto.id,
                    proyecto.nombre,
                    proyecto.descripcion or '',
                    proyecto.estado.value if proyecto.estado else '',
                    proyecto.prioridad.value if proyecto.prioridad else '',
                    proyecto.progreso,
                    proyecto.fecha_creacion.strftime('%Y-%m-%d %H:%M:%S') if proyecto.fecha_creacion else '',
                    proyecto.fecha_limite.strftime('%Y-%m-%d') if proyecto.fecha_limite else '',
                    proyecto.fecha_completado.strftime('%Y-%m-%d %H:%M:%S') if proyecto.fecha_completado else '',
                    etiquetas_str,
                    proyecto.notas or '',
                    subtarea.nombre,
                    'Sí' if subtarea.completada else 'No'
                ])
        else:
            # Si no tiene subtareas, escribir una sola fila del proyecto
            writer.writerow([
                proyecto.id,
                proyecto.nombre,
                proyecto.descripcion or '',
                proyecto.estado.value if proyecto.estado else '',
                proyecto.prioridad.value if proyecto.prioridad else '',
                proyecto.progreso,
                proyecto.fecha_creacion.strftime('%Y-%m-%d %H:%M:%S') if proyecto.fecha_creacion else '',
                proyecto.fecha_limite.strftime('%Y-%m-%d') if proyecto.fecha_limite else '',
                proyecto.fecha_completado.strftime('%Y-%m-%d %H:%M:%S') if proyecto.fecha_completado else '',
                etiquetas_str,
                proyecto.notas or '',
                '',
                ''
            ])

    # Preparar respuesta
    output.seek(0)

    # Generar nombre de archivo con fecha actual
    fecha_actual = datetime.utcnow().strftime('%Y%m%d_%H%M%S')
    filename = f'proyectos_{fecha_actual}.csv'

    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={
            "Content-Disposition": f"attachment; filename={filename}"
        }
    )


@router.get("/{proyecto_id}", response_model=ProyectoResponse)
def obtener_proyecto(
    proyecto_id: str,
    db: Session = Depends(get_db)
):
    """
    Obtiene un proyecto específico por ID
    """
    proyecto = db.query(Proyecto).filter(Proyecto.id == proyecto_id).first()
    if not proyecto:
        raise HTTPException(status_code=404, detail="Proyecto no encontrado")
    return proyecto


@router.put("/{proyecto_id}", response_model=ProyectoResponse)
def actualizar_proyecto(
    proyecto_id: str,
    proyecto_update: ProyectoUpdate,
    db: Session = Depends(get_db)
):
    """
    Actualiza un proyecto existente

    Solo los campos proporcionados serán actualizados
    """
    db_proyecto = db.query(Proyecto).filter(Proyecto.id == proyecto_id).first()
    if not db_proyecto:
        raise HTTPException(status_code=404, detail="Proyecto no encontrado")

    # Actualizar solo los campos proporcionados
    update_data = proyecto_update.model_dump(exclude_unset=True)

    # Convertir etiquetas de lista a JSON string si existen
    if 'etiquetas' in update_data and update_data['etiquetas'] is not None:
        update_data['etiquetas'] = json.dumps(update_data['etiquetas'])

    for field, value in update_data.items():
        setattr(db_proyecto, field, value)

    # Si se marca como completado, agregar fecha
    if update_data.get("estado") == EstadoProyecto.COMPLETADO and not db_proyecto.fecha_completado:
        db_proyecto.fecha_completado = datetime.utcnow()

    db.commit()
    db.refresh(db_proyecto)
    return db_proyecto


@router.delete("/{proyecto_id}", status_code=204)
def eliminar_proyecto(
    proyecto_id: str,
    db: Session = Depends(get_db)
):
    """
    Elimina un proyecto

    CUIDADO: Esta acción eliminará también todas las subtareas asociadas
    """
    db_proyecto = db.query(Proyecto).filter(Proyecto.id == proyecto_id).first()
    if not db_proyecto:
        raise HTTPException(status_code=404, detail="Proyecto no encontrado")

    db.delete(db_proyecto)
    db.commit()
    return None


@router.patch("/{proyecto_id}/progreso", response_model=ProyectoResponse)
def actualizar_progreso(
    proyecto_id: str,
    progreso_update: ProyectoProgresoUpdate,
    db: Session = Depends(get_db)
):
    """
    Actualiza solo el progreso de un proyecto
    """
    db_proyecto = db.query(Proyecto).filter(Proyecto.id == proyecto_id).first()
    if not db_proyecto:
        raise HTTPException(status_code=404, detail="Proyecto no encontrado")

    db_proyecto.progreso = progreso_update.progreso

    # Auto-completar si llega a 100%
    if progreso_update.progreso == 100 and db_proyecto.estado != EstadoProyecto.COMPLETADO:
        db_proyecto.estado = EstadoProyecto.COMPLETADO
        db_proyecto.fecha_completado = datetime.utcnow()

    db.commit()
    db.refresh(db_proyecto)
    return db_proyecto


@router.patch("/{proyecto_id}/estado", response_model=ProyectoResponse)
def actualizar_estado(
    proyecto_id: str,
    estado_update: ProyectoEstadoUpdate,
    db: Session = Depends(get_db)
):
    """
    Actualiza solo el estado de un proyecto
    """
    db_proyecto = db.query(Proyecto).filter(Proyecto.id == proyecto_id).first()
    if not db_proyecto:
        raise HTTPException(status_code=404, detail="Proyecto no encontrado")

    db_proyecto.estado = estado_update.estado

    # Marcar fecha de completado
    if estado_update.estado == EstadoProyecto.COMPLETADO:
        db_proyecto.fecha_completado = datetime.utcnow()
    elif db_proyecto.fecha_completado:
        # Limpiar fecha si se desmarca como completado
        db_proyecto.fecha_completado = None

    db.commit()
    db.refresh(db_proyecto)
    return db_proyecto


# ===== ENDPOINTS DE SUBTAREAS =====

@router.post("/{proyecto_id}/subtareas", response_model=SubtareaResponse, status_code=201)
def crear_subtarea(
    proyecto_id: str,
    subtarea: SubtareaCreate,
    db: Session = Depends(get_db)
):
    """
    Crea una nueva subtarea para un proyecto
    """
    # Verificar que el proyecto existe
    db_proyecto = db.query(Proyecto).filter(Proyecto.id == proyecto_id).first()
    if not db_proyecto:
        raise HTTPException(status_code=404, detail="Proyecto no encontrado")

    # Crear subtarea
    db_subtarea = Subtarea(
        **subtarea.model_dump(),
        proyecto_id=proyecto_id
    )
    db.add(db_subtarea)
    db.commit()
    db.refresh(db_subtarea)
    return db_subtarea


@router.put("/subtareas/{subtarea_id}", response_model=SubtareaResponse)
def actualizar_subtarea(
    subtarea_id: str,
    subtarea_update: SubtareaUpdate,
    db: Session = Depends(get_db)
):
    """
    Actualiza una subtarea
    """
    db_subtarea = db.query(Subtarea).filter(Subtarea.id == subtarea_id).first()
    if not db_subtarea:
        raise HTTPException(status_code=404, detail="Subtarea no encontrada")

    # Actualizar campos
    update_data = subtarea_update.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_subtarea, field, value)

    # Actualizar fecha de completado
    if update_data.get("completada") == True:
        db_subtarea.fecha_completado = datetime.utcnow()
    elif update_data.get("completada") == False:
        db_subtarea.fecha_completado = None

    db.commit()
    db.refresh(db_subtarea)
    return db_subtarea


@router.delete("/subtareas/{subtarea_id}", status_code=204)
def eliminar_subtarea(
    subtarea_id: str,
    db: Session = Depends(get_db)
):
    """
    Elimina una subtarea
    """
    db_subtarea = db.query(Subtarea).filter(Subtarea.id == subtarea_id).first()
    if not db_subtarea:
        raise HTTPException(status_code=404, detail="Subtarea no encontrada")

    db.delete(db_subtarea)
    db.commit()
    return None


# ===== ENDPOINTS DE ESTADÍSTICAS =====

@router.get("/stats/resumen", response_model=ProyectosStats)
def obtener_estadisticas(db: Session = Depends(get_db)):
    """
    Obtiene estadísticas generales de todos los proyectos
    """
    proyectos = db.query(Proyecto).all()
    total = len(proyectos)

    # Contar por estado
    pendientes = sum(1 for p in proyectos if p.estado == EstadoProyecto.PENDIENTE)
    en_progreso = sum(1 for p in proyectos if p.estado == EstadoProyecto.EN_PROGRESO)
    completados = sum(1 for p in proyectos if p.estado == EstadoProyecto.COMPLETADO)
    pausados = sum(1 for p in proyectos if p.estado == EstadoProyecto.PAUSADO)

    # Contar por prioridad
    por_prioridad = {
        "baja": sum(1 for p in proyectos if p.prioridad == PrioridadProyecto.BAJA),
        "media": sum(1 for p in proyectos if p.prioridad == PrioridadProyecto.MEDIA),
        "alta": sum(1 for p in proyectos if p.prioridad == PrioridadProyecto.ALTA),
        "urgente": sum(1 for p in proyectos if p.prioridad == PrioridadProyecto.URGENTE),
    }

    # Progreso promedio
    progreso_promedio = sum(p.progreso for p in proyectos) / total if total > 0 else 0

    return ProyectosStats(
        total=total,
        pendientes=pendientes,
        en_progreso=en_progreso,
        completados=completados,
        pausados=pausados,
        por_prioridad=por_prioridad,
        progreso_promedio=round(progreso_promedio, 2)
    )


@router.get("/stats/graficas")
def obtener_estadisticas_graficas(db: Session = Depends(get_db)):
    """
    Obtiene datos específicos para gráficas de proyectos
    """
    proyectos = db.query(Proyecto).all()

    # Datos para gráfica de estado (PieChart)
    por_estado = [
        {"name": "Pendiente", "value": sum(1 for p in proyectos if p.estado == EstadoProyecto.PENDIENTE), "color": "#6B7280"},
        {"name": "En Progreso", "value": sum(1 for p in proyectos if p.estado == EstadoProyecto.EN_PROGRESO), "color": "#3B82F6"},
        {"name": "Completado", "value": sum(1 for p in proyectos if p.estado == EstadoProyecto.COMPLETADO), "color": "#10B981"},
        {"name": "Pausado", "value": sum(1 for p in proyectos if p.estado == EstadoProyecto.PAUSADO), "color": "#F59E0B"},
    ]

    # Datos para gráfica de prioridad (BarChart)
    por_prioridad = [
        {"name": "Baja", "cantidad": sum(1 for p in proyectos if p.prioridad == PrioridadProyecto.BAJA), "color": "#3B82F6"},
        {"name": "Media", "cantidad": sum(1 for p in proyectos if p.prioridad == PrioridadProyecto.MEDIA), "color": "#F59E0B"},
        {"name": "Alta", "cantidad": sum(1 for p in proyectos if p.prioridad == PrioridadProyecto.ALTA), "color": "#F97316"},
        {"name": "Urgente", "cantidad": sum(1 for p in proyectos if p.prioridad == PrioridadProyecto.URGENTE), "color": "#EF4444"},
    ]

    # Datos para progreso de proyectos activos (top 10)
    proyectos_activos = [p for p in proyectos if p.estado in [EstadoProyecto.EN_PROGRESO, EstadoProyecto.PENDIENTE]]
    proyectos_activos.sort(key=lambda x: x.progreso, reverse=True)

    progreso_proyectos = [
        {
            "nombre": p.nombre[:30] + "..." if len(p.nombre) > 30 else p.nombre,
            "progreso": p.progreso,
            "estado": p.estado.value
        }
        for p in proyectos_activos[:10]
    ]

    # Datos para etiquetas más usadas
    etiquetas_count = {}
    for p in proyectos:
        if p.etiquetas:
            try:
                tags = json.loads(p.etiquetas) if isinstance(p.etiquetas, str) else p.etiquetas
                for tag in tags:
                    etiquetas_count[tag] = etiquetas_count.get(tag, 0) + 1
            except (json.JSONDecodeError, TypeError):
                pass

    por_etiqueta = [
        {"name": tag, "cantidad": count}
        for tag, count in sorted(etiquetas_count.items(), key=lambda x: x[1], reverse=True)[:10]
    ]

    return {
        "por_estado": por_estado,
        "por_prioridad": por_prioridad,
        "progreso_proyectos": progreso_proyectos,
        "por_etiqueta": por_etiqueta
    }


# ===== ENDPOINTS DE DEPENDENCIAS =====

@router.post("/subtareas/{subtarea_id}/dependencias", response_model=DependenciaSubtareaResponse, status_code=201)
def crear_dependencia(
    subtarea_id: str,
    dependencia: DependenciaSubtareaCreate,
    db: Session = Depends(get_db)
):
    """
    Crea una dependencia entre subtareas

    - **subtarea_bloqueadora_id**: ID de la subtarea que bloquea
    - **subtarea_dependiente_id**: ID de la subtarea que depende
    - **tipo**: Tipo de dependencia (fin_a_inicio, inicio_a_inicio, fin_a_fin, inicio_a_fin)
    - **retraso_dias**: Días de retraso permitidos (default: 0)
    """
    # Verificar que ambas subtareas existen
    bloqueadora = db.query(Subtarea).filter(Subtarea.id == dependencia.subtarea_bloqueadora_id).first()
    dependiente = db.query(Subtarea).filter(Subtarea.id == dependencia.subtarea_dependiente_id).first()

    if not bloqueadora:
        raise HTTPException(status_code=404, detail="Subtarea bloqueadora no encontrada")
    if not dependiente:
        raise HTTPException(status_code=404, detail="Subtarea dependiente no encontrada")

    # Validar que no se cree una dependencia circular
    if dependencia.subtarea_bloqueadora_id == dependencia.subtarea_dependiente_id:
        raise HTTPException(status_code=400, detail="Una subtarea no puede depender de sí misma")

    # Verificar que no existe ya esta dependencia
    existe = db.query(DependenciaSubtarea).filter(
        DependenciaSubtarea.subtarea_bloqueadora_id == dependencia.subtarea_bloqueadora_id,
        DependenciaSubtarea.subtarea_dependiente_id == dependencia.subtarea_dependiente_id
    ).first()

    if existe:
        raise HTTPException(status_code=400, detail="Esta dependencia ya existe")

    db_dependencia = DependenciaSubtarea(**dependencia.model_dump())
    db.add(db_dependencia)
    db.commit()
    db.refresh(db_dependencia)
    return db_dependencia


@router.get("/subtareas/{subtarea_id}/dependencias", response_model=List[DependenciaSubtareaResponse])
def listar_dependencias(
    subtarea_id: str,
    db: Session = Depends(get_db)
):
    """
    Lista todas las dependencias de una subtarea (tanto bloqueadoras como bloqueadas)
    """
    subtarea = db.query(Subtarea).filter(Subtarea.id == subtarea_id).first()
    if not subtarea:
        raise HTTPException(status_code=404, detail="Subtarea no encontrada")

    # Obtener dependencias (subtareas que bloquean a esta)
    dependencias = db.query(DependenciaSubtarea).filter(
        DependenciaSubtarea.subtarea_dependiente_id == subtarea_id
    ).all()

    # Obtener bloqueadas (subtareas que esta bloquea)
    bloqueadas = db.query(DependenciaSubtarea).filter(
        DependenciaSubtarea.subtarea_bloqueadora_id == subtarea_id
    ).all()

    return dependencias + bloqueadas


@router.put("/dependencias/{dependencia_id}", response_model=DependenciaSubtareaResponse)
def actualizar_dependencia(
    dependencia_id: str,
    dependencia_update: DependenciaSubtareaUpdate,
    db: Session = Depends(get_db)
):
    """
    Actualiza una dependencia existente
    """
    db_dependencia = db.query(DependenciaSubtarea).filter(DependenciaSubtarea.id == dependencia_id).first()
    if not db_dependencia:
        raise HTTPException(status_code=404, detail="Dependencia no encontrada")

    update_data = dependencia_update.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_dependencia, field, value)

    db.commit()
    db.refresh(db_dependencia)
    return db_dependencia


@router.delete("/dependencias/{dependencia_id}", status_code=204)
def eliminar_dependencia(
    dependencia_id: str,
    db: Session = Depends(get_db)
):
    """
    Elimina una dependencia entre subtareas
    """
    db_dependencia = db.query(DependenciaSubtarea).filter(DependenciaSubtarea.id == dependencia_id).first()
    if not db_dependencia:
        raise HTTPException(status_code=404, detail="Dependencia no encontrada")

    db.delete(db_dependencia)
    db.commit()
    return None


# ===== ENDPOINTS DE ADJUNTOS =====

@router.post("/{proyecto_id}/adjuntos", response_model=AdjuntoResponse, status_code=201)
def crear_adjunto(
    proyecto_id: str,
    adjunto: AdjuntoCreate,
    db: Session = Depends(get_db)
):
    """
    Crea un nuevo adjunto para un proyecto

    - **nombre_archivo**: Nombre del archivo
    - **tipo_archivo**: Tipo MIME del archivo (ej: image/png, application/pdf)
    - **ruta**: Ruta del archivo o datos en base64
    - **tamaño**: Tamaño del archivo en bytes
    - **descripcion**: Descripción opcional del adjunto
    """
    # Verificar que el proyecto existe
    proyecto = db.query(Proyecto).filter(Proyecto.id == proyecto_id).first()
    if not proyecto:
        raise HTTPException(status_code=404, detail="Proyecto no encontrado")

    db_adjunto = Adjunto(
        **adjunto.model_dump(),
        proyecto_id=proyecto_id
    )
    db.add(db_adjunto)
    db.commit()
    db.refresh(db_adjunto)
    return db_adjunto


@router.get("/{proyecto_id}/adjuntos", response_model=List[AdjuntoResponse])
def listar_adjuntos(
    proyecto_id: str,
    db: Session = Depends(get_db)
):
    """
    Lista todos los adjuntos de un proyecto
    """
    proyecto = db.query(Proyecto).filter(Proyecto.id == proyecto_id).first()
    if not proyecto:
        raise HTTPException(status_code=404, detail="Proyecto no encontrado")

    adjuntos = db.query(Adjunto).filter(Adjunto.proyecto_id == proyecto_id).order_by(Adjunto.fecha_creacion.desc()).all()
    return adjuntos


@router.get("/adjuntos/{adjunto_id}", response_model=AdjuntoResponse)
def obtener_adjunto(
    adjunto_id: str,
    db: Session = Depends(get_db)
):
    """
    Obtiene un adjunto específico
    """
    adjunto = db.query(Adjunto).filter(Adjunto.id == adjunto_id).first()
    if not adjunto:
        raise HTTPException(status_code=404, detail="Adjunto no encontrado")
    return adjunto


@router.put("/adjuntos/{adjunto_id}", response_model=AdjuntoResponse)
def actualizar_adjunto(
    adjunto_id: str,
    adjunto_update: AdjuntoUpdate,
    db: Session = Depends(get_db)
):
    """
    Actualiza un adjunto (solo nombre y descripción)
    """
    db_adjunto = db.query(Adjunto).filter(Adjunto.id == adjunto_id).first()
    if not db_adjunto:
        raise HTTPException(status_code=404, detail="Adjunto no encontrado")

    update_data = adjunto_update.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_adjunto, field, value)

    db.commit()
    db.refresh(db_adjunto)
    return db_adjunto


@router.delete("/adjuntos/{adjunto_id}", status_code=204)
def eliminar_adjunto(
    adjunto_id: str,
    db: Session = Depends(get_db)
):
    """
    Elimina un adjunto
    """
    db_adjunto = db.query(Adjunto).filter(Adjunto.id == adjunto_id).first()
    if not db_adjunto:
        raise HTTPException(status_code=404, detail="Adjunto no encontrado")

    db.delete(db_adjunto)
    db.commit()
    return None


# ===== ENDPOINTS DE NOTAS =====

@router.post("/{proyecto_id}/notas", response_model=NotaResponse, status_code=201)
def crear_nota(
    proyecto_id: str,
    nota: NotaCreate,
    db: Session = Depends(get_db)
):
    """
    Crea una nueva nota para un proyecto

    - **contenido**: Contenido de la nota (texto)
    """
    # Verificar que el proyecto existe
    proyecto = db.query(Proyecto).filter(Proyecto.id == proyecto_id).first()
    if not proyecto:
        raise HTTPException(status_code=404, detail="Proyecto no encontrado")

    db_nota = Nota(
        **nota.model_dump(),
        proyecto_id=proyecto_id
    )
    db.add(db_nota)
    db.commit()
    db.refresh(db_nota)
    return db_nota


@router.get("/{proyecto_id}/notas", response_model=List[NotaResponse])
def listar_notas(
    proyecto_id: str,
    db: Session = Depends(get_db)
):
    """
    Lista todas las notas de un proyecto ordenadas por fecha de creación
    """
    proyecto = db.query(Proyecto).filter(Proyecto.id == proyecto_id).first()
    if not proyecto:
        raise HTTPException(status_code=404, detail="Proyecto no encontrado")

    notas = db.query(Nota).filter(Nota.proyecto_id == proyecto_id).order_by(Nota.fecha_creacion.desc()).all()
    return notas


@router.get("/notas/{nota_id}", response_model=NotaResponse)
def obtener_nota(
    nota_id: str,
    db: Session = Depends(get_db)
):
    """
    Obtiene una nota específica
    """
    nota = db.query(Nota).filter(Nota.id == nota_id).first()
    if not nota:
        raise HTTPException(status_code=404, detail="Nota no encontrada")
    return nota


@router.put("/notas/{nota_id}", response_model=NotaResponse)
def actualizar_nota(
    nota_id: str,
    nota_update: NotaUpdate,
    db: Session = Depends(get_db)
):
    """
    Actualiza una nota existente
    """
    db_nota = db.query(Nota).filter(Nota.id == nota_id).first()
    if not db_nota:
        raise HTTPException(status_code=404, detail="Nota no encontrada")

    db_nota.contenido = nota_update.contenido
    db_nota.fecha_actualizacion = datetime.utcnow()

    db.commit()
    db.refresh(db_nota)
    return db_nota


@router.delete("/notas/{nota_id}", status_code=204)
def eliminar_nota(
    nota_id: str,
    db: Session = Depends(get_db)
):
    """
    Elimina una nota
    """
    db_nota = db.query(Nota).filter(Nota.id == nota_id).first()
    if not db_nota:
        raise HTTPException(status_code=404, detail="Nota no encontrada")

    db.delete(db_nota)
    db.commit()
    return None


# ===== ENDPOINTS DE ANÁLISIS Y REPORTES =====

@router.get("/analisis/productividad")
def obtener_productividad(
    dias: int = Query(30, ge=1, le=365, description="Número de días a analizar"),
    db: Session = Depends(get_db)
):
    """
    Análisis de productividad de proyectos

    Retorna:
    - Proyectos completados vs pendientes
    - Tiempo promedio de finalización
    - Eficiencia (tiempo real vs estimado)
    - Tendencias por período
    """
    from datetime import timedelta
    fecha_inicio = datetime.utcnow() - timedelta(days=dias)

    # Proyectos completados en el período
    proyectos_completados = db.query(Proyecto).filter(
        Proyecto.fecha_completado >= fecha_inicio,
        Proyecto.estado == EstadoProyecto.COMPLETADO
    ).all()

    # Todos los proyectos del período
    todos_proyectos = db.query(Proyecto).filter(
        Proyecto.fecha_creacion >= fecha_inicio
    ).all()

    # Subtareas con tiempos
    subtareas_con_tiempo = db.query(Subtarea).filter(
        Subtarea.tiempo_estimado.isnot(None),
        Subtarea.tiempo_real.isnot(None),
        Subtarea.fecha_creacion >= fecha_inicio
    ).all()

    # Calcular métricas
    total_proyectos = len(todos_proyectos)
    total_completados = len(proyectos_completados)
    tasa_completacion = (total_completados / total_proyectos * 100) if total_proyectos > 0 else 0

    # Tiempo promedio de finalización (en días)
    tiempos_finalizacion = []
    for p in proyectos_completados:
        if p.fecha_completado and p.fecha_creacion:
            dias_diff = (p.fecha_completado - p.fecha_creacion).days
            tiempos_finalizacion.append(dias_diff)

    tiempo_promedio_dias = sum(tiempos_finalizacion) / len(tiempos_finalizacion) if tiempos_finalizacion else 0

    # Eficiencia (tiempo real vs estimado)
    if subtareas_con_tiempo:
        tiempo_estimado_total = sum(s.tiempo_estimado for s in subtareas_con_tiempo if s.tiempo_estimado)
        tiempo_real_total = sum(s.tiempo_real for s in subtareas_con_tiempo if s.tiempo_real)
        eficiencia = (tiempo_estimado_total / tiempo_real_total * 100) if tiempo_real_total > 0 else 0
    else:
        tiempo_estimado_total = 0
        tiempo_real_total = 0
        eficiencia = 0

    # Proyectos por estado
    por_estado = {
        "pendientes": sum(1 for p in todos_proyectos if p.estado == EstadoProyecto.PENDIENTE),
        "en_progreso": sum(1 for p in todos_proyectos if p.estado == EstadoProyecto.EN_PROGRESO),
        "completados": total_completados,
        "pausados": sum(1 for p in todos_proyectos if p.estado == EstadoProyecto.PAUSADO)
    }

    return {
        "periodo_dias": dias,
        "total_proyectos": total_proyectos,
        "tasa_completacion": round(tasa_completacion, 2),
        "tiempo_promedio_finalizacion_dias": round(tiempo_promedio_dias, 2),
        "eficiencia_porcentaje": round(eficiencia, 2),
        "tiempo_estimado_total_horas": round(tiempo_estimado_total, 2),
        "tiempo_real_total_horas": round(tiempo_real_total, 2),
        "proyectos_por_estado": por_estado,
        "subtareas_analizadas": len(subtareas_con_tiempo)
    }


@router.get("/analisis/gantt/{proyecto_id}")
def obtener_datos_gantt(
    proyecto_id: str,
    db: Session = Depends(get_db)
):
    """
    Obtiene datos formateados para vista Gantt de un proyecto

    Retorna subtareas con fechas, dependencias y progreso
    """
    proyecto = db.query(Proyecto).filter(Proyecto.id == proyecto_id).first()
    if not proyecto:
        raise HTTPException(status_code=404, detail="Proyecto no encontrado")

    subtareas = db.query(Subtarea).filter(Subtarea.proyecto_id == proyecto_id).order_by(Subtarea.orden).all()

    tareas_gantt = []
    for subtarea in subtareas:
        # Obtener dependencias
        dependencias = db.query(DependenciaSubtarea).filter(
            DependenciaSubtarea.subtarea_dependiente_id == subtarea.id
        ).all()

        dependencias_ids = [d.subtarea_bloqueadora_id for d in dependencias]

        # Calcular progreso de la subtarea (0 o 100 según completada)
        progreso_subtarea = 100 if subtarea.completada else 0

        tareas_gantt.append({
            "id": subtarea.id,
            "nombre": subtarea.nombre,
            "descripcion": subtarea.descripcion,
            "fecha_inicio": subtarea.fecha_inicio.isoformat() if subtarea.fecha_inicio else None,
            "fecha_limite": subtarea.fecha_limite.isoformat() if subtarea.fecha_limite else None,
            "progreso": progreso_subtarea,
            "completada": subtarea.completada,
            "dependencias": dependencias_ids,
            "tiempo_estimado": subtarea.tiempo_estimado,
            "tiempo_real": subtarea.tiempo_real,
            "orden": subtarea.orden
        })

    return {
        "proyecto": {
            "id": proyecto.id,
            "nombre": proyecto.nombre,
            "fecha_inicio": proyecto.fecha_creacion.isoformat() if proyecto.fecha_creacion else None,
            "fecha_limite": proyecto.fecha_limite.isoformat() if proyecto.fecha_limite else None
        },
        "tareas": tareas_gantt
    }


@router.get("/analisis/tiempo-tracking")
def obtener_tiempo_tracking(
    proyecto_id: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """
    Análisis de seguimiento de tiempo

    - Tiempo estimado vs tiempo real por proyecto
    - Subtareas con mayor desviación
    - Proyectos con mejor/peor estimación
    """
    query = db.query(Subtarea).filter(
        Subtarea.tiempo_estimado.isnot(None),
        Subtarea.tiempo_real.isnot(None)
    )

    if proyecto_id:
        proyecto = db.query(Proyecto).filter(Proyecto.id == proyecto_id).first()
        if not proyecto:
            raise HTTPException(status_code=404, detail="Proyecto no encontrado")
        query = query.filter(Subtarea.proyecto_id == proyecto_id)

    subtareas = query.all()

    if not subtareas:
        return {
            "mensaje": "No hay datos de tiempo suficientes para análisis",
            "subtareas_analizadas": 0
        }

    # Agrupar por proyecto
    por_proyecto = {}
    for subtarea in subtareas:
        proyecto_id = subtarea.proyecto_id
        if proyecto_id not in por_proyecto:
            por_proyecto[proyecto_id] = {
                "proyecto_nombre": subtarea.proyecto.nombre if subtarea.proyecto else "Desconocido",
                "tiempo_estimado": 0,
                "tiempo_real": 0,
                "subtareas": []
            }

        por_proyecto[proyecto_id]["tiempo_estimado"] += subtarea.tiempo_estimado or 0
        por_proyecto[proyecto_id]["tiempo_real"] += subtarea.tiempo_real or 0

        # Calcular desviación
        if subtarea.tiempo_estimado and subtarea.tiempo_estimado > 0:
            desviacion = ((subtarea.tiempo_real - subtarea.tiempo_estimado) / subtarea.tiempo_estimado) * 100
        else:
            desviacion = 0

        por_proyecto[proyecto_id]["subtareas"].append({
            "nombre": subtarea.nombre,
            "tiempo_estimado": subtarea.tiempo_estimado,
            "tiempo_real": subtarea.tiempo_real,
            "desviacion_porcentaje": round(desviacion, 2)
        })

    # Calcular precisión por proyecto
    proyectos_analisis = []
    for pid, datos in por_proyecto.items():
        if datos["tiempo_estimado"] > 0:
            precision = (datos["tiempo_estimado"] / datos["tiempo_real"]) * 100 if datos["tiempo_real"] > 0 else 0
        else:
            precision = 0

        proyectos_analisis.append({
            "proyecto_id": pid,
            "proyecto_nombre": datos["proyecto_nombre"],
            "tiempo_estimado_total": round(datos["tiempo_estimado"], 2),
            "tiempo_real_total": round(datos["tiempo_real"], 2),
            "precision_porcentaje": round(precision, 2),
            "subtareas_count": len(datos["subtareas"])
        })

    # Ordenar proyectos por precisión
    proyectos_analisis.sort(key=lambda x: abs(100 - x["precision_porcentaje"]))

    # Subtareas con mayor desviación
    todas_subtareas_desviacion = []
    for datos in por_proyecto.values():
        todas_subtareas_desviacion.extend(datos["subtareas"])

    todas_subtareas_desviacion.sort(key=lambda x: abs(x["desviacion_porcentaje"]), reverse=True)

    return {
        "subtareas_analizadas": len(subtareas),
        "proyectos": proyectos_analisis,
        "top_desviaciones": todas_subtareas_desviacion[:10]
    }

