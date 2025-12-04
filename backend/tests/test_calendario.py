"""
Tests para el módulo de calendario

Prueba endpoints de eventos y eventos recurrentes.
"""
import pytest
from fastapi.testclient import TestClient
from datetime import datetime, timedelta
from app.main import app

client = TestClient(app)


def get_auth_token():
    """Helper para obtener token de autenticación"""
    # Registrar usuario de prueba
    client.post(
        "/api/auth/register",
        json={
            "email": "caltest@example.com",
            "username": "caluser",
            "password": "Test1234"
        }
    )

    # Login
    response = client.post(
        "/api/auth/login",
        json={
            "username_or_email": "caluser",
            "password": "Test1234"
        }
    )
    return response.json()["access_token"]


def test_create_event():
    """Test de creación de evento"""
    token = get_auth_token()
    headers = {"Authorization": f"Bearer {token}"}

    fecha_inicio = datetime.now()
    fecha_fin = fecha_inicio + timedelta(hours=1)

    response = client.post(
        "/api/calendario/",
        headers=headers,
        json={
            "titulo": "Reunión de prueba",
            "descripcion": "Descripción de prueba",
            "tipo": "evento",
            "fecha_inicio": fecha_inicio.isoformat(),
            "fecha_fin": fecha_fin.isoformat(),
            "todo_el_dia": False,
            "color": "#3b82f6"
        }
    )

    assert response.status_code == 201
    data = response.json()
    assert data["titulo"] == "Reunión de prueba"
    assert "id" in data


def test_list_events():
    """Test de listar eventos"""
    token = get_auth_token()
    headers = {"Authorization": f"Bearer {token}"}

    response = client.get("/api/calendario/", headers=headers)

    assert response.status_code == 200
    data = response.json()
    assert "eventos" in data
    assert "total" in data


def test_get_stats():
    """Test de obtener estadísticas del calendario"""
    token = get_auth_token()
    headers = {"Authorization": f"Bearer {token}"}

    response = client.get("/api/calendario/stats", headers=headers)

    assert response.status_code == 200
    data = response.json()
    assert "total_eventos" in data
    assert "eventos_hoy" in data
    assert "proximos_eventos" in data


def test_create_recurrent_event():
    """Test de creación de evento recurrente"""
    token = get_auth_token()
    headers = {"Authorization": f"Bearer {token}"}

    fecha_inicio = datetime.now()

    response = client.post(
        "/api/calendario/recurrentes",
        headers=headers,
        json={
            "titulo": "Reunión semanal",
            "tipo": "evento",
            "frecuencia": "semanal",
            "intervalo": 1,
            "dias_semana": [0, 2, 4],  # Lunes, Miércoles, Viernes
            "fecha_inicio": fecha_inicio.isoformat(),
            "hora_inicio": "09:00",
            "hora_fin": "10:00",
            "todo_el_dia": False,
            "activo": True
        }
    )

    assert response.status_code == 201
    data = response.json()
    assert data["titulo"] == "Reunión semanal"
    assert data["frecuencia"] == "semanal"
    assert data["activo"] == True


def test_health_check():
    """Test de health check del módulo"""
    response = client.get("/api/calendario/health")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"
