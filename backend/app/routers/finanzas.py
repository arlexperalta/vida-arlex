"""
Router de Finanzas

Endpoints para gestión de cuentas, categorías y transacciones financieras.
"""
from fastapi import APIRouter, Depends, HTTPException, Query, Path, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from sqlalchemy import and_, or_, func, extract
from typing import List, Optional
from datetime import datetime, timedelta
import csv
from io import StringIO, BytesIO
from openpyxl import Workbook
from openpyxl.styles import Font, Alignment, PatternFill, Border, Side
from openpyxl.utils import get_column_letter
import matplotlib
matplotlib.use('Agg')  # Usar backend sin GUI
import matplotlib.pyplot as plt
from reportlab.lib.pagesizes import letter, A4
from reportlab.lib import colors
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer, PageBreak, Image
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_RIGHT

from app.database import get_db
from app.models.finanzas import (
    Cuenta, Categoria, Transaccion, TipoCuenta, Moneda, TipoTransaccion, TipoCategoria,
    Presupuesto, MetaAhorro, TransaccionRecurrente, Frecuencia, EstadoMeta
)
from app.schemas.finanzas import (
    CuentaCreate, CuentaUpdate, CuentaResponse,
    CategoriaCreate, CategoriaUpdate, CategoriaResponse,
    TransaccionCreate, TransaccionUpdate, TransaccionResponse, TransaccionResponseSimple, TransaccionesListResponse,
    EstadisticasFinanzas, ResumenCuenta, GastoPorCategoria,
    DatosGraficas, DatoMensual, DatoCategoria,
    PresupuestoCreate, PresupuestoUpdate, PresupuestoResponse, PresupuestoConGasto,
    MetaAhorroCreate, MetaAhorroUpdate, MetaAhorroResponse,
    TransaccionRecurrenteCreate, TransaccionRecurrenteUpdate, TransaccionRecurrenteResponse
)

router = APIRouter(
    prefix="/api/finanzas",
    tags=["finanzas"],
    responses={404: {"description": "No encontrado"}}
)


# ============================================================================
# Health Check
# ============================================================================

@router.get("/health")
def health_check():
    """Verificar estado del módulo de finanzas"""
    return {
        "status": "ok",
        "module": "finanzas",
        "timestamp": datetime.utcnow().isoformat()
    }


# ============================================================================
# Endpoints de Cuentas
# ============================================================================

@router.post("/cuentas", response_model=CuentaResponse, status_code=status.HTTP_201_CREATED)
def crear_cuenta(cuenta: CuentaCreate, db: Session = Depends(get_db)):
    """Crear una nueva cuenta financiera"""
    nueva_cuenta = Cuenta(**cuenta.dict())
    nueva_cuenta.saldo_actual = cuenta.saldo_inicial
    db.add(nueva_cuenta)
    db.commit()
    db.refresh(nueva_cuenta)
    return nueva_cuenta


@router.get("/cuentas", response_model=List[CuentaResponse])
def obtener_cuentas(
    tipo: Optional[TipoCuenta] = Query(None, description="Filtrar por tipo de cuenta"),
    moneda: Optional[Moneda] = Query(None, description="Filtrar por moneda"),
    activa: Optional[bool] = Query(None, description="Filtrar por estado activo"),
    db: Session = Depends(get_db)
):
    """Obtener lista de cuentas con filtros opcionales"""
    query = db.query(Cuenta)

    if tipo:
        query = query.filter(Cuenta.tipo == tipo)
    if moneda:
        query = query.filter(Cuenta.moneda == moneda)
    if activa is not None:
        query = query.filter(Cuenta.activa == activa)

    return query.order_by(Cuenta.fecha_creacion.desc()).all()


@router.get("/cuentas/{cuenta_id}", response_model=CuentaResponse)
def obtener_cuenta(cuenta_id: str, db: Session = Depends(get_db)):
    """Obtener una cuenta por ID"""
    cuenta = db.query(Cuenta).filter(Cuenta.id == cuenta_id).first()
    if not cuenta:
        raise HTTPException(status_code=404, detail="Cuenta no encontrada")
    return cuenta


@router.put("/cuentas/{cuenta_id}", response_model=CuentaResponse)
def actualizar_cuenta(cuenta_id: str, cuenta_update: CuentaUpdate, db: Session = Depends(get_db)):
    """Actualizar una cuenta existente"""
    cuenta = db.query(Cuenta).filter(Cuenta.id == cuenta_id).first()
    if not cuenta:
        raise HTTPException(status_code=404, detail="Cuenta no encontrada")

    # Actualizar solo los campos proporcionados
    for field, value in cuenta_update.dict(exclude_unset=True).items():
        setattr(cuenta, field, value)

    cuenta.fecha_actualizacion = datetime.utcnow()
    db.commit()
    db.refresh(cuenta)
    return cuenta


@router.delete("/cuentas/{cuenta_id}", status_code=status.HTTP_204_NO_CONTENT)
def eliminar_cuenta(cuenta_id: str, db: Session = Depends(get_db)):
    """Eliminar una cuenta"""
    cuenta = db.query(Cuenta).filter(Cuenta.id == cuenta_id).first()
    if not cuenta:
        raise HTTPException(status_code=404, detail="Cuenta no encontrada")

    # Verificar que no tenga transacciones asociadas
    num_transacciones = db.query(func.count(Transaccion.id)).filter(
        or_(Transaccion.cuenta_id == cuenta_id, Transaccion.cuenta_destino_id == cuenta_id)
    ).scalar()

    if num_transacciones > 0:
        raise HTTPException(
            status_code=400,
            detail=f"No se puede eliminar la cuenta. Tiene {num_transacciones} transacciones asociadas."
        )

    db.delete(cuenta)
    db.commit()
    return None


# ============================================================================
# Endpoints de Categorías
# ============================================================================

@router.post("/categorias", response_model=CategoriaResponse, status_code=status.HTTP_201_CREATED)
def crear_categoria(categoria: CategoriaCreate, db: Session = Depends(get_db)):
    """Crear una nueva categoría"""
    nueva_categoria = Categoria(**categoria.dict())
    db.add(nueva_categoria)
    db.commit()
    db.refresh(nueva_categoria)
    return nueva_categoria


@router.get("/categorias", response_model=List[CategoriaResponse])
def obtener_categorias(
    tipo: Optional[TipoCategoria] = Query(None, description="Filtrar por tipo (ingreso/gasto)"),
    activa: Optional[bool] = Query(None, description="Filtrar por estado activo"),
    db: Session = Depends(get_db)
):
    """Obtener lista de categorías con filtros opcionales"""
    query = db.query(Categoria)

    if tipo:
        query = query.filter(Categoria.tipo == tipo)
    if activa is not None:
        query = query.filter(Categoria.activa == activa)

    return query.order_by(Categoria.nombre.asc()).all()


@router.get("/categorias/{categoria_id}", response_model=CategoriaResponse)
def obtener_categoria(categoria_id: str, db: Session = Depends(get_db)):
    """Obtener una categoría por ID"""
    categoria = db.query(Categoria).filter(Categoria.id == categoria_id).first()
    if not categoria:
        raise HTTPException(status_code=404, detail="Categoría no encontrada")
    return categoria


@router.put("/categorias/{categoria_id}", response_model=CategoriaResponse)
def actualizar_categoria(categoria_id: str, categoria_update: CategoriaUpdate, db: Session = Depends(get_db)):
    """Actualizar una categoría existente"""
    categoria = db.query(Categoria).filter(Categoria.id == categoria_id).first()
    if not categoria:
        raise HTTPException(status_code=404, detail="Categoría no encontrada")

    for field, value in categoria_update.dict(exclude_unset=True).items():
        setattr(categoria, field, value)

    db.commit()
    db.refresh(categoria)
    return categoria


@router.delete("/categorias/{categoria_id}", status_code=status.HTTP_204_NO_CONTENT)
def eliminar_categoria(categoria_id: str, db: Session = Depends(get_db)):
    """Eliminar una categoría"""
    categoria = db.query(Categoria).filter(Categoria.id == categoria_id).first()
    if not categoria:
        raise HTTPException(status_code=404, detail="Categoría no encontrada")

    # Verificar que no tenga transacciones asociadas
    num_transacciones = db.query(func.count(Transaccion.id)).filter(
        Transaccion.categoria_id == categoria_id
    ).scalar()

    if num_transacciones > 0:
        raise HTTPException(
            status_code=400,
            detail=f"No se puede eliminar la categoría. Tiene {num_transacciones} transacciones asociadas."
        )

    db.delete(categoria)
    db.commit()
    return None


# ============================================================================
# Endpoints de Transacciones
# ============================================================================

def actualizar_saldo_cuenta(db: Session, cuenta_id: str, monto: float, operacion: str):
    """
    Actualizar el saldo de una cuenta
    operacion: 'sumar' o 'restar'
    """
    cuenta = db.query(Cuenta).filter(Cuenta.id == cuenta_id).first()
    if not cuenta:
        return

    if operacion == 'sumar':
        cuenta.saldo_actual += monto
    elif operacion == 'restar':
        cuenta.saldo_actual -= monto

    cuenta.fecha_actualizacion = datetime.utcnow()


@router.post("/transacciones", response_model=TransaccionResponse, status_code=status.HTTP_201_CREATED)
def crear_transaccion(transaccion: TransaccionCreate, db: Session = Depends(get_db)):
    """Crear una nueva transacción y actualizar saldos"""
    # Verificar que la cuenta existe
    cuenta = db.query(Cuenta).filter(Cuenta.id == transaccion.cuenta_id).first()
    if not cuenta:
        raise HTTPException(status_code=404, detail="Cuenta no encontrada")

    # Verificar cuenta destino si es transferencia
    if transaccion.tipo == TipoTransaccion.TRANSFERENCIA:
        if not transaccion.cuenta_destino_id:
            raise HTTPException(status_code=400, detail="Las transferencias requieren cuenta destino")

        cuenta_destino = db.query(Cuenta).filter(Cuenta.id == transaccion.cuenta_destino_id).first()
        if not cuenta_destino:
            raise HTTPException(status_code=404, detail="Cuenta destino no encontrada")

    # Verificar categoría si es ingreso o gasto
    if transaccion.tipo in [TipoTransaccion.INGRESO, TipoTransaccion.GASTO]:
        if not transaccion.categoria_id:
            raise HTTPException(status_code=400, detail=f"{transaccion.tipo.value} requiere una categoría")

        categoria = db.query(Categoria).filter(Categoria.id == transaccion.categoria_id).first()
        if not categoria:
            raise HTTPException(status_code=404, detail="Categoría no encontrada")

    # Crear la transacción
    nueva_transaccion = Transaccion(**transaccion.dict())
    db.add(nueva_transaccion)

    # Actualizar saldos según el tipo de transacción
    if transaccion.tipo == TipoTransaccion.INGRESO:
        actualizar_saldo_cuenta(db, transaccion.cuenta_id, transaccion.monto, 'sumar')

    elif transaccion.tipo == TipoTransaccion.GASTO:
        actualizar_saldo_cuenta(db, transaccion.cuenta_id, transaccion.monto, 'restar')

    elif transaccion.tipo == TipoTransaccion.TRANSFERENCIA:
        # Restar de cuenta origen
        actualizar_saldo_cuenta(db, transaccion.cuenta_id, transaccion.monto, 'restar')
        # Sumar a cuenta destino
        actualizar_saldo_cuenta(db, transaccion.cuenta_destino_id, transaccion.monto, 'sumar')

    db.commit()
    db.refresh(nueva_transaccion)
    return nueva_transaccion


