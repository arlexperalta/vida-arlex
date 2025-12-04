"""
Utilidades de seguridad para autenticación

Maneja hashing de contraseñas y generación/validación de tokens JWT.
"""
from datetime import datetime, timedelta
from typing import Optional
from jose import JWTError, jwt
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError
from app.config import settings

# Hasher de contraseñas usando Argon2 (más moderno y seguro que bcrypt)
ph = PasswordHasher()


def verificar_password(plain_password: str, hashed_password: str) -> bool:
    """
    Verifica que una contraseña en texto plano coincida con el hash

    Args:
        plain_password: Contraseña en texto plano
        hashed_password: Hash de la contraseña

    Returns:
        bool: True si coinciden, False si no
    """
    try:
        ph.verify(hashed_password, plain_password)
        return True
    except VerifyMismatchError:
        return False


def hashear_password(password: str) -> str:
    """
    Genera el hash de una contraseña usando Argon2

    Args:
        password: Contraseña en texto plano

    Returns:
        str: Hash de la contraseña
    """
    return ph.hash(password)


def crear_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    """
    Crea un token JWT de acceso

    Args:
        data: Datos a incluir en el payload del token
        expires_delta: Tiempo de expiración personalizado (opcional)

    Returns:
        str: Token JWT codificado
    """
    to_encode = data.copy()

    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)

    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)

    return encoded_jwt


def decodificar_token(token: str) -> dict:
    """
    Decodifica y valida un token JWT

    Args:
        token: Token JWT a decodificar

    Returns:
        dict: Payload del token decodificado

    Raises:
        JWTError: Si el token es inválido o ha expirado
    """
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        return payload
    except JWTError as e:
        raise e


def verificar_token(token: str) -> Optional[dict]:
    """
    Verifica si un token es válido y retorna el payload

    Args:
        token: Token JWT a verificar

    Returns:
        dict | None: Payload si el token es válido, None si no
    """
    try:
        return decodificar_token(token)
    except JWTError:
        return None
