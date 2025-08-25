from fastapi import FastAPI
from backend.models import Schedule, Subject, Block
from fastapi.middleware.cors import CORSMiddleware 
from backend.logic import generate_schedules

app = FastAPI()


origins = [
    "http://127.0.0.1:3000",  # la dirección de tu frontend
    "http://localhost:3000"
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,   # o ["*"] para permitir todos (solo en desarrollo)
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def root():
    return {"message": "Servidor funcionando!"}



@app.post("/schedules", response_model=list[Schedule])
def get_schedules(subjects: list[Subject]):
    return generate_schedules(subjects)


