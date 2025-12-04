"""
Dependencias de FastAPI para autenticación y autorización

Provee funciones de dependencia para validar usuarios y tokens.
"""
from typing import Optional
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from jose import JWTError

from app.database import get_db
from app.models.usuario import Usuario
from app.core.security import decodificar_token

# Esquema de seguridad Bearer Token
security = HTTPBearer()


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db)
) -> Usuario:
    """
    Obtiene el usuario actual desde el token JWT

    Args:
        credentials: Credenciales del header Authorization
        db: Sesión de base de datos

    Returns:
        Usuario: Usuario autenticado

    Raises:
        HTTPException: Si el token es inválido o el usuario no existe
    """
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="No se pudo validar las credenciales",
        headers={"WWW-Authenticate": "Bearer"},
    )

    try:
        # Obtener token del header
        token = credentials.credentials

        # Decodificar token
        payload = decodificar_token(token)
        user_id: str = payload.get("user_id")

        if user_id is None:
            raise credentials_exception

    except JWTError:
        raise credentials_exception

    # Buscar usuario en BD
    usuario = db.query(Usuario).filter(Usuario.id == user_id).first()

    if usuario is None:
        raise credentials_exception

    if not usuario.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Usuario inactivo"
        )

    return usuario


async def get_current_active_user(
    current_user: Usuario = Depends(get_current_user)
) -> Usuario:
    """
    Obtiene el usuario actual y verifica que esté activo

    Args:
        current_user: Usuario obtenido de get_current_user

    Returns:
        Usuario: Usuario activo

    Raises:
        HTTPException: Si el usuario está inactivo
    """
    if not current_user.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Usuario inactivo"
        )
    return current_user


async def get_optional_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
    db: Session = Depends(get_db)
) -> Optional[Usuario]:
    """
    Obtiene el usuario actual si hay token, None si no

    Útil para endpoints que funcionan con o sin autenticación.

    Args:
        credentials: Credenciales opcionales del header Authorization
        db: Sesión de base de datos

    Returns:
        Usuario | None: Usuario si está autenticado, None si no
    """
    if not credentials:
        return None

    try:
        token = credentials.credentials
        payload = decodificar_token(token)
        user_id: str = payload.get("user_id")

        if user_id is None:
            return None

        usuario = db.query(Usuario).filter(Usuario.id == user_id).first()
        return usuario if usuario and usuario.is_active else None

    except JWTError:
        return None
