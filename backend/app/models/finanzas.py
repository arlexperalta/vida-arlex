"""
Modelos de Finanzas

Este módulo define la estructura de las finanzas personales,
incluyendo cuentas bancarias, transacciones y categorías.
"""
import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, Boolean, Integer, Text, Enum, Float, ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base
import enum


class TipoCuenta(str, enum.Enum):
    """Tipos de cuentas financieras"""
    EFECTIVO = "efectivo"
    BANCO = "banco"
    AHORRO = "ahorro"
    INVERSION = "inversion"
    CREDITO = "credito"


class Moneda(str, enum.Enum):
    """Monedas soportadas"""
    USD = "usd"
    BS = "bs"


class TipoTransaccion(str, enum.Enum):
    """Tipos de transacciones"""
    INGRESO = "ingreso"
    GASTO = "gasto"
    TRANSFERENCIA = "transferencia"


class TipoCategoria(str, enum.Enum):
    """Tipos de categorías"""
    INGRESO = "ingreso"
    GASTO = "gasto"


class Frecuencia(str, enum.Enum):
    """Frecuencias para transacciones recurrentes"""
    DIARIA = "diaria"
    SEMANAL = "semanal"
    QUINCENAL = "quincenal"
    MENSUAL = "mensual"
    TRIMESTRAL = "trimestral"
    SEMESTRAL = "semestral"
    ANUAL = "anual"


class EstadoMeta(str, enum.Enum):
    """Estados de metas de ahorro"""
    ACTIVA = "activa"
    COMPLETADA = "completada"
    CANCELADA = "cancelada"


