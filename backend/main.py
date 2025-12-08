from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware 
from contextlib import asynccontextmanager


from .models import Schedule, Subject
from .logic import generate_schedules


from .routers import login, users
from .database import init_db


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Code to run on startup
    print("INFO:     Starting up and initializing database...")
    init_db()  # This calls your synchronous init_db function
    yield
    # Code to run on shutdown (if you had any)
    print("INFO:     Shutting down...")

app = FastAPI(lifespan=lifespan)


# --- Configuración de CORS (¡Esto está perfecto!) ---
origins = [
    "http://127.0.0.1:3000",
    "http://localhost:3000"
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


app.include_router(login.router)
app.include_router(users.router)


@app.get("/")
def root():
    return {"message": "Servidor funcionando!"}

@app.post("/schedules", response_model=list[Schedule])
def get_schedules(subjects: list[Subject]):
    return generate_schedules(subjects)