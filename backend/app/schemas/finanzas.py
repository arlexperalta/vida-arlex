"""
Schemas de Pydantic para el módulo de Finanzas

Define la estructura de datos para cuentas, transacciones y categorías.
"""
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field, validator
from app.models.finanzas import TipoCuenta, Moneda, TipoTransaccion, TipoCategoria, Frecuencia, EstadoMeta


# ============================================================================
# Schemas de Cuenta
# ============================================================================

class CuentaBase(BaseModel):
    """Schema base para cuentas"""
    nombre: str = Field(..., min_length=1, max_length=100, description="Nombre de la cuenta")
    tipo: TipoCuenta = Field(default=TipoCuenta.BANCO, description="Tipo de cuenta")
    moneda: Moneda = Field(default=Moneda.USD, description="Moneda de la cuenta")
    saldo_inicial: float = Field(default=0.0, description="Saldo inicial")
    descripcion: Optional[str] = Field(None, description="Descripción de la cuenta")
    icono: Optional[str] = Field(None, max_length=50)
    color: Optional[str] = Field(default="#3b82f6", max_length=7)
    incluir_en_total: bool = Field(default=True, description="Incluir en totales generales")


class CuentaCreate(CuentaBase):
    """Schema para crear una cuenta"""
    pass


class CuentaUpdate(BaseModel):
    """Schema para actualizar una cuenta"""
    nombre: Optional[str] = Field(None, min_length=1, max_length=100)
    tipo: Optional[TipoCuenta] = None
    descripcion: Optional[str] = None
    icono: Optional[str] = None
    color: Optional[str] = None
    activa: Optional[bool] = None
    incluir_en_total: Optional[bool] = None


class CuentaResponse(CuentaBase):
    """Schema para respuesta de cuenta"""
    id: str
    saldo_actual: float
    activa: bool
    fecha_creacion: datetime
    fecha_actualizacion: datetime

    class Config:
        from_attributes = True


# ============================================================================
# Schemas de Categoría
# ============================================================================

class CategoriaBase(BaseModel):
    """Schema base para categorías"""
    nombre: str = Field(..., min_length=1, max_length=100, description="Nombre de la categoría")
    tipo: TipoCategoria = Field(..., description="Tipo de categoría (ingreso/gasto)")
    icono: Optional[str] = Field(None, max_length=50)
    color: Optional[str] = Field(default="#10b981", max_length=7)


class CategoriaCreate(CategoriaBase):
    """Schema para crear una categoría"""
    pass


class CategoriaUpdate(BaseModel):
    """Schema para actualizar una categoría"""
    nombre: Optional[str] = Field(None, min_length=1, max_length=100)
    icono: Optional[str] = None
    color: Optional[str] = None
    activa: Optional[bool] = None


class CategoriaResponse(CategoriaBase):
    """Schema para respuesta de categoría"""
    id: str
    activa: bool
    fecha_creacion: datetime

    class Config:
        from_attributes = True


# ============================================================================
# Schemas de Transacción
# ============================================================================