@router.get("/transacciones", response_model=TransaccionesListResponse)
def obtener_transacciones(
    tipo: Optional[TipoTransaccion] = Query(None, description="Filtrar por tipo"),
    cuenta_id: Optional[str] = Query(None, description="Filtrar por cuenta"),
    categoria_id: Optional[str] = Query(None, description="Filtrar por categoría"),
    moneda: Optional[Moneda] = Query(None, description="Filtrar por moneda"),
    fecha_desde: Optional[datetime] = Query(None, description="Fecha desde (ISO)"),
    fecha_hasta: Optional[datetime] = Query(None, description="Fecha hasta (ISO)"),
    busqueda: Optional[str] = Query(None, description="Buscar en descripción y notas"),
    orden: Optional[str] = Query("fecha_desc", description="Orden: fecha_desc, fecha_asc, monto_desc, monto_asc"),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    db: Session = Depends(get_db)
):
    """Obtener transacciones con filtros, búsqueda y paginación"""
    query = db.query(Transaccion)

    # Aplicar filtros
    if tipo:
        query = query.filter(Transaccion.tipo == tipo)
    if cuenta_id:
        query = query.filter(
            or_(Transaccion.cuenta_id == cuenta_id, Transaccion.cuenta_destino_id == cuenta_id)
        )
    if categoria_id:
        query = query.filter(Transaccion.categoria_id == categoria_id)
    if moneda:
        query = query.filter(Transaccion.moneda == moneda)
    if fecha_desde:
        query = query.filter(Transaccion.fecha >= fecha_desde)
    if fecha_hasta:
        query = query.filter(Transaccion.fecha <= fecha_hasta)

    # Búsqueda por texto en descripción y notas
    if busqueda:
        busqueda_pattern = f"%{busqueda}%"
        query = query.filter(
            or_(
                Transaccion.descripcion.ilike(busqueda_pattern),
                Transaccion.notas.ilike(busqueda_pattern)
            )
        )

    # Aplicar ordenamiento
    if orden == "fecha_desc":
        query = query.order_by(Transaccion.fecha.desc())
    elif orden == "fecha_asc":
        query = query.order_by(Transaccion.fecha.asc())
    elif orden == "monto_desc":
        query = query.order_by(Transaccion.monto.desc())
    elif orden == "monto_asc":
        query = query.order_by(Transaccion.monto.asc())
    else:
        query = query.order_by(Transaccion.fecha.desc())  # Por defecto

    total = query.count()
    transacciones = query.offset(skip).limit(limit).all()

    return {
        "total": total,
        "transacciones": transacciones
    }


@router.get("/transacciones/{transaccion_id}", response_model=TransaccionResponse)
def obtener_transaccion(transaccion_id: str, db: Session = Depends(get_db)):
    """Obtener una transacción por ID"""
    transaccion = db.query(Transaccion).filter(Transaccion.id == transaccion_id).first()
    if not transaccion:
        raise HTTPException(status_code=404, detail="Transacción no encontrada")
    return transaccion


@router.put("/transacciones/{transaccion_id}", response_model=TransaccionResponse)
def actualizar_transaccion(
    transaccion_id: str,
    transaccion_update: TransaccionUpdate,
    db: Session = Depends(get_db)
):
    """Actualizar una transacción existente"""
    transaccion = db.query(Transaccion).filter(Transaccion.id == transaccion_id).first()
    if not transaccion:
        raise HTTPException(status_code=404, detail="Transacción no encontrada")

    # Guardar valores anteriores para revertir saldos
    monto_anterior = transaccion.monto
    tipo_anterior = transaccion.tipo
    cuenta_id_anterior = transaccion.cuenta_id
    cuenta_destino_id_anterior = transaccion.cuenta_destino_id

    # Revertir el efecto de la transacción anterior en los saldos
    if tipo_anterior == TipoTransaccion.INGRESO:
        actualizar_saldo_cuenta(db, cuenta_id_anterior, monto_anterior, 'restar')
    elif tipo_anterior == TipoTransaccion.GASTO:
        actualizar_saldo_cuenta(db, cuenta_id_anterior, monto_anterior, 'sumar')
    elif tipo_anterior == TipoTransaccion.TRANSFERENCIA:
        actualizar_saldo_cuenta(db, cuenta_id_anterior, monto_anterior, 'sumar')
        actualizar_saldo_cuenta(db, cuenta_destino_id_anterior, monto_anterior, 'restar')

    # Actualizar campos de la transacción
    for field, value in transaccion_update.dict(exclude_unset=True).items():
        setattr(transaccion, field, value)

    # Aplicar nuevo efecto en los saldos
    if transaccion.tipo == TipoTransaccion.INGRESO:
        actualizar_saldo_cuenta(db, transaccion.cuenta_id, transaccion.monto, 'sumar')
    elif transaccion.tipo == TipoTransaccion.GASTO:
        actualizar_saldo_cuenta(db, transaccion.cuenta_id, transaccion.monto, 'restar')
    elif transaccion.tipo == TipoTransaccion.TRANSFERENCIA:
        actualizar_saldo_cuenta(db, transaccion.cuenta_id, transaccion.monto, 'restar')
        actualizar_saldo_cuenta(db, transaccion.cuenta_destino_id, transaccion.monto, 'sumar')

    db.commit()
    db.refresh(transaccion)
    return transaccion


@router.delete("/transacciones/{transaccion_id}", status_code=status.HTTP_204_NO_CONTENT)
def eliminar_transaccion(transaccion_id: str, db: Session = Depends(get_db)):
    """Eliminar una transacción y revertir los cambios en saldos"""
    transaccion = db.query(Transaccion).filter(Transaccion.id == transaccion_id).first()
    if not transaccion:
        raise HTTPException(status_code=404, detail="Transacción no encontrada")

    # Revertir el efecto en los saldos
    if transaccion.tipo == TipoTransaccion.INGRESO:
        actualizar_saldo_cuenta(db, transaccion.cuenta_id, transaccion.monto, 'restar')
    elif transaccion.tipo == TipoTransaccion.GASTO:
        actualizar_saldo_cuenta(db, transaccion.cuenta_id, transaccion.monto, 'sumar')
    elif transaccion.tipo == TipoTransaccion.TRANSFERENCIA:
        actualizar_saldo_cuenta(db, transaccion.cuenta_id, transaccion.monto, 'sumar')
        actualizar_saldo_cuenta(db, transaccion.cuenta_destino_id, transaccion.monto, 'restar')

    db.delete(transaccion)
    db.commit()
    return None


@router.get("/exportar")
def exportar_transacciones_csv(
    tipo: Optional[TipoTransaccion] = Query(None, description="Filtrar por tipo"),
    cuenta_id: Optional[str] = Query(None, description="Filtrar por cuenta"),
    categoria_id: Optional[str] = Query(None, description="Filtrar por categoría"),
    moneda: Optional[Moneda] = Query(None, description="Filtrar por moneda"),
    fecha_desde: Optional[datetime] = Query(None, description="Fecha desde (ISO)"),
    fecha_hasta: Optional[datetime] = Query(None, description="Fecha hasta (ISO)"),
    busqueda: Optional[str] = Query(None, description="Buscar en descripción y notas"),
    orden: Optional[str] = Query("fecha_desc", description="Orden: fecha_desc, fecha_asc, monto_desc, monto_asc"),
    db: Session = Depends(get_db)
):
    """
    Exportar transacciones a CSV con los mismos filtros que la lista de transacciones
    """
    # Aplicar los mismos filtros que en obtener_transacciones
    query = db.query(Transaccion)

    if tipo:
        query = query.filter(Transaccion.tipo == tipo)
    if cuenta_id:
        query = query.filter(
            or_(Transaccion.cuenta_id == cuenta_id, Transaccion.cuenta_destino_id == cuenta_id)
        )
    if categoria_id:
        query = query.filter(Transaccion.categoria_id == categoria_id)
    if moneda:
        query = query.filter(Transaccion.moneda == moneda)
    if fecha_desde:
        query = query.filter(Transaccion.fecha >= fecha_desde)
    if fecha_hasta:
        query = query.filter(Transaccion.fecha <= fecha_hasta)

    if busqueda:
        busqueda_pattern = f"%{busqueda}%"
        query = query.filter(
            or_(
                Transaccion.descripcion.ilike(busqueda_pattern),
                Transaccion.notas.ilike(busqueda_pattern)
            )
        )

    # Aplicar ordenamiento
    if orden == "fecha_desc":
        query = query.order_by(Transaccion.fecha.desc())
    elif orden == "fecha_asc":
        query = query.order_by(Transaccion.fecha.asc())
    elif orden == "monto_desc":
        query = query.order_by(Transaccion.monto.desc())
    elif orden == "monto_asc":
        query = query.order_by(Transaccion.monto.asc())
    else:
        query = query.order_by(Transaccion.fecha.desc())

    transacciones = query.all()

    # Crear CSV en memoria
    output = StringIO()
    writer = csv.writer(output)

    # Escribir encabezados
    writer.writerow([
        'Fecha',
        'Tipo',
        'Monto',
        'Moneda',
        'Categoría',
        'Cuenta',
        'Cuenta Destino',
        'Descripción',
        'Notas',
        'Tasa de Cambio',
        'Foto Recibo'
    ])

    # Escribir datos
    for t in transacciones:
        # Obtener nombre de categoría
        categoria_nombre = ''
        if t.categoria_id:
            categoria = db.query(Categoria).filter(Categoria.id == t.categoria_id).first()
            if categoria:
                categoria_nombre = categoria.nombre

        # Obtener nombre de cuenta
        cuenta_nombre = ''
        if t.cuenta_id:
            cuenta = db.query(Cuenta).filter(Cuenta.id == t.cuenta_id).first()
            if cuenta:
                cuenta_nombre = cuenta.nombre

        # Obtener nombre de cuenta destino
        cuenta_destino_nombre = ''
        if t.cuenta_destino_id:
            cuenta_destino = db.query(Cuenta).filter(Cuenta.id == t.cuenta_destino_id).first()
            if cuenta_destino:
                cuenta_destino_nombre = cuenta_destino.nombre

        writer.writerow([
            t.fecha.strftime('%Y-%m-%d %H:%M:%S') if t.fecha else '',
            t.tipo.value if t.tipo else '',
            f'{t.monto:.2f}',
            t.moneda.value if t.moneda else '',
            categoria_nombre,
            cuenta_nombre,
            cuenta_destino_nombre,
            t.descripcion or '',
            t.notas or '',
            f'{t.tasa_cambio:.2f}' if t.tasa_cambio else '',
            t.foto_recibo or ''
        ])

    # Preparar respuesta
    output.seek(0)

    # Generar nombre de archivo con fecha actual
    fecha_actual = datetime.utcnow().strftime('%Y%m%d_%H%M%S')
    filename = f'transacciones_{fecha_actual}.csv'

    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={
            "Content-Disposition": f"attachment; filename={filename}"
        }
    )


