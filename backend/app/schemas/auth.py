"""
Schemas de Pydantic para autenticación

Define la estructura de datos para usuarios y tokens.
"""
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, EmailStr, Field, validator


# ============================================================================
# Schemas de Usuario
# ============================================================================

class UsuarioBase(BaseModel):
    """Schema base para usuario"""
    email: EmailStr = Field(..., description="Email del usuario")
    username: str = Field(..., min_length=3, max_length=100, description="Nombre de usuario")
    nombre_completo: Optional[str] = Field(None, max_length=200, description="Nombre completo")


class UsuarioCreate(UsuarioBase):
    """Schema para crear un nuevo usuario"""
    password: str = Field(..., min_length=8, max_length=100, description="Contraseña")

    @validator('password')
    def validar_password(cls, v):
        """Valida que la contraseña sea fuerte"""
        if len(v) < 8:
            raise ValueError('La contraseña debe tener al menos 8 caracteres')
        if not any(c.isupper() for c in v):
            raise ValueError('La contraseña debe contener al menos una mayúscula')
        if not any(c.islower() for c in v):
            raise ValueError('La contraseña debe contener al menos una minúscula')
        if not any(c.isdigit() for c in v):
            raise ValueError('La contraseña debe contener al menos un número')
        return v

    @validator('username')
    def validar_username(cls, v):
        """Valida que el username solo contenga caracteres válidos"""
        if not v.replace('_', '').replace('-', '').isalnum():
            raise ValueError('El username solo puede contener letras, números, guiones y guiones bajos')
        return v


class UsuarioUpdate(BaseModel):
    """Schema para actualizar un usuario"""
    email: Optional[EmailStr] = None
    username: Optional[str] = Field(None, min_length=3, max_length=100)
    nombre_completo: Optional[str] = Field(None, max_length=200)
    avatar_url: Optional[str] = Field(None, max_length=500)
    bio: Optional[str] = None
    timezone: Optional[str] = Field(None, max_length=50)
    idioma: Optional[str] = Field(None, max_length=10)


class UsuarioResponse(UsuarioBase):
    """Schema para respuesta de usuario"""
    id: str
    nombre_completo: Optional[str]
    avatar_url: Optional[str]
    bio: Optional[str]
    is_active: bool
    is_verified: bool
    timezone: Optional[str]
    idioma: Optional[str]
    fecha_creacion: datetime
    fecha_actualizacion: datetime
    ultimo_acceso: Optional[datetime]

    class Config:
        from_attributes = True


class UsuarioSimple(BaseModel):
    """Schema simplificado de usuario para respuestas anidadas"""
    id: str
    username: str
    nombre_completo: Optional[str]
    avatar_url: Optional[str]

    class Config:
        from_attributes = True


# ============================================================================
# Schemas de Autenticación
# ============================================================================

class LoginRequest(BaseModel):
    """Schema para petición de login"""
    username_or_email: str = Field(..., description="Username o email")
    password: str = Field(..., description="Contraseña")


class Token(BaseModel):
    """Schema para respuesta de token"""
    access_token: str
    token_type: str = "bearer"
    expires_in: int = Field(..., description="Segundos hasta que expire el token")


class TokenData(BaseModel):
    """Schema para datos contenidos en el token"""
    user_id: str
    username: str
    exp: Optional[datetime] = None


class LoginResponse(BaseModel):
    """Schema para respuesta completa de login"""
    access_token: str
    token_type: str = "bearer"
    expires_in: int
    user: UsuarioResponse


class ChangePasswordRequest(BaseModel):
    """Schema para cambiar contraseña"""
    current_password: str = Field(..., description="Contraseña actual")
    new_password: str = Field(..., min_length=8, description="Nueva contraseña")

    @validator('new_password')
    def validar_password(cls, v):
        """Valida que la contraseña sea fuerte"""
        if len(v) < 8:
            raise ValueError('La contraseña debe tener al menos 8 caracteres')
        if not any(c.isupper() for c in v):
            raise ValueError('La contraseña debe contener al menos una mayúscula')
        if not any(c.islower() for c in v):
            raise ValueError('La contraseña debe contener al menos una minúscula')
        if not any(c.isdigit() for c in v):
            raise ValueError('La contraseña debe contener al menos un número')
        return v


class ForgotPasswordRequest(BaseModel):
    """Schema para solicitud de recuperación de contraseña"""
    email: EmailStr = Field(..., description="Email del usuario")


class ResetPasswordRequest(BaseModel):
    """Schema para resetear contraseña"""
    token: str = Field(..., description="Token de recuperación")
    new_password: str = Field(..., min_length=8, description="Nueva contraseña")

    @validator('new_password')
    def validar_password(cls, v):
        """Valida que la contraseña sea fuerte"""
        if len(v) < 8:
            raise ValueError('La contraseña debe tener al menos 8 caracteres')
        if not any(c.isupper() for c in v):
            raise ValueError('La contraseña debe contener al menos una mayúscula')
        if not any(c.islower() for c in v):
            raise ValueError('La contraseña debe contener al menos una minúscula')
        if not any(c.isdigit() for c in v):
            raise ValueError('La contraseña debe contener al menos un número')
        return v