class Cuenta(Base):
    """
    Modelo de Cuenta Financiera

    Representa una cuenta bancaria, efectivo, ahorro, etc.
    Mantiene el saldo actual en su moneda nativa.
    """
    __tablename__ = "cuentas"

    # Campos principales
    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    nombre = Column(String(100), nullable=False, index=True)
    tipo = Column(Enum(TipoCuenta), nullable=False, default=TipoCuenta.BANCO)
    moneda = Column(Enum(Moneda), nullable=False, default=Moneda.USD)

    # Saldos
    saldo_actual = Column(Float, nullable=False, default=0.0)
    saldo_inicial = Column(Float, nullable=False, default=0.0)

    # Detalles
    descripcion = Column(Text, nullable=True)
    icono = Column(String(50), nullable=True)
    color = Column(String(7), nullable=True, default="#3b82f6")

    # Estado
    activa = Column(Boolean, nullable=False, default=True)
    incluir_en_total = Column(Boolean, nullable=False, default=True)

    # Metadatos
    fecha_creacion = Column(DateTime, nullable=False, default=datetime.utcnow)
    fecha_actualizacion = Column(DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relaciones
    transacciones_origen = relationship("Transaccion", foreign_keys="[Transaccion.cuenta_id]", back_populates="cuenta")
    transacciones_destino = relationship("Transaccion", foreign_keys="[Transaccion.cuenta_destino_id]", back_populates="cuenta_destino")

    def __repr__(self):
        return f"<Cuenta {self.nombre} ({self.moneda.value}) - {self.saldo_actual}>"

    def to_dict(self):
        """Convierte el modelo a diccionario"""
        return {
            "id": self.id,
            "nombre": self.nombre,
            "tipo": self.tipo.value if self.tipo else None,
            "moneda": self.moneda.value if self.moneda else None,
            "saldo_actual": self.saldo_actual,
            "saldo_inicial": self.saldo_inicial,
            "descripcion": self.descripcion,
            "icono": self.icono,
            "color": self.color,
            "activa": self.activa,
            "incluir_en_total": self.incluir_en_total,
            "fecha_creacion": self.fecha_creacion.isoformat() if self.fecha_creacion else None,
            "fecha_actualizacion": self.fecha_actualizacion.isoformat() if self.fecha_actualizacion else None
        }


class Categoria(Base):
    """
    Modelo de Categoría

    Categorías para clasificar ingresos y gastos.
    """
    __tablename__ = "categorias"

    # Campos principales
    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    nombre = Column(String(100), nullable=False, index=True)
    tipo = Column(Enum(TipoCategoria), nullable=False, index=True)

    # Personalización
    icono = Column(String(50), nullable=True)
    color = Column(String(7), nullable=True, default="#10b981")

    # Estado
    activa = Column(Boolean, nullable=False, default=True)

    # Metadatos
    fecha_creacion = Column(DateTime, nullable=False, default=datetime.utcnow)

    # Relaciones
    transacciones = relationship("Transaccion", back_populates="categoria")

    def __repr__(self):
        return f"<Categoria {self.nombre} ({self.tipo.value})>"

    def to_dict(self):
        """Convierte el modelo a diccionario"""
        return {
            "id": self.id,
            "nombre": self.nombre,
            "tipo": self.tipo.value if self.tipo else None,
            "icono": self.icono,
            "color": self.color,
            "activa": self.activa,
            "fecha_creacion": self.fecha_creacion.isoformat() if self.fecha_creacion else None
        }


class Transaccion(Base):
    """
    Modelo de Transacción

    Representa una transacción financiera (ingreso, gasto o transferencia).
    Soporta múltiples monedas con tasa de cambio.
    """
    __tablename__ = "transacciones"

    # Campos principales
    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    tipo = Column(Enum(TipoTransaccion), nullable=False, index=True)

    # Monto y moneda
    monto = Column(Float, nullable=False)
    moneda = Column(Enum(Moneda), nullable=False)

    # Tasa de cambio (para conversiones)
    tasa_cambio = Column(Float, nullable=True)  # Bs por USD

    # Cuenta principal
    cuenta_id = Column(String(36), ForeignKey("cuentas.id"), nullable=False, index=True)

    # Cuenta destino (solo para transferencias)
    cuenta_destino_id = Column(String(36), ForeignKey("cuentas.id"), nullable=True, index=True)

    # Categoría (no aplica para transferencias)
    categoria_id = Column(String(36), ForeignKey("categorias.id"), nullable=True, index=True)

    # Detalles
    descripcion = Column(String(300), nullable=False)
    notas = Column(Text, nullable=True)

    # Foto del recibo (base64)
    foto_recibo = Column(Text, nullable=True)

    # Fecha de la transacción
    fecha = Column(DateTime, nullable=False, default=datetime.utcnow, index=True)

    # Metadatos
    fecha_creacion = Column(DateTime, nullable=False, default=datetime.utcnow)

    # Relaciones
    cuenta = relationship("Cuenta", foreign_keys=[cuenta_id], back_populates="transacciones_origen")
    cuenta_destino = relationship("Cuenta", foreign_keys=[cuenta_destino_id], back_populates="transacciones_destino")
    categoria = relationship("Categoria", back_populates="transacciones")

    def __repr__(self):
        return f"<Transaccion {self.tipo.value} {self.monto} {self.moneda.value} - {self.descripcion}>"

    def to_dict(self):
        """Convierte el modelo a diccionario"""
        return {
            "id": self.id,
            "tipo": self.tipo.value if self.tipo else None,
            "monto": self.monto,
            "moneda": self.moneda.value if self.moneda else None,
            "tasa_cambio": self.tasa_cambio,
            "cuenta_id": self.cuenta_id,
            "cuenta_destino_id": self.cuenta_destino_id,
            "categoria_id": self.categoria_id,
            "descripcion": self.descripcion,
            "notas": self.notas,
            "foto_recibo": self.foto_recibo,
            "fecha": self.fecha.isoformat() if self.fecha else None,
            "fecha_creacion": self.fecha_creacion.isoformat() if self.fecha_creacion else None,
            "cuenta": self.cuenta.to_dict() if self.cuenta else None,
            "cuenta_destino": self.cuenta_destino.to_dict() if self.cuenta_destino else None,
            "categoria": self.categoria.to_dict() if self.categoria else None
        }


class Presupuesto(Base):
    """
    Modelo de Presupuesto

    Define un presupuesto mensual para una categoría específica.
    Permite alertas cuando se excede el monto presupuestado.
    """
    __tablename__ = "presupuestos"

    # Campos principales
    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    nombre = Column(String(100), nullable=False)

    # Categoría y monto
    categoria_id = Column(String(36), ForeignKey("categorias.id"), nullable=False, index=True)
    monto_mensual = Column(Float, nullable=False)
    moneda = Column(Enum(Moneda), nullable=False, default=Moneda.USD)

    # Período
    mes = Column(Integer, nullable=False, index=True)  # 1-12
    año = Column(Integer, nullable=False, index=True)

    # Configuración de alertas
    alertar_al_porcentaje = Column(Integer, nullable=True, default=80)  # % del presupuesto

    # Estado
    activo = Column(Boolean, nullable=False, default=True)

    # Metadatos
    fecha_creacion = Column(DateTime, nullable=False, default=datetime.utcnow)
    fecha_actualizacion = Column(DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relaciones
    categoria = relationship("Categoria")

    def __repr__(self):
        return f"<Presupuesto {self.nombre} - {self.monto_mensual} {self.moneda.value}>"

    def to_dict(self):
        """Convierte el modelo a diccionario"""
        return {
            "id": self.id,
            "nombre": self.nombre,
            "categoria_id": self.categoria_id,
            "monto_mensual": self.monto_mensual,
            "moneda": self.moneda.value if self.moneda else None,
            "mes": self.mes,
            "año": self.año,
            "alertar_al_porcentaje": self.alertar_al_porcentaje,
            "activo": self.activo,
            "fecha_creacion": self.fecha_creacion.isoformat() if self.fecha_creacion else None,
            "fecha_actualizacion": self.fecha_actualizacion.isoformat() if self.fecha_actualizacion else None,
            "categoria": self.categoria.to_dict() if self.categoria else None
        }


class MetaAhorro(Base):
    """
    Modelo de Meta de Ahorro

    Define una meta de ahorro con monto objetivo y fecha límite.
    Permite seguimiento del progreso hacia la meta.
    """
    __tablename__ = "metas_ahorro"

    # Campos principales
    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    nombre = Column(String(100), nullable=False)
    descripcion = Column(Text, nullable=True)

    # Monto objetivo
    monto_objetivo = Column(Float, nullable=False)
    monto_actual = Column(Float, nullable=False, default=0.0)
    moneda = Column(Enum(Moneda), nullable=False, default=Moneda.USD)

    # Fechas
    fecha_inicio = Column(DateTime, nullable=False, default=datetime.utcnow)
    fecha_limite = Column(DateTime, nullable=True)

    # Cuenta asociada (opcional)
    cuenta_id = Column(String(36), ForeignKey("cuentas.id"), nullable=True, index=True)

    # Estado
    estado = Column(Enum(EstadoMeta), nullable=False, default=EstadoMeta.ACTIVA, index=True)

    # Personalización
    icono = Column(String(50), nullable=True)
    color = Column(String(7), nullable=True, default="#10b981")

    # Metadatos
    fecha_creacion = Column(DateTime, nullable=False, default=datetime.utcnow)
    fecha_actualizacion = Column(DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)
    fecha_completada = Column(DateTime, nullable=True)

    # Relaciones
    cuenta = relationship("Cuenta")

    def __repr__(self):
        return f"<MetaAhorro {self.nombre} - {self.monto_actual}/{self.monto_objetivo} {self.moneda.value}>"

    @property
    def porcentaje_progreso(self):
        """Calcula el porcentaje de progreso hacia la meta"""
        if self.monto_objetivo <= 0:
            return 0
        progreso = (self.monto_actual / self.monto_objetivo) * 100
        return min(progreso, 100)  # Máximo 100%

    def to_dict(self):
        """Convierte el modelo a diccionario"""
        return {
            "id": self.id,
            "nombre": self.nombre,
            "descripcion": self.descripcion,
            "monto_objetivo": self.monto_objetivo,
            "monto_actual": self.monto_actual,
            "moneda": self.moneda.value if self.moneda else None,
            "fecha_inicio": self.fecha_inicio.isoformat() if self.fecha_inicio else None,
            "fecha_limite": self.fecha_limite.isoformat() if self.fecha_limite else None,
            "cuenta_id": self.cuenta_id,
            "estado": self.estado.value if self.estado else None,
            "icono": self.icono,
            "color": self.color,
            "porcentaje_progreso": self.porcentaje_progreso,
            "fecha_creacion": self.fecha_creacion.isoformat() if self.fecha_creacion else None,
            "fecha_actualizacion": self.fecha_actualizacion.isoformat() if self.fecha_actualizacion else None,
            "fecha_completada": self.fecha_completada.isoformat() if self.fecha_completada else None,
            "cuenta": self.cuenta.to_dict() if self.cuenta else None
        }


class TransaccionRecurrente(Base):
    """
    Modelo de Transacción Recurrente

    Define una transacción que se repite periódicamente.
    Se usa para generar automáticamente transacciones regulares.
    """
    __tablename__ = "transacciones_recurrentes"

    # Campos principales
    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    nombre = Column(String(100), nullable=False)
    descripcion = Column(String(300), nullable=False)

    # Tipo y monto
    tipo = Column(Enum(TipoTransaccion), nullable=False, index=True)
    monto = Column(Float, nullable=False)
    moneda = Column(Enum(Moneda), nullable=False)

    # Frecuencia
    frecuencia = Column(Enum(Frecuencia), nullable=False, index=True)

    # Cuentas
    cuenta_id = Column(String(36), ForeignKey("cuentas.id"), nullable=False, index=True)
    cuenta_destino_id = Column(String(36), ForeignKey("cuentas.id"), nullable=True, index=True)

    # Categoría
    categoria_id = Column(String(36), ForeignKey("categorias.id"), nullable=True, index=True)

    # Fechas
    fecha_inicio = Column(DateTime, nullable=False)
    fecha_fin = Column(DateTime, nullable=True)  # Opcional
    proxima_ejecucion = Column(DateTime, nullable=False, index=True)
    ultima_ejecucion = Column(DateTime, nullable=True)

    # Configuración
    dia_ejecucion = Column(Integer, nullable=True)  # Día del mes (1-31) para frecuencia mensual
    auto_generar = Column(Boolean, nullable=False, default=True)

    # Estado
    activa = Column(Boolean, nullable=False, default=True)

    # Metadatos
    fecha_creacion = Column(DateTime, nullable=False, default=datetime.utcnow)
    fecha_actualizacion = Column(DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relaciones
    cuenta = relationship("Cuenta", foreign_keys=[cuenta_id])
    cuenta_destino = relationship("Cuenta", foreign_keys=[cuenta_destino_id])
    categoria = relationship("Categoria")

    def __repr__(self):
        return f"<TransaccionRecurrente {self.nombre} - {self.frecuencia.value}>"

    def to_dict(self):
        """Convierte el modelo a diccionario"""
        return {
            "id": self.id,
            "nombre": self.nombre,
            "descripcion": self.descripcion,
            "tipo": self.tipo.value if self.tipo else None,
            "monto": self.monto,
            "moneda": self.moneda.value if self.moneda else None,
            "frecuencia": self.frecuencia.value if self.frecuencia else None,
            "cuenta_id": self.cuenta_id,
            "cuenta_destino_id": self.cuenta_destino_id,
            "categoria_id": self.categoria_id,
            "fecha_inicio": self.fecha_inicio.isoformat() if self.fecha_inicio else None,
            "fecha_fin": self.fecha_fin.isoformat() if self.fecha_fin else None,
            "proxima_ejecucion": self.proxima_ejecucion.isoformat() if self.proxima_ejecucion else None,
            "ultima_ejecucion": self.ultima_ejecucion.isoformat() if self.ultima_ejecucion else None,
            "dia_ejecucion": self.dia_ejecucion,
            "auto_generar": self.auto_generar,
            "activa": self.activa,
            "fecha_creacion": self.fecha_creacion.isoformat() if self.fecha_creacion else None,
            "fecha_actualizacion": self.fecha_actualizacion.isoformat() if self.fecha_actualizacion else None,
            "cuenta": self.cuenta.to_dict() if self.cuenta else None,
            "cuenta_destino": self.cuenta_destino.to_dict() if self.cuenta_destino else None,
            "categoria": self.categoria.to_dict() if self.categoria else None
        }