@router.get("/exportar-excel")
def exportar_transacciones_excel(
    tipo: Optional[TipoTransaccion] = Query(None, description="Filtrar por tipo"),
    cuenta_id: Optional[str] = Query(None, description="Filtrar por cuenta"),
    categoria_id: Optional[str] = Query(None, description="Filtrar por categoría"),
    moneda: Optional[Moneda] = Query(None, description="Filtrar por moneda"),
    fecha_desde: Optional[datetime] = Query(None, description="Fecha desde (ISO)"),
    fecha_hasta: Optional[datetime] = Query(None, description="Fecha hasta (ISO)"),
    busqueda: Optional[str] = Query(None, description="Buscar en descripción y notas"),
    orden: Optional[str] = Query("fecha_desc", description="Orden: fecha_desc, fecha_asc, monto_desc, monto_asc"),
    db: Session = Depends(get_db)
):
    """
    Exportar transacciones a Excel (XLSX) con formato profesional
    """
    # Aplicar los mismos filtros que en obtener_transacciones
    query = db.query(Transaccion)

    if tipo:
        query = query.filter(Transaccion.tipo == tipo)
    if cuenta_id:
        query = query.filter(
            or_(Transaccion.cuenta_id == cuenta_id, Transaccion.cuenta_destino_id == cuenta_id)
        )
    if categoria_id:
        query = query.filter(Transaccion.categoria_id == categoria_id)
    if moneda:
        query = query.filter(Transaccion.moneda == moneda)
    if fecha_desde:
        query = query.filter(Transaccion.fecha >= fecha_desde)
    if fecha_hasta:
        query = query.filter(Transaccion.fecha <= fecha_hasta)
    if busqueda:
        busqueda_pattern = f"%{busqueda}%"
        query = query.filter(
            or_(
                Transaccion.descripcion.ilike(busqueda_pattern),
                Transaccion.notas.ilike(busqueda_pattern)
            )
        )

    # Aplicar ordenamiento
    if orden == "fecha_desc":
        query = query.order_by(Transaccion.fecha.desc())
    elif orden == "fecha_asc":
        query = query.order_by(Transaccion.fecha.asc())
    elif orden == "monto_desc":
        query = query.order_by(Transaccion.monto.desc())
    elif orden == "monto_asc":
        query = query.order_by(Transaccion.monto.asc())
    else:
        query = query.order_by(Transaccion.fecha.desc())

    transacciones = query.all()

    # Crear un nuevo libro de Excel
    wb = Workbook()
    ws = wb.active
    ws.title = "Transacciones"

    # Estilos
    header_font = Font(bold=True, color="FFFFFF", size=12)
    header_fill = PatternFill(start_color="366092", end_color="366092", fill_type="solid")
    header_alignment = Alignment(horizontal="center", vertical="center")
    border = Border(
        left=Side(style='thin'),
        right=Side(style='thin'),
        top=Side(style='thin'),
        bottom=Side(style='thin')
    )

    # Encabezados
    headers = ['Fecha', 'Tipo', 'Monto', 'Moneda', 'Categoría', 'Cuenta', 'Cuenta Destino',
               'Descripción', 'Notas', 'Tasa de Cambio']

    for col, header in enumerate(headers, start=1):
        cell = ws.cell(row=1, column=col, value=header)
        cell.font = header_font
        cell.fill = header_fill
        cell.alignment = header_alignment
        cell.border = border

    # Escribir datos
    for row_idx, t in enumerate(transacciones, start=2):
        # Obtener información relacionada
        categoria_nombre = ''
        if t.categoria_id:
            categoria = db.query(Categoria).filter(Categoria.id == t.categoria_id).first()
            if categoria:
                categoria_nombre = categoria.nombre

        cuenta_nombre = ''
        if t.cuenta_id:
            cuenta = db.query(Cuenta).filter(Cuenta.id == t.cuenta_id).first()
            if cuenta:
                cuenta_nombre = cuenta.nombre

        cuenta_destino_nombre = ''
        if t.cuenta_destino_id:
            cuenta_destino = db.query(Cuenta).filter(Cuenta.id == t.cuenta_destino_id).first()
            if cuenta_destino:
                cuenta_destino_nombre = cuenta_destino.nombre

        # Datos de la fila
        row_data = [
            t.fecha.strftime('%Y-%m-%d %H:%M:%S') if t.fecha else '',
            t.tipo.value if t.tipo else '',
            t.monto,
            t.moneda.value if t.moneda else '',
            categoria_nombre,
            cuenta_nombre,
            cuenta_destino_nombre,
            t.descripcion or '',
            t.notas or '',
            t.tasa_cambio if t.tasa_cambio else ''
        ]

        for col, value in enumerate(row_data, start=1):
            cell = ws.cell(row=row_idx, column=col, value=value)
            cell.border = border

            # Alineación para números
            if col == 3:  # Monto
                cell.number_format = '#,##0.00'
                cell.alignment = Alignment(horizontal="right")
            elif col == 10:  # Tasa de cambio
                if value:
                    cell.number_format = '#,##0.00'
                cell.alignment = Alignment(horizontal="right")

    # Ajustar ancho de columnas
    column_widths = [20, 15, 12, 10, 20, 20, 20, 40, 40, 15]
    for i, width in enumerate(column_widths, start=1):
        ws.column_dimensions[get_column_letter(i)].width = width

    # Agregar totales
    total_row = len(transacciones) + 2
    ws.cell(row=total_row, column=1, value="TOTAL").font = Font(bold=True)

    # Calcular totales por moneda
    total_usd = sum(t.monto for t in transacciones if t.moneda == Moneda.USD)
    total_bs = sum(t.monto for t in transacciones if t.moneda == Moneda.BS)

    ws.cell(row=total_row, column=3, value=total_usd if moneda == Moneda.USD else total_bs if moneda == Moneda.BS else '').font = Font(bold=True)
    ws.cell(row=total_row, column=3).number_format = '#,##0.00'

    # Guardar en memoria
    output = BytesIO()
    wb.save(output)
    output.seek(0)

    # Generar nombre de archivo con fecha actual
    fecha_actual = datetime.utcnow().strftime('%Y%m%d_%H%M%S')
    filename = f'transacciones_{fecha_actual}.xlsx'

    return StreamingResponse(
        output,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={
            "Content-Disposition": f"attachment; filename={filename}"
        }
    )


@router.get("/reporte-pdf")
def generar_reporte_pdf(
    mes: Optional[int] = Query(None, ge=1, le=12, description="Mes (1-12)"),
    año: Optional[int] = Query(None, ge=2000, le=2100, description="Año"),
    db: Session = Depends(get_db)
):
    """
    Generar reporte financiero mensual en PDF con gráficas
    """
    # Si no se especifica mes/año, usar el actual
    hoy = datetime.utcnow()
    mes = mes or hoy.month
    año = año or hoy.year

    # Calcular fechas del período
    inicio_mes = datetime(año, mes, 1)
    if mes == 12:
        fin_mes = datetime(año + 1, 1, 1)
    else:
        fin_mes = datetime(año, mes + 1, 1)

    # Obtener transacciones del mes
    transacciones = db.query(Transaccion).filter(
        and_(Transaccion.fecha >= inicio_mes, Transaccion.fecha < fin_mes)
    ).all()

    # Calcular estadísticas
    ingresos_usd = sum(t.monto for t in transacciones if t.tipo == TipoTransaccion.INGRESO and t.moneda == Moneda.USD)
    gastos_usd = sum(t.monto for t in transacciones if t.tipo == TipoTransaccion.GASTO and t.moneda == Moneda.USD)
    balance_usd = ingresos_usd - gastos_usd

    ingresos_bs = sum(t.monto for t in transacciones if t.tipo == TipoTransaccion.INGRESO and t.moneda == Moneda.BS)
    gastos_bs = sum(t.monto for t in transacciones if t.tipo == TipoTransaccion.GASTO and t.moneda == Moneda.BS)
    balance_bs = ingresos_bs - gastos_bs

    # Crear gráficas
    temp_charts = []

    # Gráfica 1: Ingresos vs Gastos
    fig, ax = plt.subplots(figsize=(8, 5))
    categorias_grafica = ['Ingresos USD', 'Gastos USD', 'Balance USD']
    valores = [ingresos_usd, gastos_usd, abs(balance_usd)]
    colores = ['#10b981', '#ef4444', '#3b82f6' if balance_usd >= 0 else '#f59e0b']

    ax.bar(categorias_grafica, valores, color=colores)
    ax.set_ylabel('Monto (USD)')
    ax.set_title(f'Resumen Financiero - {mes}/{año}')
    ax.grid(axis='y', alpha=0.3)

    # Guardar gráfica
    chart1_path = BytesIO()
    plt.tight_layout()
    plt.savefig(chart1_path, format='png', dpi=100, bbox_inches='tight')
    plt.close()
    chart1_path.seek(0)
    temp_charts.append(chart1_path)

    # Gráfica 2: Gastos por categoría
    gastos_por_categoria = db.query(
        Categoria.nombre,
        func.sum(Transaccion.monto).label('total')
    ).join(
        Transaccion, Transaccion.categoria_id == Categoria.id
    ).filter(
        and_(
            Transaccion.tipo == TipoTransaccion.GASTO,
            Transaccion.fecha >= inicio_mes,
            Transaccion.fecha < fin_mes,
            Transaccion.moneda == Moneda.USD
        )
    ).group_by(Categoria.id).all()

    if gastos_por_categoria:
        fig, ax = plt.subplots(figsize=(8, 5))
        categorias = [cat[0] for cat in gastos_por_categoria]
        montos = [float(cat[1]) for cat in gastos_por_categoria]

        ax.pie(montos, labels=categorias, autopct='%1.1f%%', startangle=90)
        ax.set_title('Distribución de Gastos por Categoría (USD)')

        chart2_path = BytesIO()
        plt.tight_layout()
        plt.savefig(chart2_path, format='png', dpi=100, bbox_inches='tight')
        plt.close()
        chart2_path.seek(0)
        temp_charts.append(chart2_path)

    # Crear PDF
    output = BytesIO()
    doc = SimpleDocTemplate(output, pagesize=letter, rightMargin=72, leftMargin=72,
                            topMargin=72, bottomMargin=18)

    # Estilos
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        'CustomTitle',
        parent=styles['Heading1'],
        fontSize=24,
        textColor=colors.HexColor('#1f2937'),
        spaceAfter=30,
        alignment=TA_CENTER
    )

    heading_style = ParagraphStyle(
        'CustomHeading',
        parent=styles['Heading2'],
        fontSize=16,
        textColor=colors.HexColor('#374151'),
        spaceAfter=12,
        spaceBefore=12
    )

    # Contenido del PDF
    elements = []

    # Título
    title = Paragraph(f"Reporte Financiero - {mes}/{año}", title_style)
    elements.append(title)
    elements.append(Spacer(1, 0.3*inch))

    # Resumen
    resumen_heading = Paragraph("Resumen Mensual", heading_style)
    elements.append(resumen_heading)

    resumen_data = [
        ['Concepto', 'USD', 'Bs'],
        ['Ingresos', f'${ingresos_usd:,.2f}', f'Bs {ingresos_bs:,.2f}'],
        ['Gastos', f'${gastos_usd:,.2f}', f'Bs {gastos_bs:,.2f}'],
        ['Balance', f'${balance_usd:,.2f}', f'Bs {balance_bs:,.2f}'],
        ['Transacciones', str(len(transacciones)), '']
    ]

    resumen_table = Table(resumen_data, colWidths=[2.5*inch, 1.5*inch, 1.5*inch])
    resumen_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#366092')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 12),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
        ('BACKGROUND', (0, 1), (-1, -1), colors.white),
        ('GRID', (0, 0), (-1, -1), 1, colors.grey),
        ('FONTNAME', (0, -1), (-1, -1), 'Helvetica-Bold'),
        ('ROWBACKGROUNDS', (0, 1), (-1, -2), [colors.white, colors.lightgrey])
    ]))

    elements.append(resumen_table)
    elements.append(Spacer(1, 0.5*inch))

    # Gráficas
    if temp_charts:
        graficas_heading = Paragraph("Análisis Visual", heading_style)
        elements.append(graficas_heading)

        for chart_path in temp_charts:
            img = Image(chart_path, width=5*inch, height=3*inch)
            elements.append(img)
            elements.append(Spacer(1, 0.3*inch))

    # Top transacciones
    elements.append(PageBreak())
    trans_heading = Paragraph("Principales Transacciones", heading_style)
    elements.append(trans_heading)

    # Ordenar por monto y tomar las 10 principales
    top_transacciones = sorted(transacciones, key=lambda x: x.monto, reverse=True)[:10]

    trans_data = [['Fecha', 'Tipo', 'Descripción', 'Monto']]
    for t in top_transacciones:
        trans_data.append([
            t.fecha.strftime('%Y-%m-%d'),
            t.tipo.value,
            t.descripcion[:40] if t.descripcion else '',
            f'${t.monto:,.2f}' if t.moneda == Moneda.USD else f'Bs {t.monto:,.2f}'
        ])

    trans_table = Table(trans_data, colWidths=[1.2*inch, 1*inch, 2.8*inch, 1.5*inch])
    trans_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#366092')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('ALIGN', (3, 0), (3, -1), 'RIGHT'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 10),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
        ('BACKGROUND', (0, 1), (-1, -1), colors.white),
        ('GRID', (0, 0), (-1, -1), 1, colors.grey),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.lightgrey]),
        ('FONTSIZE', (0, 1), (-1, -1), 9)
    ]))

    elements.append(trans_table)

    # Generar PDF
    doc.build(elements)
    output.seek(0)

    # Limpiar gráficas temporales
    for chart in temp_charts:
        chart.close()

    # Generar nombre de archivo
    fecha_actual = datetime.utcnow().strftime('%Y%m%d_%H%M%S')
    filename = f'reporte_financiero_{mes}_{año}_{fecha_actual}.pdf'

    return StreamingResponse(
        output,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f"attachment; filename={filename}"
        }
    )