class TransaccionBase(BaseModel):
    """Schema base para transacciones"""
    tipo: TipoTransaccion = Field(..., description="Tipo de transacción")
    monto: float = Field(..., gt=0, description="Monto de la transacción")
    moneda: Moneda = Field(..., description="Moneda de la transacción")
    cuenta_id: str = Field(..., description="ID de la cuenta origen")
    descripcion: str = Field(..., min_length=1, max_length=300, description="Descripción")
    fecha: datetime = Field(default_factory=datetime.utcnow, description="Fecha de la transacción")
    notas: Optional[str] = Field(None, description="Notas adicionales")
    foto_recibo: Optional[str] = Field(None, description="Foto del recibo en base64")
    tasa_cambio: Optional[float] = Field(None, gt=0, description="Tasa de cambio Bs/USD")

    # Opcional para transferencias
    cuenta_destino_id: Optional[str] = Field(None, description="ID cuenta destino (solo transferencias)")

    # Opcional para ingresos y gastos
    categoria_id: Optional[str] = Field(None, description="ID categoría (no aplica a transferencias)")

    @validator('categoria_id')
    def validar_categoria(cls, v, values):
        """Categoría requerida para ingresos/gastos, no permitida para transferencias"""
        if 'tipo' in values:
            if values['tipo'] == TipoTransaccion.TRANSFERENCIA:
                if v is not None:
                    raise ValueError('Las transferencias no deben tener categoría')
            else:
                if v is None:
                    raise ValueError(f'Las transacciones de tipo {values["tipo"]} requieren una categoría')
        return v

    @validator('cuenta_destino_id')
    def validar_cuenta_destino(cls, v, values):
        """Cuenta destino requerida solo para transferencias"""
        if 'tipo' in values:
            if values['tipo'] == TipoTransaccion.TRANSFERENCIA:
                if v is None:
                    raise ValueError('Las transferencias requieren una cuenta destino')
            else:
                if v is not None:
                    raise ValueError('Solo las transferencias pueden tener cuenta destino')
        return v


class TransaccionCreate(TransaccionBase):
    """Schema para crear una transacción"""
    pass


class TransaccionUpdate(BaseModel):
    """Schema para actualizar una transacción"""
    monto: Optional[float] = Field(None, gt=0)
    descripcion: Optional[str] = Field(None, min_length=1, max_length=300)
    fecha: Optional[datetime] = None
    notas: Optional[str] = None
    foto_recibo: Optional[str] = None
    categoria_id: Optional[str] = None


class TransaccionResponseSimple(BaseModel):
    """Schema simplificado de transacción (sin relaciones)"""
    id: str
    tipo: TipoTransaccion
    monto: float
    moneda: Moneda
    cuenta_id: str
    cuenta_destino_id: Optional[str]
    categoria_id: Optional[str]
    descripcion: str
    notas: Optional[str]
    foto_recibo: Optional[str]
    fecha: datetime
    tasa_cambio: Optional[float]
    fecha_creacion: datetime

    class Config:
        from_attributes = True


class TransaccionResponse(TransaccionResponseSimple):
    """Schema completo de transacción con relaciones"""
    cuenta: Optional[CuentaResponse]
    cuenta_destino: Optional[CuentaResponse]
    categoria: Optional[CategoriaResponse]

    class Config:
        from_attributes = True


class TransaccionesListResponse(BaseModel):
    """Schema para lista de transacciones"""
    total: int
    transacciones: list[TransaccionResponseSimple]


# ============================================================================
# Schemas de Estadísticas
# ============================================================================

class ResumenCuenta(BaseModel):
    """Resumen de una cuenta"""
    cuenta: CuentaResponse
    ingresos_mes: float
    gastos_mes: float


class EstadisticasFinanzas(BaseModel):
    """Schema para estadísticas financieras"""
    # Totales generales
    total_usd: float
    total_bs: float

    # Totales por tipo de cuenta
    efectivo_usd: float
    efectivo_bs: float
    banco_usd: float
    banco_bs: float

    # Transacciones del mes actual
    ingresos_mes_usd: float
    ingresos_mes_bs: float
    gastos_mes_usd: float
    gastos_mes_bs: float

    # Balance mensual
    balance_mes_usd: float
    balance_mes_bs: float

    # Contadores
    total_cuentas: int
    total_transacciones_mes: int

    # Tasa de cambio actual (más reciente)
    tasa_cambio_actual: Optional[float]

    # Top categorías
    top_gastos_categorias: dict[str, float]
    top_ingresos_categorias: dict[str, float]


class GastoPorCategoria(BaseModel):
    """Gasto por categoría"""
    categoria: CategoriaResponse
    total: float
    porcentaje: float
    cantidad_transacciones: int


# ============================================================================
# Schemas de Gráficas
# ============================================================================

