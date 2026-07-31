from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware 
from contextlib import asynccontextmanager


from .models import Schedule, Subject
from .logic import generate_schedules


from .config import get_settings
from .routers import auth_google, health, login, saved_schedules, schedules, users
from .database import init_db


@asynccontextmanager
async def lifespan(app: FastAPI):
    get_settings()
    init_db()
    yield

app = FastAPI(lifespan=lifespan)


settings = get_settings()
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


app.include_router(health.router)
app.include_router(login.router)
app.include_router(schedules.router)
app.include_router(auth_google.router)
app.include_router(saved_schedules.router)
app.include_router(users.router)


@app.get("/")
def root():
    return {"message": "Schedule Builder API is running", "config": settings.safe_public_config}

@app.post("/schedules", response_model=list[Schedule])
def get_schedules(subjects: list[Subject]):
    return generate_schedules(subjects)