# ============================================================================
# Endpoints de Estadísticas
# ============================================================================

@router.get("/estadisticas", response_model=EstadisticasFinanzas)
def obtener_estadisticas(db: Session = Depends(get_db)):
    """Obtener estadísticas financieras generales"""
    # Obtener cuentas activas que se incluyen en totales
    cuentas = db.query(Cuenta).filter(
        and_(Cuenta.activa == True, Cuenta.incluir_en_total == True)
    ).all()

    # Calcular totales por moneda
    total_usd = sum(c.saldo_actual for c in cuentas if c.moneda == Moneda.USD)
    total_bs = sum(c.saldo_actual for c in cuentas if c.moneda == Moneda.BS)

    # Totales por tipo de cuenta
    efectivo_usd = sum(c.saldo_actual for c in cuentas if c.tipo == TipoCuenta.EFECTIVO and c.moneda == Moneda.USD)
    efectivo_bs = sum(c.saldo_actual for c in cuentas if c.tipo == TipoCuenta.EFECTIVO and c.moneda == Moneda.BS)
    banco_usd = sum(c.saldo_actual for c in cuentas if c.tipo == TipoCuenta.BANCO and c.moneda == Moneda.USD)
    banco_bs = sum(c.saldo_actual for c in cuentas if c.tipo == TipoCuenta.BANCO and c.moneda == Moneda.BS)

    # Transacciones del mes actual
    hoy = datetime.utcnow()
    inicio_mes = datetime(hoy.year, hoy.month, 1)
    if hoy.month == 12:
        fin_mes = datetime(hoy.year + 1, 1, 1)
    else:
        fin_mes = datetime(hoy.year, hoy.month + 1, 1)

    transacciones_mes = db.query(Transaccion).filter(
        and_(Transaccion.fecha >= inicio_mes, Transaccion.fecha < fin_mes)
    ).all()

    # Calcular ingresos y gastos del mes
    ingresos_mes_usd = sum(t.monto for t in transacciones_mes if t.tipo == TipoTransaccion.INGRESO and t.moneda == Moneda.USD)
    ingresos_mes_bs = sum(t.monto for t in transacciones_mes if t.tipo == TipoTransaccion.INGRESO and t.moneda == Moneda.BS)
    gastos_mes_usd = sum(t.monto for t in transacciones_mes if t.tipo == TipoTransaccion.GASTO and t.moneda == Moneda.USD)
    gastos_mes_bs = sum(t.monto for t in transacciones_mes if t.tipo == TipoTransaccion.GASTO and t.moneda == Moneda.BS)

    # Balance mensual
    balance_mes_usd = ingresos_mes_usd - gastos_mes_usd
    balance_mes_bs = ingresos_mes_bs - gastos_mes_bs

    # Obtener tasa de cambio más reciente
    transaccion_con_tasa = db.query(Transaccion).filter(
        Transaccion.tasa_cambio.isnot(None)
    ).order_by(Transaccion.fecha.desc()).first()

    tasa_cambio_actual = transaccion_con_tasa.tasa_cambio if transaccion_con_tasa else None

    # Top categorías de gastos
    gastos_por_categoria = db.query(
        Transaccion.categoria_id,
        func.sum(Transaccion.monto).label('total')
    ).filter(
        and_(
            Transaccion.tipo == TipoTransaccion.GASTO,
            Transaccion.fecha >= inicio_mes,
            Transaccion.fecha < fin_mes,
            Transaccion.moneda == Moneda.USD  # Normalizar a USD para comparación
        )
    ).group_by(Transaccion.categoria_id).order_by(func.sum(Transaccion.monto).desc()).limit(5).all()

    top_gastos_categorias = {}
    for cat_id, total in gastos_por_categoria:
        if cat_id:
            categoria = db.query(Categoria).filter(Categoria.id == cat_id).first()
            if categoria:
                top_gastos_categorias[categoria.nombre] = float(total)

    # Top categorías de ingresos
    ingresos_por_categoria = db.query(
        Transaccion.categoria_id,
        func.sum(Transaccion.monto).label('total')
    ).filter(
        and_(
            Transaccion.tipo == TipoTransaccion.INGRESO,
            Transaccion.fecha >= inicio_mes,
            Transaccion.fecha < fin_mes,
            Transaccion.moneda == Moneda.USD
        )
    ).group_by(Transaccion.categoria_id).order_by(func.sum(Transaccion.monto).desc()).limit(5).all()

    top_ingresos_categorias = {}
    for cat_id, total in ingresos_por_categoria:
        if cat_id:
            categoria = db.query(Categoria).filter(Categoria.id == cat_id).first()
            if categoria:
                top_ingresos_categorias[categoria.nombre] = float(total)

    return EstadisticasFinanzas(
        total_usd=total_usd,
        total_bs=total_bs,
        efectivo_usd=efectivo_usd,
        efectivo_bs=efectivo_bs,
        banco_usd=banco_usd,
        banco_bs=banco_bs,
        ingresos_mes_usd=ingresos_mes_usd,
        ingresos_mes_bs=ingresos_mes_bs,
        gastos_mes_usd=gastos_mes_usd,
        gastos_mes_bs=gastos_mes_bs,
        balance_mes_usd=balance_mes_usd,
        balance_mes_bs=balance_mes_bs,
        total_cuentas=len(cuentas),
        total_transacciones_mes=len(transacciones_mes),
        tasa_cambio_actual=tasa_cambio_actual,
        top_gastos_categorias=top_gastos_categorias,
        top_ingresos_categorias=top_ingresos_categorias
    )


@router.get("/cuentas/{cuenta_id}/resumen", response_model=ResumenCuenta)
def obtener_resumen_cuenta(cuenta_id: str, db: Session = Depends(get_db)):
    """Obtener resumen de una cuenta específica con estadísticas del mes"""
    cuenta = db.query(Cuenta).filter(Cuenta.id == cuenta_id).first()
    if not cuenta:
        raise HTTPException(status_code=404, detail="Cuenta no encontrada")

    # Calcular ingresos y gastos del mes para esta cuenta
    hoy = datetime.utcnow()
    inicio_mes = datetime(hoy.year, hoy.month, 1)
    if hoy.month == 12:
        fin_mes = datetime(hoy.year + 1, 1, 1)
    else:
        fin_mes = datetime(hoy.year, hoy.month + 1, 1)

    ingresos_mes = db.query(func.sum(Transaccion.monto)).filter(
        and_(
            Transaccion.cuenta_id == cuenta_id,
            Transaccion.tipo == TipoTransaccion.INGRESO,
            Transaccion.fecha >= inicio_mes,
            Transaccion.fecha < fin_mes
        )
    ).scalar() or 0.0

    gastos_mes = db.query(func.sum(Transaccion.monto)).filter(
        and_(
            Transaccion.cuenta_id == cuenta_id,
            Transaccion.tipo == TipoTransaccion.GASTO,
            Transaccion.fecha >= inicio_mes,
            Transaccion.fecha < fin_mes
        )
    ).scalar() or 0.0

    return ResumenCuenta(
        cuenta=cuenta,
        ingresos_mes=float(ingresos_mes),
        gastos_mes=float(gastos_mes)
    )


@router.get("/reportes/gastos-por-categoria", response_model=List[GastoPorCategoria])
def obtener_gastos_por_categoria(
    fecha_desde: Optional[datetime] = Query(None),
    fecha_hasta: Optional[datetime] = Query(None),
    db: Session = Depends(get_db)
):
    """Obtener reporte de gastos agrupados por categoría"""
    # Si no se especifican fechas, usar mes actual
    if not fecha_desde:
        hoy = datetime.utcnow()
        fecha_desde = datetime(hoy.year, hoy.month, 1)

    if not fecha_hasta:
        hoy = datetime.utcnow()
        if hoy.month == 12:
            fecha_hasta = datetime(hoy.year + 1, 1, 1)
        else:
            fecha_hasta = datetime(hoy.year, hoy.month + 1, 1)

    # Obtener gastos por categoría
    resultado = db.query(
        Categoria,
        func.sum(Transaccion.monto).label('total'),
        func.count(Transaccion.id).label('cantidad')
    ).join(
        Transaccion, Transaccion.categoria_id == Categoria.id
    ).filter(
        and_(
            Transaccion.tipo == TipoTransaccion.GASTO,
            Transaccion.fecha >= fecha_desde,
            Transaccion.fecha < fecha_hasta
        )
    ).group_by(Categoria.id).all()

    # Calcular total de gastos para obtener porcentajes
    total_gastos = sum(row.total for row in resultado)

    gastos_por_categoria = []
    for categoria, total, cantidad in resultado:
        porcentaje = (total / total_gastos * 100) if total_gastos > 0 else 0
        gastos_por_categoria.append(GastoPorCategoria(
            categoria=categoria,
            total=float(total),
            porcentaje=round(porcentaje, 2),
            cantidad_transacciones=cantidad
        ))

    # Ordenar por total descendente
    gastos_por_categoria.sort(key=lambda x: x.total, reverse=True)

    return gastos_por_categoria


@router.get("/graficas", response_model=DatosGraficas)
def obtener_datos_graficas(
    meses: int = Query(6, ge=1, le=12, description="Número de meses hacia atrás"),
    db: Session = Depends(get_db)
):
    """Obtener datos optimizados para gráficas"""
    hoy = datetime.utcnow()

    # Lista de meses a procesar
    datos_meses = []

    # Calcular datos para cada mes
    for i in range(meses - 1, -1, -1):  # De más antiguo a más reciente
        # Calcular fecha inicio y fin del mes
        if hoy.month - i > 0:
            mes_num = hoy.month - i
            año = hoy.year
        else:
            mes_num = 12 + (hoy.month - i)
            año = hoy.year - 1

        inicio_mes = datetime(año, mes_num, 1)

        if mes_num == 12:
            fin_mes = datetime(año + 1, 1, 1)
        else:
            fin_mes = datetime(año, mes_num + 1, 1)

        # Consultar transacciones del mes
        transacciones_mes = db.query(Transaccion).filter(
            and_(Transaccion.fecha >= inicio_mes, Transaccion.fecha < fin_mes)
        ).all()

        # Calcular ingresos y gastos por moneda
        ingresos_usd = sum(t.monto for t in transacciones_mes if t.tipo == TipoTransaccion.INGRESO and t.moneda == Moneda.USD)
        gastos_usd = sum(t.monto for t in transacciones_mes if t.tipo == TipoTransaccion.GASTO and t.moneda == Moneda.USD)
        ingresos_bs = sum(t.monto for t in transacciones_mes if t.tipo == TipoTransaccion.INGRESO and t.moneda == Moneda.BS)
        gastos_bs = sum(t.monto for t in transacciones_mes if t.tipo == TipoTransaccion.GASTO and t.moneda == Moneda.BS)

        # Nombre del mes en español
        nombres_meses = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']
        nombre_mes = f"{nombres_meses[mes_num - 1]} {año}"

        datos_meses.append(DatoMensual(
            mes=nombre_mes,
            ingresos_usd=ingresos_usd,
            gastos_usd=gastos_usd,
            balance_usd=ingresos_usd - gastos_usd,
            ingresos_bs=ingresos_bs,
            gastos_bs=gastos_bs,
            balance_bs=ingresos_bs - gastos_bs
        ))

    # Datos del mes actual para gráficas de categorías
    inicio_mes_actual = datetime(hoy.year, hoy.month, 1)
    if hoy.month == 12:
        fin_mes_actual = datetime(hoy.year + 1, 1, 1)
    else:
        fin_mes_actual = datetime(hoy.year, hoy.month + 1, 1)

    # Gastos por categoría (mes actual)
    gastos_categoria = db.query(
        Categoria,
        func.sum(Transaccion.monto).label('total')
    ).join(
        Transaccion, Transaccion.categoria_id == Categoria.id
    ).filter(
        and_(
            Transaccion.tipo == TipoTransaccion.GASTO,
            Transaccion.fecha >= inicio_mes_actual,
            Transaccion.fecha < fin_mes_actual,
            Transaccion.moneda == Moneda.USD  # Normalizar a USD
        )
    ).group_by(Categoria.id).all()

    datos_gastos_categoria = [
        DatoCategoria(
            nombre=cat.nombre,
            valor=float(total),
            color=cat.color or '#666666',
            icono=cat.icono
        )
        for cat, total in gastos_categoria
    ]

    # Ingresos por categoría (mes actual)
    ingresos_categoria = db.query(
        Categoria,
        func.sum(Transaccion.monto).label('total')
    ).join(
        Transaccion, Transaccion.categoria_id == Categoria.id
    ).filter(
        and_(
            Transaccion.tipo == TipoTransaccion.INGRESO,
            Transaccion.fecha >= inicio_mes_actual,
            Transaccion.fecha < fin_mes_actual,
            Transaccion.moneda == Moneda.USD
        )
    ).group_by(Categoria.id).all()

    datos_ingresos_categoria = [
        DatoCategoria(
            nombre=cat.nombre,
            valor=float(total),
            color=cat.color or '#666666',
            icono=cat.icono
        )
        for cat, total in ingresos_categoria
    ]

    return DatosGraficas(
        meses=datos_meses,
        gastos_por_categoria=datos_gastos_categoria,
        ingresos_por_categoria=datos_ingresos_categoria
    )