class DatoMensual(BaseModel):
    """Datos de un mes para gráficas"""
    mes: str  # Formato "2024-01" o "Ene 2024"
    ingresos_usd: float
    gastos_usd: float
    balance_usd: float
    ingresos_bs: float
    gastos_bs: float
    balance_bs: float


class DatoCategoria(BaseModel):
    """Datos de categoría para gráfica de pastel"""
    nombre: str
    valor: float
    color: str
    icono: Optional[str]


class DatosGraficas(BaseModel):
    """Datos completos para todas las gráficas"""
    meses: list[DatoMensual]  # Últimos 6 meses
    gastos_por_categoria: list[DatoCategoria]  # Mes actual
    ingresos_por_categoria: list[DatoCategoria]  # Mes actual


# ============================================================================
# Schemas de Presupuesto
# ============================================================================

class PresupuestoBase(BaseModel):
    """Schema base para presupuestos"""
    nombre: str = Field(..., min_length=1, max_length=100, description="Nombre del presupuesto")
    categoria_id: str = Field(..., description="ID de la categoría")
    monto_mensual: float = Field(..., gt=0, description="Monto presupuestado mensual")
    moneda: Moneda = Field(default=Moneda.USD, description="Moneda del presupuesto")
    mes: int = Field(..., ge=1, le=12, description="Mes (1-12)")
    año: int = Field(..., ge=2000, le=2100, description="Año")
    alertar_al_porcentaje: Optional[int] = Field(default=80, ge=0, le=100, description="% para alertar")


class PresupuestoCreate(PresupuestoBase):
    """Schema para crear un presupuesto"""
    pass


class PresupuestoUpdate(BaseModel):
    """Schema para actualizar un presupuesto"""
    nombre: Optional[str] = Field(None, min_length=1, max_length=100)
    monto_mensual: Optional[float] = Field(None, gt=0)
    alertar_al_porcentaje: Optional[int] = Field(None, ge=0, le=100)
    activo: Optional[bool] = None


class PresupuestoResponse(PresupuestoBase):
    """Schema para respuesta de presupuesto"""
    id: str
    activo: bool
    fecha_creacion: datetime
    fecha_actualizacion: datetime
    categoria: Optional[CategoriaResponse]

    class Config:
        from_attributes = True


class PresupuestoConGasto(PresupuestoResponse):
    """Presupuesto con información del gasto actual"""
    gasto_actual: float
    porcentaje_usado: float
    alerta_activa: bool


# ============================================================================
# Schemas de Meta de Ahorro
# ============================================================================

class MetaAhorroBase(BaseModel):
    """Schema base para metas de ahorro"""
    nombre: str = Field(..., min_length=1, max_length=100, description="Nombre de la meta")
    descripcion: Optional[str] = Field(None, description="Descripción de la meta")
    monto_objetivo: float = Field(..., gt=0, description="Monto objetivo a ahorrar")
    monto_actual: float = Field(default=0.0, ge=0, description="Monto actual ahorrado")
    moneda: Moneda = Field(default=Moneda.USD, description="Moneda de la meta")
    fecha_inicio: datetime = Field(default_factory=datetime.utcnow, description="Fecha de inicio")
    fecha_limite: Optional[datetime] = Field(None, description="Fecha límite")
    cuenta_id: Optional[str] = Field(None, description="ID de cuenta asociada")
    icono: Optional[str] = Field(None, max_length=50)
    color: Optional[str] = Field(default="#10b981", max_length=7)


class MetaAhorroCreate(MetaAhorroBase):
    """Schema para crear una meta de ahorro"""
    pass


class MetaAhorroUpdate(BaseModel):
    """Schema para actualizar una meta de ahorro"""
    nombre: Optional[str] = Field(None, min_length=1, max_length=100)
    descripcion: Optional[str] = None
    monto_objetivo: Optional[float] = Field(None, gt=0)
    monto_actual: Optional[float] = Field(None, ge=0)
    fecha_limite: Optional[datetime] = None
    cuenta_id: Optional[str] = None
    estado: Optional[EstadoMeta] = None
    icono: Optional[str] = None
    color: Optional[str] = None


