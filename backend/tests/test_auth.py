"""
Tests para el módulo de autenticación

Prueba endpoints de registro, login y gestión de usuarios.
"""
import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_register_success():
    """Test de registro exitoso"""
    response = client.post(
        "/api/auth/register",
        json={
            "email": "test@example.com",
            "username": "testuser",
            "nombre_completo": "Test User",
            "password": "Test1234"
        }
    )
    assert response.status_code == 201
    data = response.json()
    assert data["email"] == "test@example.com"
    assert data["username"] == "testuser"
    assert "id" in data


def test_register_duplicate_email():
    """Test de registro con email duplicado"""
    # Primero registramos un usuario
    client.post(
        "/api/auth/register",
        json={
            "email": "duplicate@example.com",
            "username": "user1",
            "password": "Test1234"
        }
    )

    # Intentamos registrar otro con el mismo email
    response = client.post(
        "/api/auth/register",
        json={
            "email": "duplicate@example.com",
            "username": "user2",
            "password": "Test1234"
        }
    )
    assert response.status_code == 400
    assert "email ya está registrado" in response.json()["detail"]


def test_login_success():
    """Test de login exitoso"""
    # Primero registramos un usuario
    client.post(
        "/api/auth/register",
        json={
            "email": "logintest@example.com",
            "username": "loginuser",
            "password": "Test1234"
        }
    )

    # Intentamos hacer login
    response = client.post(
        "/api/auth/login",
        json={
            "username_or_email": "loginuser",
            "password": "Test1234"
        }
    )
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert "user" in data
    assert data["user"]["username"] == "loginuser"


def test_login_wrong_password():
    """Test de login con contraseña incorrecta"""
    response = client.post(
        "/api/auth/login",
        json={
            "username_or_email": "loginuser",
            "password": "WrongPassword123"
        }
    )
    assert response.status_code == 401


def test_get_me_without_token():
    """Test de obtener usuario sin token"""
    response = client.get("/api/auth/me")
    assert response.status_code == 403  # Sin auth header


def test_get_me_with_token():
    """Test de obtener usuario con token válido"""
    # Registrar y hacer login
    client.post(
        "/api/auth/register",
        json={
            "email": "metest@example.com",
            "username": "meuser",
            "password": "Test1234"
        }
    )

    login_response = client.post(
        "/api/auth/login",
        json={
            "username_or_email": "meuser",
            "password": "Test1234"
        }
    )
    token = login_response.json()["access_token"]

    # Obtener usuario actual
    response = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["username"] == "meuser"