# ============================================================================
# Endpoints de Presupuestos
# ============================================================================

@router.post("/presupuestos", response_model=PresupuestoResponse, status_code=status.HTTP_201_CREATED)
def crear_presupuesto(presupuesto: PresupuestoCreate, db: Session = Depends(get_db)):
    """Crear un nuevo presupuesto mensual para una categoría"""
    # Verificar que la categoría existe
    categoria = db.query(Categoria).filter(Categoria.id == presupuesto.categoria_id).first()
    if not categoria:
        raise HTTPException(status_code=404, detail="Categoría no encontrada")

    # Verificar que la categoría sea de tipo GASTO
    if categoria.tipo != TipoCategoria.GASTO:
        raise HTTPException(status_code=400, detail="Solo se pueden crear presupuestos para categorías de gastos")

    nuevo_presupuesto = Presupuesto(**presupuesto.dict())
    db.add(nuevo_presupuesto)
    db.commit()
    db.refresh(nuevo_presupuesto)
    return nuevo_presupuesto


@router.get("/presupuestos", response_model=List[PresupuestoConGasto])
def obtener_presupuestos(
    mes: Optional[int] = Query(None, ge=1, le=12, description="Filtrar por mes"),
    año: Optional[int] = Query(None, ge=2000, le=2100, description="Filtrar por año"),
    activo: Optional[bool] = Query(None, description="Filtrar por estado activo"),
    db: Session = Depends(get_db)
):
    """Obtener lista de presupuestos con gasto actual"""
    query = db.query(Presupuesto)

    # Si no se especifica mes/año, usar el actual
    if mes is None or año is None:
        hoy = datetime.utcnow()
        mes = mes or hoy.month
        año = año or hoy.year

    query = query.filter(Presupuesto.mes == mes, Presupuesto.año == año)

    if activo is not None:
        query = query.filter(Presupuesto.activo == activo)

    presupuestos = query.all()

    # Calcular gasto actual para cada presupuesto
    inicio_mes = datetime(año, mes, 1)
    if mes == 12:
        fin_mes = datetime(año + 1, 1, 1)
    else:
        fin_mes = datetime(año, mes + 1, 1)

    resultados = []
    for p in presupuestos:
        # Calcular gasto actual de la categoría en el período
        gasto_actual = db.query(func.sum(Transaccion.monto)).filter(
            and_(
                Transaccion.categoria_id == p.categoria_id,
                Transaccion.tipo == TipoTransaccion.GASTO,
                Transaccion.moneda == p.moneda,
                Transaccion.fecha >= inicio_mes,
                Transaccion.fecha < fin_mes
            )
        ).scalar() or 0.0

        porcentaje_usado = (gasto_actual / p.monto_mensual * 100) if p.monto_mensual > 0 else 0
        alerta_activa = porcentaje_usado >= p.alertar_al_porcentaje if p.alertar_al_porcentaje else False

        resultado_dict = p.to_dict()
        resultado_dict['gasto_actual'] = float(gasto_actual)
        resultado_dict['porcentaje_usado'] = round(porcentaje_usado, 2)
        resultado_dict['alerta_activa'] = alerta_activa

        resultados.append(PresupuestoConGasto(**resultado_dict))

    return resultados


@router.get("/presupuestos/{presupuesto_id}", response_model=PresupuestoConGasto)
def obtener_presupuesto(presupuesto_id: str, db: Session = Depends(get_db)):
    """Obtener un presupuesto por ID con información del gasto actual"""
    presupuesto = db.query(Presupuesto).filter(Presupuesto.id == presupuesto_id).first()
    if not presupuesto:
        raise HTTPException(status_code=404, detail="Presupuesto no encontrado")

    # Calcular gasto actual
    inicio_mes = datetime(presupuesto.año, presupuesto.mes, 1)
    if presupuesto.mes == 12:
        fin_mes = datetime(presupuesto.año + 1, 1, 1)
    else:
        fin_mes = datetime(presupuesto.año, presupuesto.mes + 1, 1)

    gasto_actual = db.query(func.sum(Transaccion.monto)).filter(
        and_(
            Transaccion.categoria_id == presupuesto.categoria_id,
            Transaccion.tipo == TipoTransaccion.GASTO,
            Transaccion.moneda == presupuesto.moneda,
            Transaccion.fecha >= inicio_mes,
            Transaccion.fecha < fin_mes
        )
    ).scalar() or 0.0

    porcentaje_usado = (gasto_actual / presupuesto.monto_mensual * 100) if presupuesto.monto_mensual > 0 else 0
    alerta_activa = porcentaje_usado >= presupuesto.alertar_al_porcentaje if presupuesto.alertar_al_porcentaje else False

    resultado_dict = presupuesto.to_dict()
    resultado_dict['gasto_actual'] = float(gasto_actual)
    resultado_dict['porcentaje_usado'] = round(porcentaje_usado, 2)
    resultado_dict['alerta_activa'] = alerta_activa

    return PresupuestoConGasto(**resultado_dict)


@router.put("/presupuestos/{presupuesto_id}", response_model=PresupuestoResponse)
def actualizar_presupuesto(presupuesto_id: str, presupuesto_update: PresupuestoUpdate, db: Session = Depends(get_db)):
    """Actualizar un presupuesto existente"""
    presupuesto = db.query(Presupuesto).filter(Presupuesto.id == presupuesto_id).first()
    if not presupuesto:
        raise HTTPException(status_code=404, detail="Presupuesto no encontrado")

    for field, value in presupuesto_update.dict(exclude_unset=True).items():
        setattr(presupuesto, field, value)

    presupuesto.fecha_actualizacion = datetime.utcnow()
    db.commit()
    db.refresh(presupuesto)
    return presupuesto


@router.delete("/presupuestos/{presupuesto_id}", status_code=status.HTTP_204_NO_CONTENT)
def eliminar_presupuesto(presupuesto_id: str, db: Session = Depends(get_db)):
    """Eliminar un presupuesto"""
    presupuesto = db.query(Presupuesto).filter(Presupuesto.id == presupuesto_id).first()
    if not presupuesto:
        raise HTTPException(status_code=404, detail="Presupuesto no encontrado")

    db.delete(presupuesto)
    db.commit()
    return None


# ============================================================================
# Endpoints de Metas de Ahorro
# ============================================================================

@router.post("/metas", response_model=MetaAhorroResponse, status_code=status.HTTP_201_CREATED)
def crear_meta_ahorro(meta: MetaAhorroCreate, db: Session = Depends(get_db)):
    """Crear una nueva meta de ahorro"""
    # Verificar que la cuenta existe si se proporciona
    if meta.cuenta_id:
        cuenta = db.query(Cuenta).filter(Cuenta.id == meta.cuenta_id).first()
        if not cuenta:
            raise HTTPException(status_code=404, detail="Cuenta no encontrada")

    nueva_meta = MetaAhorro(**meta.dict())
    db.add(nueva_meta)
    db.commit()
    db.refresh(nueva_meta)
    return nueva_meta


@router.get("/metas", response_model=List[MetaAhorroResponse])
def obtener_metas_ahorro(
    estado: Optional[EstadoMeta] = Query(None, description="Filtrar por estado"),
    db: Session = Depends(get_db)
):
    """Obtener lista de metas de ahorro"""
    query = db.query(MetaAhorro)

    if estado:
        query = query.filter(MetaAhorro.estado == estado)

    return query.order_by(MetaAhorro.fecha_creacion.desc()).all()


@router.get("/metas/{meta_id}", response_model=MetaAhorroResponse)
def obtener_meta_ahorro(meta_id: str, db: Session = Depends(get_db)):
    """Obtener una meta de ahorro por ID"""
    meta = db.query(MetaAhorro).filter(MetaAhorro.id == meta_id).first()
    if not meta:
        raise HTTPException(status_code=404, detail="Meta de ahorro no encontrada")
    return meta


@router.put("/metas/{meta_id}", response_model=MetaAhorroResponse)
def actualizar_meta_ahorro(meta_id: str, meta_update: MetaAhorroUpdate, db: Session = Depends(get_db)):
    """Actualizar una meta de ahorro existente"""
    meta = db.query(MetaAhorro).filter(MetaAhorro.id == meta_id).first()
    if not meta:
        raise HTTPException(status_code=404, detail="Meta de ahorro no encontrada")

    for field, value in meta_update.dict(exclude_unset=True).items():
        setattr(meta, field, value)

    # Si se alcanzó la meta, marcarla como completada
    if meta.monto_actual >= meta.monto_objetivo and meta.estado == EstadoMeta.ACTIVA:
        meta.estado = EstadoMeta.COMPLETADA
        meta.fecha_completada = datetime.utcnow()

    meta.fecha_actualizacion = datetime.utcnow()
    db.commit()
    db.refresh(meta)
    return meta


@router.post("/metas/{meta_id}/abonar", response_model=MetaAhorroResponse)
def abonar_a_meta(
    meta_id: str,
    monto: float = Query(..., gt=0, description="Monto a abonar"),
    db: Session = Depends(get_db)
):
    """Abonar una cantidad a una meta de ahorro"""
    meta = db.query(MetaAhorro).filter(MetaAhorro.id == meta_id).first()
    if not meta:
        raise HTTPException(status_code=404, detail="Meta de ahorro no encontrada")

    if meta.estado != EstadoMeta.ACTIVA:
        raise HTTPException(status_code=400, detail="Solo se puede abonar a metas activas")

    meta.monto_actual += monto

    # Verificar si se completó la meta
    if meta.monto_actual >= meta.monto_objetivo:
        meta.estado = EstadoMeta.COMPLETADA
        meta.fecha_completada = datetime.utcnow()

    meta.fecha_actualizacion = datetime.utcnow()
    db.commit()
    db.refresh(meta)
    return meta


@router.delete("/metas/{meta_id}", status_code=status.HTTP_204_NO_CONTENT)
def eliminar_meta_ahorro(meta_id: str, db: Session = Depends(get_db)):
    """Eliminar una meta de ahorro"""
    meta = db.query(MetaAhorro).filter(MetaAhorro.id == meta_id).first()
    if not meta:
        raise HTTPException(status_code=404, detail="Meta de ahorro no encontrada")

    db.delete(meta)
    db.commit()
    return None


# ============================================================================
# Endpoints de Transacciones Recurrentes
# ============================================================================