class MetaAhorroResponse(MetaAhorroBase):
    """Schema para respuesta de meta de ahorro"""
    id: str
    estado: EstadoMeta
    porcentaje_progreso: float
    fecha_creacion: datetime
    fecha_actualizacion: datetime
    fecha_completada: Optional[datetime]
    cuenta: Optional[CuentaResponse]

    class Config:
        from_attributes = True


# ============================================================================
# Schemas de Transacción Recurrente
# ============================================================================

class TransaccionRecurrenteBase(BaseModel):
    """Schema base para transacciones recurrentes"""
    nombre: str = Field(..., min_length=1, max_length=100, description="Nombre de la recurrencia")
    descripcion: str = Field(..., min_length=1, max_length=300, description="Descripción")
    tipo: TipoTransaccion = Field(..., description="Tipo de transacción")
    monto: float = Field(..., gt=0, description="Monto de la transacción")
    moneda: Moneda = Field(..., description="Moneda")
    frecuencia: Frecuencia = Field(..., description="Frecuencia de repetición")
    cuenta_id: str = Field(..., description="ID de cuenta origen")
    cuenta_destino_id: Optional[str] = Field(None, description="ID cuenta destino (solo transferencias)")
    categoria_id: Optional[str] = Field(None, description="ID categoría")
    fecha_inicio: datetime = Field(default_factory=datetime.utcnow, description="Fecha de inicio")
    fecha_fin: Optional[datetime] = Field(None, description="Fecha de fin")
    dia_ejecucion: Optional[int] = Field(None, ge=1, le=31, description="Día del mes")
    auto_generar: bool = Field(default=True, description="Generar automáticamente")


class TransaccionRecurrenteCreate(TransaccionRecurrenteBase):
    """Schema para crear una transacción recurrente"""

    @validator('categoria_id')
    def validar_categoria(cls, v, values):
        """Categoría requerida para ingresos/gastos, no permitida para transferencias"""
        if 'tipo' in values:
            if values['tipo'] == TipoTransaccion.TRANSFERENCIA:
                if v is not None:
                    raise ValueError('Las transferencias no deben tener categoría')
            else:
                if v is None:
                    raise ValueError(f'Las transacciones de tipo {values["tipo"]} requieren una categoría')
        return v

    @validator('cuenta_destino_id')
    def validar_cuenta_destino(cls, v, values):
        """Cuenta destino requerida solo para transferencias"""
        if 'tipo' in values:
            if values['tipo'] == TipoTransaccion.TRANSFERENCIA:
                if v is None:
                    raise ValueError('Las transferencias requieren una cuenta destino')
            else:
                if v is not None:
                    raise ValueError('Solo las transferencias pueden tener cuenta destino')
        return v


class TransaccionRecurrenteUpdate(BaseModel):
    """Schema para actualizar una transacción recurrente"""
    nombre: Optional[str] = Field(None, min_length=1, max_length=100)
    descripcion: Optional[str] = Field(None, min_length=1, max_length=300)
    monto: Optional[float] = Field(None, gt=0)
    frecuencia: Optional[Frecuencia] = None
    fecha_fin: Optional[datetime] = None
    dia_ejecucion: Optional[int] = Field(None, ge=1, le=31)
    auto_generar: Optional[bool] = None
    activa: Optional[bool] = None


class TransaccionRecurrenteResponse(TransaccionRecurrenteBase):
    """Schema para respuesta de transacción recurrente"""
    id: str
    proxima_ejecucion: datetime
    ultima_ejecucion: Optional[datetime]
    activa: bool
    fecha_creacion: datetime
    fecha_actualizacion: datetime
    cuenta: Optional[CuentaResponse]
    cuenta_destino: Optional[CuentaResponse]
    categoria: Optional[CategoriaResponse]

    class Config:
        from_attributes = True
