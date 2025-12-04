from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import and_, func
from datetime import datetime, timedelta
from app.database import get_db
from app.models.finanzas import Cuenta, Transaccion, Categoria, Moneda, TipoTransaccion, TipoCategoria
from app.models.proyecto import Proyecto, Subtarea, EstadoProyecto, PrioridadProyecto
from app.models.evento import Evento
from app.models.habito import Habito, RegistroHabito
from app.schemas.dashboard import (
    DashboardSummary,
    MetricasDia,
    MetricasSemana,
    EventSummary,
    TaskSummary,
    ObjetivoProgreso,
    InsightIA
)
from app.services.ai_insights import ai_insights_service

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


@router.get("/summary", response_model=DashboardSummary)
async def get_dashboard_summary(db: Session = Depends(get_db)):
    """
    Obtiene el resumen completo del dashboard con datos reales

    Retorna toda la información necesaria para renderizar el dashboard:
    - Información del usuario y fecha
    - Métricas del día y semana (finanzas reales)
    - Próximos eventos (calendario real)
    - Tareas prioritarias (proyectos reales)
    - Insights basados en datos
    - Progreso de objetivos
    """

    now = datetime.utcnow()
    dias_semana = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"]

    # === FINANZAS ===
    # Obtener balance total de cuentas activas
    cuentas_activas = db.query(Cuenta).filter(
        and_(Cuenta.activa == True, Cuenta.incluir_en_total == True)
    ).all()

    balance_usd = sum(c.saldo_actual for c in cuentas_activas if c.moneda == Moneda.USD)
    balance_bs = sum(c.saldo_actual for c in cuentas_activas if c.moneda == Moneda.BS)

    # Transacciones del mes actual
    inicio_mes = datetime(now.year, now.month, 1)
    if now.month == 12:
        fin_mes = datetime(now.year + 1, 1, 1)
    else:
        fin_mes = datetime(now.year, now.month + 1, 1)

    transacciones_mes = db.query(Transaccion).filter(
        and_(Transaccion.fecha >= inicio_mes, Transaccion.fecha < fin_mes)
    ).all()

    gastos_mes_usd = sum(t.monto for t in transacciones_mes if t.tipo == TipoTransaccion.GASTO and t.moneda == Moneda.USD)
    ingresos_mes_usd = sum(t.monto for t in transacciones_mes if t.tipo == TipoTransaccion.INGRESO and t.moneda == Moneda.USD)

    # === EVENTOS ===
    # Eventos de hoy
    inicio_hoy = datetime(now.year, now.month, now.day)
    fin_hoy = inicio_hoy + timedelta(days=1)

    eventos_hoy = db.query(Evento).filter(
        and_(Evento.fecha_inicio >= inicio_hoy, Evento.fecha_inicio < fin_hoy)
    ).count()

    # === HÁBITOS ===
    # Hábitos activos
    habitos_activos = db.query(Habito).filter(
        and_(
            Habito.activo == True,
            Habito.archivado == False
        )
    ).count()

    # Hábitos completados hoy
    hoy_date = inicio_hoy.date()
    habitos_completados_hoy = db.query(RegistroHabito).filter(
        and_(
            RegistroHabito.fecha == hoy_date,
            RegistroHabito.completado == True
        )
    ).count()

    # Próximo evento
    proximo_evento_db = db.query(Evento).filter(
        Evento.fecha_inicio >= now
    ).order_by(Evento.fecha_inicio.asc()).first()

    proximo_evento = None
    if proximo_evento_db:
        delta = proximo_evento_db.fecha_inicio - now
        horas = int(delta.total_seconds() // 3600)
        minutos = int((delta.total_seconds() % 3600) // 60)

        if horas > 0:
            tiempo_hasta = f"en {horas} hora{'s' if horas > 1 else ''}"
        elif minutos > 0:
            tiempo_hasta = f"en {minutos} minuto{'s' if minutos > 1 else ''}"
        else:
            tiempo_hasta = "ahora"

        proximo_evento = EventSummary(
            id=proximo_evento_db.id,
            titulo=proximo_evento_db.titulo,
            fecha_inicio=proximo_evento_db.fecha_inicio,
            tipo=proximo_evento_db.tipo or "otro",
            tiempo_hasta=tiempo_hasta
        )

    # === PROYECTOS ===
    # Proyectos activos con subtareas pendientes
    proyectos_activos = db.query(Proyecto).filter(
        Proyecto.estado.in_([EstadoProyecto.EN_PROGRESO, EstadoProyecto.PENDIENTE])
    ).order_by(
        Proyecto.prioridad.desc(),
        Proyecto.fecha_limite.asc()
    ).limit(5).all()

    tareas_prioritarias_list = []
    for proyecto in proyectos_activos:
        # Obtener subtareas pendientes del proyecto
        subtareas_pendientes = [s for s in proyecto.subtareas if not s.completada]

        if subtareas_pendientes:
            # Añadir primera subtarea pendiente como tarea prioritaria
            subtarea = subtareas_pendientes[0]
            tareas_prioritarias_list.append(TaskSummary(
                id=subtarea.id,
                nombre=subtarea.nombre,
                prioridad=proyecto.prioridad.value,
                proyecto=proyecto.nombre
            ))
        elif len(tareas_prioritarias_list) < 3:
            # Si no tiene subtareas, añadir el proyecto mismo
            tareas_prioritarias_list.append(TaskSummary(
                id=proyecto.id,
                nombre=proyecto.nombre,
                prioridad=proyecto.prioridad.value,
                proyecto="Proyecto principal"
            ))

        if len(tareas_prioritarias_list) >= 3:
            break

    # Total de proyectos activos
    total_proyectos_activos = db.query(Proyecto).filter(
        Proyecto.estado.in_([EstadoProyecto.EN_PROGRESO, EstadoProyecto.PENDIENTE])
    ).count()

    # === MÉTRICAS SEMANALES ===
    inicio_semana = inicio_hoy - timedelta(days=now.weekday())  # Lunes de esta semana

    # Productividad: subtareas completadas esta semana
    subtareas_completadas_semana = db.query(Subtarea).filter(
        and_(
            Subtarea.completada == True,
            Subtarea.fecha_completado >= inicio_semana,
            Subtarea.fecha_completado < fin_hoy
        )
    ).count()

    total_subtareas_activas = db.query(Subtarea).join(Proyecto).filter(
        Proyecto.estado.in_([EstadoProyecto.EN_PROGRESO, EstadoProyecto.PENDIENTE])
    ).count()

    productividad = int((subtareas_completadas_semana / total_subtareas_activas * 100)) if total_subtareas_activas > 0 else 0

    # Días de ejercicio: días únicos con hábitos de ejercicio completados esta semana
    from app.models.habito import CategoriaHabito
    registros_ejercicio_semana = db.query(func.count(func.distinct(RegistroHabito.fecha))).join(
        Habito, RegistroHabito.habito_id == Habito.id
    ).filter(
        and_(
            Habito.categoria == CategoriaHabito.EJERCICIO,
            RegistroHabito.completado == True,
            RegistroHabito.fecha >= inicio_semana.date(),
            RegistroHabito.fecha < hoy_date
        )
    ).scalar() or 0

    # Progreso de objetivos: proyectos completados vs meta
    progreso_objetivos = int((total_proyectos_activos / 10) * 100) if total_proyectos_activos <= 10 else 100

    # === INSIGHTS CON IA ===
    # Preparar datos para el servicio de AI
    metricas_dia_dict = {
        "eventos_hoy": eventos_hoy,
        "balance_usd": balance_usd,
        "habitos_completados": habitos_completados_hoy,
        "habitos_totales": habitos_activos
    }

    metricas_semana_dict = {
        "productividad": productividad,
        "dias_ejercicio": registros_ejercicio_semana,
        "gastos_totales": gastos_mes_usd,
        "progreso_objetivos": progreso_objetivos
    }

    proyectos_data = [
        {
            "nombre": p.nombre,
            "progreso": p.progreso,
            "estado": p.estado.value,
            "prioridad": p.prioridad.value
        }
        for p in proyectos_activos[:5]
    ]

    finanzas_data = {
        "balance_total": balance_usd,
        "gastos_mes": gastos_mes_usd,
        "ingresos_mes": ingresos_mes_usd
    }

    habitos_data = {
        "completados_hoy": habitos_completados_hoy,
        "total_activos": habitos_activos,
        "racha_promedio": 0  # TODO: Calcular racha promedio
    }

    # Generar insights con IA (o fallback si no está disponible)
    try:
        insights_raw = await ai_insights_service.generar_insights_dashboard(
            metricas_dia=metricas_dia_dict,
            metricas_semana=metricas_semana_dict,
            proyectos=proyectos_data,
            finanzas=finanzas_data,
            habitos=habitos_data
        )
        insights_list = [InsightIA(**insight) for insight in insights_raw]
    except Exception as e:
        print(f"Error generando insights: {e}")
        # Fallback: insights básicos
        insights_list = [
            InsightIA(
                tipo="info",
                emoji="📊",
                mensaje="Dashboard actualizado con tus datos más recientes"
            )
        ]

    return DashboardSummary(
        # Información general
        nombre_usuario="Arlex",
        fecha_actual=now,
        dia_semana=dias_semana[now.weekday()],
        ubicacion="Chicago, Illinois",
        clima="Nublado",
        temperatura="18°C",

        # Métricas del día - DATOS REALES
        metricas_dia=MetricasDia(
            eventos_hoy=eventos_hoy,
            balance_usd=round(balance_usd, 2),
            balance_bs=round(balance_bs, 2),
            habitos_completados=habitos_completados_hoy,
            habitos_totales=habitos_activos,
            tareas_prioritarias=len(tareas_prioritarias_list)
        ),

        # Próximo evento - DATOS REALES
        proximo_evento=proximo_evento,

        # Tareas prioritarias - DATOS REALES
        tareas_prioritarias=tareas_prioritarias_list,

        # Métricas semanales - DATOS REALES
        metricas_semana=MetricasSemana(
            productividad=productividad,
            promedio_sueno=0,  # TODO: Implementar módulo de sueño
            dias_ejercicio=registros_ejercicio_semana,
            gastos_totales=round(gastos_mes_usd, 2),
            tiempo_lectura=0,  # TODO: Implementar módulo de lectura
            progreso_objetivos=progreso_objetivos
        ),

        # Insights de IA - DATOS REALES
        insights_ia=insights_list,

        # Progreso de objetivos clave - DATOS REALES
        objetivos_clave=[
            ObjetivoProgreso(
                id="obj_finanzas",
                titulo="Balance Total",
                progreso=int(min((balance_usd / 5000) * 100, 100)) if balance_usd > 0 else 0,
                valor_actual=round(balance_usd, 2),
                valor_objetivo=5000.00,
                emoji="💰"
            ),
            ObjetivoProgreso(
                id="obj_proyectos",
                titulo="Proyectos Activos",
                progreso=int((total_proyectos_activos / 10) * 100) if total_proyectos_activos > 0 else 0,
                valor_actual=float(total_proyectos_activos),
                valor_objetivo=10.0,
                emoji="📋"
            ),
            ObjetivoProgreso(
                id="obj_eventos",
                titulo="Eventos del Mes",
                progreso=int((eventos_hoy / 5) * 100) if eventos_hoy > 0 else 0,
                valor_actual=float(eventos_hoy),
                valor_objetivo=5.0,
                emoji="📅"
            )
        ]
    )


@router.get("/health")
async def dashboard_health():
    """Health check para el módulo de dashboard"""
    return {"status": "healthy", "module": "dashboard"}