def calcular_proxima_ejecucion(fecha_base: datetime, frecuencia: Frecuencia, dia_ejecucion: Optional[int] = None) -> datetime:
    """Calcula la próxima fecha de ejecución basada en la frecuencia"""
    if frecuencia == Frecuencia.DIARIA:
        return fecha_base + timedelta(days=1)
    elif frecuencia == Frecuencia.SEMANAL:
        return fecha_base + timedelta(weeks=1)
    elif frecuencia == Frecuencia.QUINCENAL:
        return fecha_base + timedelta(days=15)
    elif frecuencia == Frecuencia.MENSUAL:
        # Si se especifica día de ejecución, usar ese día
        if dia_ejecucion:
            # Calcular próximo mes
            if fecha_base.month == 12:
                proximo_mes = 1
                proximo_año = fecha_base.year + 1
            else:
                proximo_mes = fecha_base.month + 1
                proximo_año = fecha_base.year

            # Ajustar día si el mes no tiene suficientes días
            import calendar
            max_dia = calendar.monthrange(proximo_año, proximo_mes)[1]
            dia_final = min(dia_ejecucion, max_dia)

            return datetime(proximo_año, proximo_mes, dia_final, fecha_base.hour, fecha_base.minute)
        else:
            # Sumar un mes aproximadamente
            return fecha_base + timedelta(days=30)
    elif frecuencia == Frecuencia.TRIMESTRAL:
        return fecha_base + timedelta(days=90)
    elif frecuencia == Frecuencia.SEMESTRAL:
        return fecha_base + timedelta(days=180)
    elif frecuencia == Frecuencia.ANUAL:
        # Calcular próximo año
        return datetime(fecha_base.year + 1, fecha_base.month, fecha_base.day, fecha_base.hour, fecha_base.minute)
    else:
        return fecha_base + timedelta(days=1)


@router.post("/recurrentes", response_model=TransaccionRecurrenteResponse, status_code=status.HTTP_201_CREATED)
def crear_transaccion_recurrente(transaccion: TransaccionRecurrenteCreate, db: Session = Depends(get_db)):
    """Crear una nueva transacción recurrente"""
    # Verificar que la cuenta existe
    cuenta = db.query(Cuenta).filter(Cuenta.id == transaccion.cuenta_id).first()
    if not cuenta:
        raise HTTPException(status_code=404, detail="Cuenta no encontrada")

    # Verificar cuenta destino si es transferencia
    if transaccion.tipo == TipoTransaccion.TRANSFERENCIA:
        if not transaccion.cuenta_destino_id:
            raise HTTPException(status_code=400, detail="Las transferencias requieren cuenta destino")
        cuenta_destino = db.query(Cuenta).filter(Cuenta.id == transaccion.cuenta_destino_id).first()
        if not cuenta_destino:
            raise HTTPException(status_code=404, detail="Cuenta destino no encontrada")

    # Verificar categoría si es ingreso o gasto
    if transaccion.tipo in [TipoTransaccion.INGRESO, TipoTransaccion.GASTO]:
        if not transaccion.categoria_id:
            raise HTTPException(status_code=400, detail=f"{transaccion.tipo.value} requiere una categoría")
        categoria = db.query(Categoria).filter(Categoria.id == transaccion.categoria_id).first()
        if not categoria:
            raise HTTPException(status_code=404, detail="Categoría no encontrada")

    nueva_recurrente = TransaccionRecurrente(**transaccion.dict())

    # Calcular la próxima ejecución si no se proporcionó
    if not hasattr(nueva_recurrente, 'proxima_ejecucion') or not nueva_recurrente.proxima_ejecucion:
        nueva_recurrente.proxima_ejecucion = calcular_proxima_ejecucion(
            nueva_recurrente.fecha_inicio,
            nueva_recurrente.frecuencia,
            nueva_recurrente.dia_ejecucion
        )

    db.add(nueva_recurrente)
    db.commit()
    db.refresh(nueva_recurrente)
    return nueva_recurrente


@router.get("/recurrentes", response_model=List[TransaccionRecurrenteResponse])
def obtener_transacciones_recurrentes(
    tipo: Optional[TipoTransaccion] = Query(None, description="Filtrar por tipo"),
    frecuencia: Optional[Frecuencia] = Query(None, description="Filtrar por frecuencia"),
    activa: Optional[bool] = Query(None, description="Filtrar por estado activo"),
    db: Session = Depends(get_db)
):
    """Obtener lista de transacciones recurrentes"""
    query = db.query(TransaccionRecurrente)

    if tipo:
        query = query.filter(TransaccionRecurrente.tipo == tipo)
    if frecuencia:
        query = query.filter(TransaccionRecurrente.frecuencia == frecuencia)
    if activa is not None:
        query = query.filter(TransaccionRecurrente.activa == activa)

    return query.order_by(TransaccionRecurrente.proxima_ejecucion.asc()).all()


@router.get("/recurrentes/{recurrente_id}", response_model=TransaccionRecurrenteResponse)
def obtener_transaccion_recurrente(recurrente_id: str, db: Session = Depends(get_db)):
    """Obtener una transacción recurrente por ID"""
    recurrente = db.query(TransaccionRecurrente).filter(TransaccionRecurrente.id == recurrente_id).first()
    if not recurrente:
        raise HTTPException(status_code=404, detail="Transacción recurrente no encontrada")
    return recurrente


@router.put("/recurrentes/{recurrente_id}", response_model=TransaccionRecurrenteResponse)
def actualizar_transaccion_recurrente(
    recurrente_id: str,
    recurrente_update: TransaccionRecurrenteUpdate,
    db: Session = Depends(get_db)
):
    """Actualizar una transacción recurrente existente"""
    recurrente = db.query(TransaccionRecurrente).filter(TransaccionRecurrente.id == recurrente_id).first()
    if not recurrente:
        raise HTTPException(status_code=404, detail="Transacción recurrente no encontrada")

    for field, value in recurrente_update.dict(exclude_unset=True).items():
        setattr(recurrente, field, value)

    # Recalcular próxima ejecución si cambió la frecuencia
    if 'frecuencia' in recurrente_update.dict(exclude_unset=True):
        recurrente.proxima_ejecucion = calcular_proxima_ejecucion(
            datetime.utcnow(),
            recurrente.frecuencia,
            recurrente.dia_ejecucion
        )

    recurrente.fecha_actualizacion = datetime.utcnow()
    db.commit()
    db.refresh(recurrente)
    return recurrente


@router.post("/recurrentes/{recurrente_id}/ejecutar", response_model=TransaccionResponse)
def ejecutar_transaccion_recurrente(recurrente_id: str, db: Session = Depends(get_db)):
    """Ejecutar manualmente una transacción recurrente"""
    recurrente = db.query(TransaccionRecurrente).filter(TransaccionRecurrente.id == recurrente_id).first()
    if not recurrente:
        raise HTTPException(status_code=404, detail="Transacción recurrente no encontrada")

    if not recurrente.activa:
        raise HTTPException(status_code=400, detail="La transacción recurrente está inactiva")

    # Crear la transacción
    nueva_transaccion = Transaccion(
        tipo=recurrente.tipo,
        monto=recurrente.monto,
        moneda=recurrente.moneda,
        cuenta_id=recurrente.cuenta_id,
        cuenta_destino_id=recurrente.cuenta_destino_id,
        categoria_id=recurrente.categoria_id,
        descripcion=f"{recurrente.descripcion} (Recurrente: {recurrente.nombre})",
        fecha=datetime.utcnow()
    )
    db.add(nueva_transaccion)

    # Actualizar saldos
    if recurrente.tipo == TipoTransaccion.INGRESO:
        actualizar_saldo_cuenta(db, recurrente.cuenta_id, recurrente.monto, 'sumar')
    elif recurrente.tipo == TipoTransaccion.GASTO:
        actualizar_saldo_cuenta(db, recurrente.cuenta_id, recurrente.monto, 'restar')
    elif recurrente.tipo == TipoTransaccion.TRANSFERENCIA:
        actualizar_saldo_cuenta(db, recurrente.cuenta_id, recurrente.monto, 'restar')
        actualizar_saldo_cuenta(db, recurrente.cuenta_destino_id, recurrente.monto, 'sumar')

    # Actualizar la recurrente
    recurrente.ultima_ejecucion = datetime.utcnow()
    recurrente.proxima_ejecucion = calcular_proxima_ejecucion(
        datetime.utcnow(),
        recurrente.frecuencia,
        recurrente.dia_ejecucion
    )

    db.commit()
    db.refresh(nueva_transaccion)
    return nueva_transaccion


@router.delete("/recurrentes/{recurrente_id}", status_code=status.HTTP_204_NO_CONTENT)
def eliminar_transaccion_recurrente(recurrente_id: str, db: Session = Depends(get_db)):
    """Eliminar una transacción recurrente"""
    recurrente = db.query(TransaccionRecurrente).filter(TransaccionRecurrente.id == recurrente_id).first()
    if not recurrente:
        raise HTTPException(status_code=404, detail="Transacción recurrente no encontrada")

    db.delete(recurrente)
    db.commit()
    return None


@router.post("/recurrentes/procesar-pendientes", status_code=status.HTTP_200_OK)
def procesar_transacciones_recurrentes_pendientes(db: Session = Depends(get_db)):
    """
    Procesar todas las transacciones recurrentes que están pendientes de ejecución
    Este endpoint debería ser llamado por un cron job o tarea programada
    """
    ahora = datetime.utcnow()

    # Obtener transacciones recurrentes que deben ejecutarse
    recurrentes_pendientes = db.query(TransaccionRecurrente).filter(
        and_(
            TransaccionRecurrente.activa == True,
            TransaccionRecurrente.auto_generar == True,
            TransaccionRecurrente.proxima_ejecucion <= ahora,
            or_(
                TransaccionRecurrente.fecha_fin.is_(None),
                TransaccionRecurrente.fecha_fin >= ahora
            )
        )
    ).all()

    transacciones_creadas = 0

    for recurrente in recurrentes_pendientes:
        try:
            # Crear la transacción
            nueva_transaccion = Transaccion(
                tipo=recurrente.tipo,
                monto=recurrente.monto,
                moneda=recurrente.moneda,
                cuenta_id=recurrente.cuenta_id,
                cuenta_destino_id=recurrente.cuenta_destino_id,
                categoria_id=recurrente.categoria_id,
                descripcion=f"{recurrente.descripcion} (Auto-generada: {recurrente.nombre})",
                fecha=datetime.utcnow()
            )
            db.add(nueva_transaccion)

            # Actualizar saldos
            if recurrente.tipo == TipoTransaccion.INGRESO:
                actualizar_saldo_cuenta(db, recurrente.cuenta_id, recurrente.monto, 'sumar')
            elif recurrente.tipo == TipoTransaccion.GASTO:
                actualizar_saldo_cuenta(db, recurrente.cuenta_id, recurrente.monto, 'restar')
            elif recurrente.tipo == TipoTransaccion.TRANSFERENCIA:
                actualizar_saldo_cuenta(db, recurrente.cuenta_id, recurrente.monto, 'restar')
                actualizar_saldo_cuenta(db, recurrente.cuenta_destino_id, recurrente.monto, 'sumar')

            # Actualizar la recurrente
            recurrente.ultima_ejecucion = ahora
            recurrente.proxima_ejecucion = calcular_proxima_ejecucion(
                ahora,
                recurrente.frecuencia,
                recurrente.dia_ejecucion
            )

            transacciones_creadas += 1

        except Exception as e:
            # Continuar con la siguiente si hay un error
            continue

    db.commit()

    return {
        "mensaje": f"Se procesaron {transacciones_creadas} transacciones recurrentes",
        "transacciones_creadas": transacciones_creadas
    }


# ============================================================================
# Endpoints de Análisis Avanzado
# ============================================================================

