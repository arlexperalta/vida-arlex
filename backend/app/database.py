from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from app.config import settings

# Convertir DATABASE_URL para usar psycopg (versión 3)
# Cambiar postgresql:// por postgresql+psycopg://
database_url = settings.DATABASE_URL
if database_url.startswith("postgresql://"):
    database_url = database_url.replace("postgresql://", "postgresql+psycopg://", 1)

# Crear engine de SQLAlchemy
engine = create_engine(
    database_url,
    pool_pre_ping=True,
    pool_size=5,
    max_overflow=10,
    echo=False  # Cambiar a True para ver queries SQL en logs
)

# Crear SessionLocal
SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)

# Base para modelos
Base = declarative_base()


# Dependency para obtener DB session
def get_db():
    """
    Dependency que proporciona una sesión de base de datos.
    Se cierra automáticamente después de cada request.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# Función para crear todas las tablas
def create_tables():
    """
    Crea todas las tablas en la base de datos.
    Usar solo en desarrollo. En producción usar Alembic.
    """
    Base.metadata.create_all(bind=engine)


# Función para eliminar todas las tablas
def drop_tables():
    """
    Elimina todas las tablas de la base de datos.
    CUIDADO: Solo usar en desarrollo.
    """
    Base.metadata.drop_all(bind=engine)
