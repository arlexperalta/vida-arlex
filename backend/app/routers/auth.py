"""
Router de Autenticación

Endpoints para registro, login y gestión de usuarios.
"""
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from sqlalchemy import or_
from slowapi import Limiter
from slowapi.util import get_remote_address

from app.database import get_db
from app.models.usuario import Usuario
from app.schemas.auth import (
    UsuarioCreate,
    UsuarioUpdate,
    UsuarioResponse,
    LoginRequest,
    LoginResponse,
    Token,
    ChangePasswordRequest
)
from app.core.security import verificar_password, hashear_password, crear_access_token
from app.core.dependencies import get_current_user, get_current_active_user
from app.config import settings

router = APIRouter(prefix="/api/auth", tags=["autenticación"])
limiter = Limiter(key_func=get_remote_address)


# ============================================================================
# Endpoints Públicos
# ============================================================================

@router.post("/register", response_model=UsuarioResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("5/hour")  # 5 registros por hora por IP
def registrar_usuario(request: Request, usuario_data: UsuarioCreate, db: Session = Depends(get_db)):
    """
    Registra un nuevo usuario en el sistema

    - **email**: Email único del usuario
    - **username**: Nombre de usuario único
    - **password**: Contraseña (mínimo 8 caracteres, con mayúscula, minúscula y número)
    """
    # Verificar si el email ya existe
    usuario_existente = db.query(Usuario).filter(Usuario.email == usuario_data.email).first()
    if usuario_existente:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="El email ya está registrado"
        )

    # Verificar si el username ya existe
    usuario_existente = db.query(Usuario).filter(Usuario.username == usuario_data.username).first()
    if usuario_existente:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="El username ya está en uso"
        )

    # Crear usuario
    nuevo_usuario = Usuario(
        email=usuario_data.email,
        username=usuario_data.username,
        nombre_completo=usuario_data.nombre_completo,
        hashed_password=hashear_password(usuario_data.password)
    )

    db.add(nuevo_usuario)
    db.commit()
    db.refresh(nuevo_usuario)

    return UsuarioResponse.model_validate(nuevo_usuario)


@router.post("/login", response_model=LoginResponse)
@limiter.limit("10/minute")  # 10 intentos de login por minuto por IP
def login(request: Request, login_data: LoginRequest, db: Session = Depends(get_db)):
    """
    Inicia sesión con email o username y contraseña

    Retorna un token JWT de acceso válido por el tiempo configurado.

    - **username_or_email**: Puede ser el email o el username
    - **password**: Contraseña del usuario
    """
    # Buscar usuario por email o username
    usuario = db.query(Usuario).filter(
        or_(
            Usuario.email == login_data.username_or_email,
            Usuario.username == login_data.username_or_email
        )
    ).first()

    if not usuario:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Credenciales incorrectas",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Verificar contraseña
    if not verificar_password(login_data.password, usuario.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Credenciales incorrectas",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Verificar que el usuario esté activo
    if not usuario.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Usuario inactivo"
        )

    # Actualizar último acceso
    usuario.ultimo_acceso = datetime.utcnow()
    db.commit()

    # Crear token de acceso
    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = crear_access_token(
        data={"user_id": usuario.id, "username": usuario.username},
        expires_delta=access_token_expires
    )

    return LoginResponse(
        access_token=access_token,
        token_type="bearer",
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,  # En segundos
        user=UsuarioResponse.model_validate(usuario)
    )


# ============================================================================
# Endpoints Protegidos
# ============================================================================

@router.get("/me", response_model=UsuarioResponse)
def obtener_usuario_actual(current_user: Usuario = Depends(get_current_active_user)):
    """
    Obtiene la información del usuario autenticado actual

    Requiere token de autenticación en el header Authorization: Bearer <token>
    """
    return UsuarioResponse.model_validate(current_user)


@router.put("/me", response_model=UsuarioResponse)
def actualizar_usuario_actual(
    usuario_data: UsuarioUpdate,
    current_user: Usuario = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """
    Actualiza la información del usuario autenticado actual

    Permite actualizar todos los campos excepto la contraseña (usar /change-password).
    """
    # Verificar si el nuevo email ya existe (si se está cambiando)
    if usuario_data.email and usuario_data.email != current_user.email:
        email_existente = db.query(Usuario).filter(Usuario.email == usuario_data.email).first()
        if email_existente:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="El email ya está en uso"
            )

    # Verificar si el nuevo username ya existe (si se está cambiando)
    if usuario_data.username and usuario_data.username != current_user.username:
        username_existente = db.query(Usuario).filter(Usuario.username == usuario_data.username).first()
        if username_existente:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="El username ya está en uso"
            )

    # Actualizar campos
    update_data = usuario_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(current_user, field, value)

    current_user.fecha_actualizacion = datetime.utcnow()
    db.commit()
    db.refresh(current_user)

    return UsuarioResponse.model_validate(current_user)


@router.post("/change-password")
def cambiar_password(
    password_data: ChangePasswordRequest,
    current_user: Usuario = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """
    Cambia la contraseña del usuario autenticado

    Requiere la contraseña actual para validar la operación.
    """
    # Verificar contraseña actual
    if not verificar_password(password_data.current_password, current_user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Contraseña actual incorrecta"
        )

    # Verificar que la nueva contraseña sea diferente
    if password_data.current_password == password_data.new_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="La nueva contraseña debe ser diferente a la actual"
        )

    # Actualizar contraseña
    current_user.hashed_password = hashear_password(password_data.new_password)
    current_user.fecha_actualizacion = datetime.utcnow()
    db.commit()

    return {
        "mensaje": "Contraseña actualizada correctamente",
        "success": True
    }


@router.post("/logout")
def logout(current_user: Usuario = Depends(get_current_user)):
    """
    Cierra la sesión del usuario

    En una implementación JWT stateless, esto es principalmente informativo.
    El cliente debe eliminar el token almacenado.
    """
    return {
        "mensaje": "Sesión cerrada correctamente",
        "success": True
    }


@router.delete("/me")
def eliminar_cuenta(
    password: str,
    current_user: Usuario = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """
    Elimina la cuenta del usuario actual

    Esta operación es irreversible. Se requiere la contraseña para confirmar.
    """
    # Verificar contraseña
    if not verificar_password(password, current_user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Contraseña incorrecta"
        )

    # En lugar de eliminar, desactivar la cuenta (soft delete)
    current_user.is_active = False
    current_user.fecha_actualizacion = datetime.utcnow()
    db.commit()

    return {
        "mensaje": "Cuenta desactivada correctamente",
        "success": True
    }


# ============================================================================
# Endpoints de Utilidad
# ============================================================================

@router.get("/health", status_code=status.HTTP_200_OK)
def health_check():
    """Health check del módulo de autenticación"""
    return {
        "status": "healthy",
        "module": "auth",
        "timestamp": datetime.utcnow().isoformat()
    }