@router.get("/analisis/comparacion-mensual")
def comparacion_mes_vs_anterior(
    mes: Optional[int] = Query(None, ge=1, le=12, description="Mes a comparar (1-12)"),
    año: Optional[int] = Query(None, ge=2000, description="Año a comparar"),
    db: Session = Depends(get_db)
):
    """
    Comparar estadísticas del mes actual vs mes anterior
    Retorna ingresos, gastos, balance y variación porcentual
    """
    # Si no se especifica mes/año, usar el actual
    if not mes or not año:
        ahora = datetime.utcnow()
        mes = ahora.month
        año = ahora.year

    # Calcular mes anterior
    if mes == 1:
        mes_anterior = 12
        año_anterior = año - 1
    else:
        mes_anterior = mes - 1
        año_anterior = año

    # Obtener transacciones del mes actual
    transacciones_actual = db.query(Transaccion).filter(
        and_(
            extract('month', Transaccion.fecha) == mes,
            extract('year', Transaccion.fecha) == año
        )
    ).all()

    # Obtener transacciones del mes anterior
    transacciones_anterior = db.query(Transaccion).filter(
        and_(
            extract('month', Transaccion.fecha) == mes_anterior,
            extract('year', Transaccion.fecha) == año_anterior
        )
    ).all()

    # Calcular estadísticas mes actual
    ingresos_actual_usd = sum(t.monto for t in transacciones_actual if t.tipo == TipoTransaccion.INGRESO and t.moneda == Moneda.USD)
    gastos_actual_usd = sum(t.monto for t in transacciones_actual if t.tipo == TipoTransaccion.GASTO and t.moneda == Moneda.USD)
    ingresos_actual_bs = sum(t.monto for t in transacciones_actual if t.tipo == TipoTransaccion.INGRESO and t.moneda == Moneda.BS)
    gastos_actual_bs = sum(t.monto for t in transacciones_actual if t.tipo == TipoTransaccion.GASTO and t.moneda == Moneda.BS)

    # Calcular estadísticas mes anterior
    ingresos_anterior_usd = sum(t.monto for t in transacciones_anterior if t.tipo == TipoTransaccion.INGRESO and t.moneda == Moneda.USD)
    gastos_anterior_usd = sum(t.monto for t in transacciones_anterior if t.tipo == TipoTransaccion.GASTO and t.moneda == Moneda.USD)
    ingresos_anterior_bs = sum(t.monto for t in transacciones_anterior if t.tipo == TipoTransaccion.INGRESO and t.moneda == Moneda.BS)
    gastos_anterior_bs = sum(t.monto for t in transacciones_anterior if t.tipo == TipoTransaccion.GASTO and t.moneda == Moneda.BS)

    # Calcular variaciones porcentuales
    def calcular_variacion(actual, anterior):
        if anterior == 0:
            return 100.0 if actual > 0 else 0.0
        return ((actual - anterior) / anterior) * 100

    return {
        "mes_actual": {
            "mes": mes,
            "año": año,
            "ingresos_usd": round(ingresos_actual_usd, 2),
            "gastos_usd": round(gastos_actual_usd, 2),
            "balance_usd": round(ingresos_actual_usd - gastos_actual_usd, 2),
            "ingresos_bs": round(ingresos_actual_bs, 2),
            "gastos_bs": round(gastos_actual_bs, 2),
            "balance_bs": round(ingresos_actual_bs - gastos_actual_bs, 2),
            "total_transacciones": len(transacciones_actual)
        },
        "mes_anterior": {
            "mes": mes_anterior,
            "año": año_anterior,
            "ingresos_usd": round(ingresos_anterior_usd, 2),
            "gastos_usd": round(gastos_anterior_usd, 2),
            "balance_usd": round(ingresos_anterior_usd - gastos_anterior_usd, 2),
            "ingresos_bs": round(ingresos_anterior_bs, 2),
            "gastos_bs": round(gastos_anterior_bs, 2),
            "balance_bs": round(ingresos_anterior_bs - gastos_anterior_bs, 2),
            "total_transacciones": len(transacciones_anterior)
        },
        "variacion": {
            "ingresos_usd_pct": round(calcular_variacion(ingresos_actual_usd, ingresos_anterior_usd), 2),
            "gastos_usd_pct": round(calcular_variacion(gastos_actual_usd, gastos_anterior_usd), 2),
            "balance_usd_pct": round(calcular_variacion(
                ingresos_actual_usd - gastos_actual_usd,
                ingresos_anterior_usd - gastos_anterior_usd
            ), 2),
            "ingresos_bs_pct": round(calcular_variacion(ingresos_actual_bs, ingresos_anterior_bs), 2),
            "gastos_bs_pct": round(calcular_variacion(gastos_actual_bs, gastos_anterior_bs), 2)
        }
    }


@router.get("/analisis/proyecciones")
def proyecciones_futuras(
    meses_proyeccion: int = Query(3, ge=1, le=12, description="Número de meses a proyectar"),
    db: Session = Depends(get_db)
):
    """
    Generar proyecciones futuras basadas en tendencias históricas
    Usa promedio de los últimos 6 meses para proyectar
    """
    ahora = datetime.utcnow()
    fecha_inicio = ahora - timedelta(days=180)  # Últimos 6 meses

    # Obtener transacciones de los últimos 6 meses
    transacciones = db.query(Transaccion).filter(
        Transaccion.fecha >= fecha_inicio
    ).all()

    # Calcular promedios mensuales
    if len(transacciones) == 0:
        return {
            "mensaje": "No hay datos suficientes para generar proyecciones",
            "proyecciones": []
        }

    ingresos_mensuales_usd = []
    gastos_mensuales_usd = []
    ingresos_mensuales_bs = []
    gastos_mensuales_bs = []

    # Agrupar por mes
    for i in range(6):
        fecha_mes = ahora - timedelta(days=30*i)
        mes = fecha_mes.month
        año = fecha_mes.year

        transacciones_mes = [t for t in transacciones if t.fecha.month == mes and t.fecha.year == año]

        ingresos_usd = sum(t.monto for t in transacciones_mes if t.tipo == TipoTransaccion.INGRESO and t.moneda == Moneda.USD)
        gastos_usd = sum(t.monto for t in transacciones_mes if t.tipo == TipoTransaccion.GASTO and t.moneda == Moneda.USD)
        ingresos_bs = sum(t.monto for t in transacciones_mes if t.tipo == TipoTransaccion.INGRESO and t.moneda == Moneda.BS)
        gastos_bs = sum(t.monto for t in transacciones_mes if t.tipo == TipoTransaccion.GASTO and t.moneda == Moneda.BS)

        ingresos_mensuales_usd.append(ingresos_usd)
        gastos_mensuales_usd.append(gastos_usd)
        ingresos_mensuales_bs.append(ingresos_bs)
        gastos_mensuales_bs.append(gastos_bs)

    # Calcular promedios
    avg_ingresos_usd = sum(ingresos_mensuales_usd) / len(ingresos_mensuales_usd)
    avg_gastos_usd = sum(gastos_mensuales_usd) / len(gastos_mensuales_usd)
    avg_ingresos_bs = sum(ingresos_mensuales_bs) / len(ingresos_mensuales_bs)
    avg_gastos_bs = sum(gastos_mensuales_bs) / len(gastos_mensuales_bs)

    # Generar proyecciones
    proyecciones = []
    for i in range(1, meses_proyeccion + 1):
        fecha_proyeccion = ahora + timedelta(days=30*i)

        proyecciones.append({
            "mes": fecha_proyeccion.month,
            "año": fecha_proyeccion.year,
            "nombre_mes": fecha_proyeccion.strftime("%B"),
            "ingresos_proyectados_usd": round(avg_ingresos_usd, 2),
            "gastos_proyectados_usd": round(avg_gastos_usd, 2),
            "balance_proyectado_usd": round(avg_ingresos_usd - avg_gastos_usd, 2),
            "ingresos_proyectados_bs": round(avg_ingresos_bs, 2),
            "gastos_proyectados_bs": round(avg_gastos_bs, 2),
            "balance_proyectado_bs": round(avg_ingresos_bs - avg_gastos_bs, 2)
        })

    return {
        "base_calculo": "Promedio de últimos 6 meses",
        "promedios_mensuales": {
            "ingresos_usd": round(avg_ingresos_usd, 2),
            "gastos_usd": round(avg_gastos_usd, 2),
            "ingresos_bs": round(avg_ingresos_bs, 2),
            "gastos_bs": round(avg_gastos_bs, 2)
        },
        "proyecciones": proyecciones
    }


@router.get("/analisis/top-movimientos")
def top_gastos_ingresos(
    mes: Optional[int] = Query(None, ge=1, le=12, description="Mes a analizar"),
    año: Optional[int] = Query(None, ge=2000, description="Año a analizar"),
    limite: int = Query(5, ge=1, le=20, description="Número de items a retornar"),
    db: Session = Depends(get_db)
):
    """
    Obtener top 5 (o N) gastos e ingresos del mes
    """
    # Si no se especifica mes/año, usar el actual
    if not mes or not año:
        ahora = datetime.utcnow()
        mes = ahora.month
        año = ahora.year

    # Obtener transacciones del mes
    transacciones = db.query(Transaccion).filter(
        and_(
            extract('month', Transaccion.fecha) == mes,
            extract('year', Transaccion.fecha) == año
        )
    ).all()

    # Filtrar y ordenar gastos
    gastos = [t for t in transacciones if t.tipo == TipoTransaccion.GASTO]
    gastos_ordenados = sorted(gastos, key=lambda x: x.monto, reverse=True)[:limite]

    # Filtrar y ordenar ingresos
    ingresos = [t for t in transacciones if t.tipo == TipoTransaccion.INGRESO]
    ingresos_ordenados = sorted(ingresos, key=lambda x: x.monto, reverse=True)[:limite]

    # Formatear resultados
    top_gastos = [{
        "id": t.id,
        "descripcion": t.descripcion,
        "monto": round(t.monto, 2),
        "moneda": t.moneda.value,
        "fecha": t.fecha.isoformat(),
        "categoria": db.query(Categoria).filter(Categoria.id == t.categoria_id).first().nombre if t.categoria_id else None
    } for t in gastos_ordenados]

    top_ingresos = [{
        "id": t.id,
        "descripcion": t.descripcion,
        "monto": round(t.monto, 2),
        "moneda": t.moneda.value,
        "fecha": t.fecha.isoformat(),
        "categoria": db.query(Categoria).filter(Categoria.id == t.categoria_id).first().nombre if t.categoria_id else None
    } for t in ingresos_ordenados]

    # Calcular totales
    total_gastos_usd = sum(t.monto for t in gastos if t.moneda == Moneda.USD)
    total_ingresos_usd = sum(t.monto for t in ingresos if t.moneda == Moneda.USD)

    return {
        "mes": mes,
        "año": año,
        "top_gastos": top_gastos,
        "top_ingresos": top_ingresos,
        "resumen": {
            "total_gastos_usd": round(total_gastos_usd, 2),
            "total_ingresos_usd": round(total_ingresos_usd, 2),
            "total_transacciones": len(transacciones),
            "porcentaje_top_gastos": round((sum(t["monto"] for t in top_gastos if t["moneda"] == "usd") / total_gastos_usd * 100) if total_gastos_usd > 0 else 0, 2)
        }
    }


