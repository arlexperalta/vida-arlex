from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
from app.config import settings
from app.routers import dashboard, proyectos, calendario, finanzas, auth, habitos, objetivos

# Rate Limiter
limiter = Limiter(key_func=get_remote_address)

app = FastAPI(
    title="Gestión Vida API",
    description="API para sistema de gestión de vida personal y profesional",
    version="1.0.0",
    docs_url="/docs" if settings.ENVIRONMENT == "development" else None,  # Disable docs in production
    redoc_url="/redoc" if settings.ENVIRONMENT == "development" else None
)

# Rate limiting
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# CORS - More restrictive in production
allowed_origins = [settings.FRONTEND_URL]
if settings.ENVIRONMENT == "development":
    allowed_origins.extend(["http://localhost:5173", "http://localhost:5174"])

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],  # Explicit methods only
    allow_headers=["Content-Type", "Authorization"],
    max_age=3600,  # Cache preflight requests for 1 hour
)

# Routers
app.include_router(auth.router)
app.include_router(dashboard.router)
app.include_router(proyectos.router)
app.include_router(calendario.router)
app.include_router(finanzas.router)
app.include_router(habitos.router)
app.include_router(objetivos.router)

@app.get("/")
def root():
    return {
        "message": "Bienvenido a Gestión Vida API",
        "version": "1.0.0",
        "status": "running",
        "modules": ["auth", "dashboard", "proyectos", "calendario", "finanzas", "habitos", "objetivos"],
        "database": "PostgreSQL"
    }

@app.get("/health")
def health_check():
    return {"status": "healthy"}
