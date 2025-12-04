"""
Configuración de pytest para los tests

Define fixtures y configuración global para los tests.
"""
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from app.database import Base, get_db
from app.main import app

# Base de datos en memoria para tests
SQLALCHEMY_DATABASE_URL = "sqlite:///:memory:"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


@pytest.fixture(scope="function", autouse=True)
def setup_database():
    """
    Crea las tablas antes de cada test y las elimina después

    Se ejecuta automáticamente para cada test.
    """
    # Crear tablas
    Base.metadata.create_all(bind=engine)

    # Override de la dependencia de base de datos
    def override_get_db():
        try:
            db = TestingSessionLocal()
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db

    yield  # Ejecutar el test

    # Limpiar tablas después del test
    Base.metadata.drop_all(bind=engine)

    # Restaurar dependencia original
    app.dependency_overrides.clear()


@pytest.fixture
def test_db():
    """
    Fixture que proporciona una sesión de base de datos de prueba

    Útil para tests que necesitan interactuar directamente con la BD.
    """
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()