@router.get("/analisis/alertas-gastos")
def alertas_gastos_inusuales(
    mes: Optional[int] = Query(None, ge=1, le=12, description="Mes a analizar"),
    año: Optional[int] = Query(None, ge=2000, description="Año a analizar"),
    umbral_desviacion: float = Query(1.5, ge=1.0, description="Umbral de desviación estándar"),
    db: Session = Depends(get_db)
):
    """
    Detectar gastos inusuales comparando con el promedio histórico
    Identifica gastos que están por encima del promedio + (umbral * desviación estándar)
    """
    # Si no se especifica mes/año, usar el actual
    if not mes or not año:
        ahora = datetime.utcnow()
        mes = ahora.month
        año = ahora.year

    # Obtener gastos históricos (últimos 6 meses)
    fecha_inicio = datetime(año, mes, 1) - timedelta(days=180)
    gastos_historicos = db.query(Transaccion).filter(
        and_(
            Transaccion.tipo == TipoTransaccion.GASTO,
            Transaccion.fecha >= fecha_inicio,
            Transaccion.fecha < datetime(año, mes, 1)
        )
    ).all()

    # Obtener gastos del mes actual
    gastos_mes = db.query(Transaccion).filter(
        and_(
            Transaccion.tipo == TipoTransaccion.GASTO,
            extract('month', Transaccion.fecha) == mes,
            extract('year', Transaccion.fecha) == año
        )
    ).all()

    if len(gastos_historicos) < 5:
        return {
            "mensaje": "No hay suficientes datos históricos para detectar anomalías",
            "alertas": []
        }

    # Calcular promedio y desviación estándar por categoría
    import statistics

    alertas = []
    categorias_analizadas = set(g.categoria_id for g in gastos_mes if g.categoria_id)

    for categoria_id in categorias_analizadas:
        gastos_cat_historicos = [g.monto for g in gastos_historicos if g.categoria_id == categoria_id]
        gastos_cat_mes = [g for g in gastos_mes if g.categoria_id == categoria_id]

        if len(gastos_cat_historicos) < 3:
            continue

        promedio = statistics.mean(gastos_cat_historicos)
        desviacion = statistics.stdev(gastos_cat_historicos) if len(gastos_cat_historicos) > 1 else 0
        limite_superior = promedio + (umbral_desviacion * desviacion)

        # Buscar gastos que excedan el límite
        for gasto in gastos_cat_mes:
            if gasto.monto > limite_superior:
                categoria = db.query(Categoria).filter(Categoria.id == categoria_id).first()
                alertas.append({
                    "transaccion_id": gasto.id,
                    "descripcion": gasto.descripcion,
                    "monto": round(gasto.monto, 2),
                    "moneda": gasto.moneda.value,
                    "fecha": gasto.fecha.isoformat(),
                    "categoria": categoria.nombre if categoria else None,
                    "promedio_historico": round(promedio, 2),
                    "desviacion_estandar": round(desviacion, 2),
                    "porcentaje_sobre_promedio": round(((gasto.monto - promedio) / promedio * 100) if promedio > 0 else 0, 2),
                    "severidad": "alta" if gasto.monto > (promedio + (2 * desviacion)) else "media"
                })

    return {
        "mes": mes,
        "año": año,
        "total_alertas": len(alertas),
        "alertas": sorted(alertas, key=lambda x: x["porcentaje_sobre_promedio"], reverse=True)
    }


@router.get("/analisis/patrimonio-neto")
def evolucion_patrimonio_neto(
    meses: int = Query(12, ge=1, le=36, description="Número de meses de historia"),
    db: Session = Depends(get_db)
):
    """
    Calcular la evolución del patrimonio neto a lo largo del tiempo
    Patrimonio neto = Suma de saldos de todas las cuentas
    """
    ahora = datetime.utcnow()
    evolucion = []

    for i in range(meses, 0, -1):
        fecha_punto = ahora - timedelta(days=30*i)
        mes = fecha_punto.month
        año = fecha_punto.year

        # Obtener todas las transacciones hasta este punto en el tiempo
        transacciones = db.query(Transaccion).filter(
            Transaccion.fecha <= datetime(año, mes, 28, 23, 59, 59)
        ).all()

        # Calcular saldos por cuenta
        cuentas = db.query(Cuenta).all()
        patrimonio_usd = 0
        patrimonio_bs = 0

        for cuenta in cuentas:
            if cuenta.moneda == Moneda.USD:
                patrimonio_usd += cuenta.saldo_inicial
            else:
                patrimonio_bs += cuenta.saldo_inicial

            # Sumar/restar transacciones de esta cuenta
            for t in transacciones:
                if t.cuenta_id == cuenta.id:
                    if cuenta.moneda == Moneda.USD:
                        if t.tipo == TipoTransaccion.INGRESO:
                            patrimonio_usd += t.monto if t.moneda == Moneda.USD else 0
                        elif t.tipo == TipoTransaccion.GASTO:
                            patrimonio_usd -= t.monto if t.moneda == Moneda.USD else 0
                        elif t.tipo == TipoTransaccion.TRANSFERENCIA:
                            patrimonio_usd -= t.monto if t.moneda == Moneda.USD else 0
                    else:
                        if t.tipo == TipoTransaccion.INGRESO:
                            patrimonio_bs += t.monto if t.moneda == Moneda.BS else 0
                        elif t.tipo == TipoTransaccion.GASTO:
                            patrimonio_bs -= t.monto if t.moneda == Moneda.BS else 0
                        elif t.tipo == TipoTransaccion.TRANSFERENCIA:
                            patrimonio_bs -= t.monto if t.moneda == Moneda.BS else 0

                if t.cuenta_destino_id == cuenta.id and t.tipo == TipoTransaccion.TRANSFERENCIA:
                    if cuenta.moneda == Moneda.USD:
                        patrimonio_usd += t.monto if t.moneda == Moneda.USD else 0
                    else:
                        patrimonio_bs += t.monto if t.moneda == Moneda.BS else 0

        evolucion.append({
            "mes": mes,
            "año": año,
            "fecha": fecha_punto.strftime("%Y-%m"),
            "patrimonio_usd": round(patrimonio_usd, 2),
            "patrimonio_bs": round(patrimonio_bs, 2)
        })

    # Calcular tendencia
    if len(evolucion) >= 2:
        patrimonio_inicial_usd = evolucion[0]["patrimonio_usd"]
        patrimonio_final_usd = evolucion[-1]["patrimonio_usd"]
        variacion_total_usd = patrimonio_final_usd - patrimonio_inicial_usd
        variacion_porcentual_usd = (variacion_total_usd / patrimonio_inicial_usd * 100) if patrimonio_inicial_usd != 0 else 0
    else:
        variacion_total_usd = 0
        variacion_porcentual_usd = 0

    return {
        "evolucion": evolucion,
        "resumen": {
            "patrimonio_actual_usd": evolucion[-1]["patrimonio_usd"] if evolucion else 0,
            "patrimonio_actual_bs": evolucion[-1]["patrimonio_bs"] if evolucion else 0,
            "variacion_total_usd": round(variacion_total_usd, 2),
            "variacion_porcentual_usd": round(variacion_porcentual_usd, 2),
            "tendencia": "creciente" if variacion_total_usd > 0 else "decreciente" if variacion_total_usd < 0 else "estable"
        }
    }


@router.get("/analisis/flujo-caja")
def flujo_de_caja(
    meses: int = Query(12, ge=1, le=36, description="Número de meses de historia"),
    db: Session = Depends(get_db)
):
    """
    Análisis de flujo de caja mensual
    Muestra entradas, salidas y flujo neto por mes
    """
    ahora = datetime.utcnow()
    flujo_mensual = []

    for i in range(meses, 0, -1):
        fecha_mes = ahora - timedelta(days=30*i)
        mes = fecha_mes.month
        año = fecha_mes.year

        # Obtener transacciones del mes
        transacciones = db.query(Transaccion).filter(
            and_(
                extract('month', Transaccion.fecha) == mes,
                extract('year', Transaccion.fecha) == año
            )
        ).all()

        # Calcular entradas y salidas
        entradas_usd = sum(t.monto for t in transacciones if t.tipo == TipoTransaccion.INGRESO and t.moneda == Moneda.USD)
        salidas_usd = sum(t.monto for t in transacciones if t.tipo == TipoTransaccion.GASTO and t.moneda == Moneda.USD)
        entradas_bs = sum(t.monto for t in transacciones if t.tipo == TipoTransaccion.INGRESO and t.moneda == Moneda.BS)
        salidas_bs = sum(t.monto for t in transacciones if t.tipo == TipoTransaccion.GASTO and t.moneda == Moneda.BS)

        flujo_mensual.append({
            "mes": mes,
            "año": año,
            "fecha": fecha_mes.strftime("%Y-%m"),
            "nombre_mes": fecha_mes.strftime("%B"),
            "entradas_usd": round(entradas_usd, 2),
            "salidas_usd": round(salidas_usd, 2),
            "flujo_neto_usd": round(entradas_usd - salidas_usd, 2),
            "entradas_bs": round(entradas_bs, 2),
            "salidas_bs": round(salidas_bs, 2),
            "flujo_neto_bs": round(entradas_bs - salidas_bs, 2),
            "total_transacciones": len(transacciones)
        })

    # Calcular resumen
    total_entradas_usd = sum(m["entradas_usd"] for m in flujo_mensual)
    total_salidas_usd = sum(m["salidas_usd"] for m in flujo_mensual)
    promedio_flujo_usd = sum(m["flujo_neto_usd"] for m in flujo_mensual) / len(flujo_mensual) if flujo_mensual else 0

    meses_positivos = len([m for m in flujo_mensual if m["flujo_neto_usd"] > 0])
    meses_negativos = len([m for m in flujo_mensual if m["flujo_neto_usd"] < 0])

    return {
        "flujo_mensual": flujo_mensual,
        "resumen": {
            "total_entradas_usd": round(total_entradas_usd, 2),
            "total_salidas_usd": round(total_salidas_usd, 2),
            "flujo_neto_total_usd": round(total_entradas_usd - total_salidas_usd, 2),
            "promedio_flujo_mensual_usd": round(promedio_flujo_usd, 2),
            "meses_con_flujo_positivo": meses_positivos,
            "meses_con_flujo_negativo": meses_negativos,
            "porcentaje_meses_positivos": round((meses_positivos / len(flujo_mensual) * 100) if flujo_mensual else 0, 2)
        }
    }


@router.get("/analisis/comparativa-anual")
def comparativa_anual(
    años: int = Query(2, ge=1, le=5, description="Número de años a comparar"),
    db: Session = Depends(get_db)
):
    """
    Comparar estadísticas año vs año
    Útil para ver la evolución anual
    """
    ahora = datetime.utcnow()
    año_actual = ahora.year
    comparativa = []

    for i in range(años):
        año = año_actual - i

        # Obtener transacciones del año
        transacciones = db.query(Transaccion).filter(
            extract('year', Transaccion.fecha) == año
        ).all()

        # Calcular estadísticas
        ingresos_usd = sum(t.monto for t in transacciones if t.tipo == TipoTransaccion.INGRESO and t.moneda == Moneda.USD)
        gastos_usd = sum(t.monto for t in transacciones if t.tipo == TipoTransaccion.GASTO and t.moneda == Moneda.USD)
        ingresos_bs = sum(t.monto for t in transacciones if t.tipo == TipoTransaccion.INGRESO and t.moneda == Moneda.BS)
        gastos_bs = sum(t.monto for t in transacciones if t.tipo == TipoTransaccion.GASTO and t.moneda == Moneda.BS)

        # Calcular por mes para obtener promedios
        meses_con_datos = set((t.fecha.month, t.fecha.year) for t in transacciones)
        num_meses = len(meses_con_datos) if meses_con_datos else 1

        comparativa.append({
            "año": año,
            "ingresos_usd": round(ingresos_usd, 2),
            "gastos_usd": round(gastos_usd, 2),
            "balance_usd": round(ingresos_usd - gastos_usd, 2),
            "ingresos_bs": round(ingresos_bs, 2),
            "gastos_bs": round(gastos_bs, 2),
            "balance_bs": round(ingresos_bs - gastos_bs, 2),
            "total_transacciones": len(transacciones),
            "promedio_mensual_ingresos_usd": round(ingresos_usd / num_meses, 2),
            "promedio_mensual_gastos_usd": round(gastos_usd / num_meses, 2)
        })

    # Calcular variaciones año a año
    variaciones = []
    if len(comparativa) >= 2:
        for i in range(len(comparativa) - 1):
            año_nuevo = comparativa[i]
            año_viejo = comparativa[i + 1]

            var_ingresos = ((año_nuevo["ingresos_usd"] - año_viejo["ingresos_usd"]) / año_viejo["ingresos_usd"] * 100) if año_viejo["ingresos_usd"] > 0 else 0
            var_gastos = ((año_nuevo["gastos_usd"] - año_viejo["gastos_usd"]) / año_viejo["gastos_usd"] * 100) if año_viejo["gastos_usd"] > 0 else 0

            variaciones.append({
                "de_año": año_viejo["año"],
                "a_año": año_nuevo["año"],
                "variacion_ingresos_pct": round(var_ingresos, 2),
                "variacion_gastos_pct": round(var_gastos, 2)
            })

    return {
        "comparativa": comparativa,
        "variaciones": variaciones
    }

